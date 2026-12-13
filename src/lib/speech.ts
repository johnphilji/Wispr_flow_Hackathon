/**
 * speech.ts – Browser Web Speech API wrapper for Hindi, English, and Marathi.
 *
 * Wraps SpeechRecognition / webkitSpeechRecognition with:
 * - continuous = true, interimResults = true
 * - BCP-47 language mapping (hi -> hi-IN, en -> en-IN, mr -> mr-IN)
 * - createVoiceSession(): automatic reconnect after pauses, typed errors, no lost words
 *
 * Which recogniser listens (the browser's service, the browser on the device, or a downloaded
 * model) is decided in voice/providers.ts for every launch; this file treats them all the same.
 * Being online does not prove the browser's service is reachable, so the two are reported apart.
 */

import { SPEECH_TAG, type AppLang } from "./lang";
import { createRecogniser, currentProvider, nativeRecognition } from "./voice/providers";
import { checkInstalled, modelsChecked } from "./voice/models";
import type { InputMode } from "./types";
import type { AsrEvent } from "./live/types";
import { LocalRecognition } from "./voice/localRecognition";
import { stopOwnVoice } from "./voice/ownVoice";

/** Pure helper for input_mode transitions when transcript is edited manually */
export function nextInputModeOnEdit(
  currentMode: InputMode | null,
  newValue: string
): InputMode | null {
  if (currentMode === "simulated") {
    return "simulated";
  }
  if (currentMode === "microphone" || currentMode === "microphone_edited") {
    return "microphone_edited";
  }
  if (!newValue.trim()) {
    return null;
  }
  return "typed";
}

export const SPEECH_LANG_MAP = SPEECH_TAG;

export type VoiceErrorCode =
  | "permission_denied"
  | "no_speech"
  | "no_microphone"
  | "network"
  | "service_unavailable"
  | "language_unsupported"
  | "unsupported_browser"
  /** The browser can listen, but voice must stay on this phone and no offline voice is here. */
  | "offline_voice_missing"
  | "interrupted"
  | "start_failed"
  | "unknown";

/** What the worker sees. "reconnecting" = the browser ended the session and we are reopening it. */
export type VoiceStatus = "idle" | "starting" | "listening" | "reconnecting" | "stopping" | "error";

export interface VoiceSessionOptions {
  lang: AppLang;
  /** "continuous" keeps listening through pauses; "single" takes one answer and closes the mic. */
  mode?: "continuous" | "single";
  onEvent: (event: AsrEvent) => void;
  onStatus: (status: VoiceStatus) => void;
  /** null clears the current message. "no_speech" may be a hint while the mic is still open. */
  onError: (code: VoiceErrorCode | null) => void;
}

export interface VoiceSession {
  start: () => void;
  /** Finish: keeps any words that were still being recognised. */
  stop: () => void;
  /** Close at once and ignore anything that arrives later. */
  abort: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

/** Whether any recogniser can be used for this language now; otherwise typing is the way. */
export function isSpeechSupported(lang: AppLang): boolean {
  return typeof window !== "undefined" && currentProvider(lang) !== "manual";
}

/** Why isSpeechSupported() is false: never blame the browser for a setting in this app. */
export const noVoiceReason = (): VoiceErrorCode => (nativeRecognition() ? "offline_voice_missing" : "unsupported_browser");

/** Browser error code -> our own code. "aborted" is our doing or a blip, so it maps to null. */
export function classifySpeechError(code: string): VoiceErrorCode | null {
  switch (code) {
    case "aborted":
      return null;
    case "not-allowed":
      return "permission_denied";
    case "service-not-allowed":
      return "service_unavailable";
    case "no-speech":
      return "no_speech";
    case "audio-capture":
      return "no_microphone";
    case "network":
      return "network";
    case "language-not-supported":
      return "language_unsupported";
    default:
      return "unknown";
  }
}

const RESTART_DELAY_MS = 250;
/** Silent sessions in a row before we stop and tell the worker (roughly a minute in Chrome). */
export const MAX_SILENT_RESTARTS = 8;
export const MAX_NETWORK_RETRIES = 3;
const STOP_TIMEOUT_MS = 1500;
/** The offline model may still be working through the last sentences on a slow phone. */
const LOCAL_STOP_TIMEOUT_MS = 15_000;

/** Only one session may hold the microphone, whichever screen opened it. */
let micOwner: { yieldMic: () => void } | null = null;
/** "Hey Saathi" gives the microphone up the moment anything else needs it, or the app speaks. */
const waitingMics = new Set<() => void>();
export function onMicrophoneNeeded(fn: () => void): () => void {
  waitingMics.add(fn);
  return () => {
    waitingMics.delete(fn);
  };
}
/** Close whatever is listening, keeping the words heard so far. Also called before speaking. */
export function releaseMicrophone(): void {
  waitingMics.forEach((fn) => fn());
  const owner = micOwner;
  micOwner = null;
  owner?.yieldMic();
}

export const microphoneInUse = () => micOwner !== null;

/**
 * One listening session as the worker understands it. Browsers end recognition on their own
 * after a pause (Android Chrome after nearly every sentence), so a continuous session quietly
 * reopens the recogniser until the worker stops it or a real error makes that pointless.
 *
 * Guarantees:
 * - Words still in progress when a recogniser ends are emitted as final, never dropped.
 * - A recogniser that has been replaced or aborted can no longer emit anything.
 * - The same final result is emitted once, including Android's growing repeats.
 */
export function createVoiceSession(options: VoiceSessionOptions): VoiceSession {
  const { lang, mode = "continuous", onEvent, onStatus, onError } = options;
  let current: SpeechRecognitionLike | null = null;
  let wanted = false;
  let sessionStart = 0;
  let pendingInterim = "";
  let lastFinal = "";
  let previousLength = 0;
  let silentRestarts = 0;
  let networkRetries = 0;
  let lastErrorCode: VoiceErrorCode | null = null;
  let launches = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  const elapsed = () => Math.round(now() - sessionStart);

  function clearTimer() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  }

  function detach() {
    if (!current) return;
    current.onresult = null;
    current.onerror = null;
    current.onend = null;
    current = null;
  }

  function emitFinal(raw: string) {
    let text = raw.trim();
    pendingInterim = "";
    if (!text || text === lastFinal) return;
    // Android repeats a growing final ("wajan", "wajan 54", "wajan 54 kilo"): keep the new tail.
    const grown = lastFinal && text.toLowerCase().startsWith(lastFinal.toLowerCase() + " ");
    lastFinal = text;
    if (grown) text = text.slice(previousLength).trim();
    previousLength = lastFinal.length;
    onEvent({ kind: "final", text, t: elapsed() });
  }
  function fail(code: VoiceErrorCode) {
    wanted = false;
    clearTimer();
    onError(code);
    onStatus("error");
  }

  function launch() {
    clearTimer();
    const mine = ++launches;
    const noNetwork = typeof navigator !== "undefined" && navigator.onLine === false;
    if (!modelsChecked() && (noNetwork || currentProvider(lang) === "manual")) {
      // Just opened: look for the downloaded voice before saying there is none.
      void checkInstalled().then(() => {
        if (wanted && mine === launches) launch();
      });
      return;
    }
    lastFinal = "";
    previousLength = 0;
    lastErrorCode = null;
    let instance: SpeechRecognitionLike;
    try {
      const made = createRecogniser(lang) as SpeechRecognitionLike | null;
      if (!made) {
        fail(noVoiceReason());
        return;
      }
      instance = made;
      instance.continuous = mode === "continuous";
      instance.interimResults = true;
      instance.lang = SPEECH_LANG_MAP[lang] ?? "hi-IN";
      instance.maxAlternatives = 1;
    } catch {
      fail("start_failed");
      return;
    }

    instance.onstart = () => {
      if (instance === current && wanted) onStatus("listening");
    };

    instance.onresult = (event) => {
      if (instance !== current) return;
      silentRestarts = 0;
      networkRetries = 0;
      onError(null);
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) {
          emitFinal(text);
          if (mode === "single" && lastFinal) {
            // One answer only: later results from this recogniser must not answer twice.
            wanted = false;
            detach();
            onStatus("idle");
            try {
              instance.abort();
            } catch {
              // Already closed
            }
            return;
          }
        } else {
          interim += text;
        }
      }
      pendingInterim = interim.trim();
      if (pendingInterim) onEvent({ kind: "interim", text: pendingInterim, t: elapsed() });
    };

    instance.onerror = (event) => {
      if (instance !== current) return;
      lastErrorCode = classifySpeechError(event.error);
    };

    instance.onend = () => {
      if (instance !== current) return;
      detach();
      clearTimer();
      // Never lose words the browser had heard but not finalised.
      emitFinal(pendingInterim);
      const code = lastErrorCode;

      if (!wanted) {
        onStatus("idle");
        return;
      }
      if (code === "network" && mode === "continuous" && networkRetries < MAX_NETWORK_RETRIES) {
        networkRetries += 1;
        reconnect(RESTART_DELAY_MS * 2 ** networkRetries);
        return;
      }
      if (code && code !== "no_speech") {
        fail(code);
        return;
      }
      if (mode === "single") {
        wanted = false;
        if (code === "no_speech") onError("no_speech");
        onStatus("idle");
        return;
      }
      silentRestarts += 1;
      if (silentRestarts > MAX_SILENT_RESTARTS) {
        fail(code === "no_speech" ? "no_speech" : "interrupted");
        return;
      }
      if (code === "no_speech") onError("no_speech");
      reconnect(RESTART_DELAY_MS);
    };

    current = instance;
    try {
      instance.start();
    } catch {
      detach();
      fail("start_failed");
    }
  }

  function reconnect(delay: number) {
    onStatus("reconnecting");
    timer = setTimeout(() => {
      if (!wanted) return;
      if (typeof document !== "undefined" && document.hidden) {
        // Screen locked or another app in front: the browser will not give us the mic.
        fail("interrupted");
        return;
      }
      launch();
    }, delay);
  }

  function start() {
    if (wanted) return; // double tap
    releaseMicrophone();
    stopOwnVoice(); // never hear ourselves
    if (typeof window !== "undefined") window.speechSynthesis?.cancel?.();
    micOwner = session;
    detach();
    wanted = true;
    silentRestarts = 0;
    networkRetries = 0;
    pendingInterim = "";
    sessionStart = now();
    onError(null);
    onStatus("starting");
    launch();
  }

  function stop() {
    if (!wanted && !current) return;
    wanted = false;
    clearTimer();
    if (!current) {
      onStatus("idle");
      return;
    }
    onStatus("stopping");
    const closing = current;
    timer = setTimeout(() => {
      // Some browsers never fire onend after stop(); finish on our own.
      if (current !== closing) return;
      detach();
      emitFinal(pendingInterim);
      onStatus("idle");
    }, closing instanceof LocalRecognition ? LOCAL_STOP_TIMEOUT_MS : STOP_TIMEOUT_MS);
    try {
      closing.stop();
    } catch {
      detach();
      clearTimer();
      emitFinal(pendingInterim);
      onStatus("idle");
    }
  }

  function abort() {
    const closing = current;
    wanted = false;
    clearTimer();
    detach();
    pendingInterim = "";
    try {
      closing?.abort();
    } catch {
      // Ignore abort errors on cleanup
    }
    onStatus("idle");
  }

  const session = {
    start,
    stop,
    abort,
    yieldMic: () => {
      if (wanted && mode === "continuous") emitFinal(pendingInterim);
      abort();
    },
  };
  return session;
}
