/**
 * speech.ts – Browser Web Speech API wrapper for Hindi, English, and Marathi.
 *
 * Wraps SpeechRecognition / webkitSpeechRecognition with:
 * - continuous = true, interimResults = true
 * - BCP-47 language mapping (hi -> hi-IN, en -> en-IN, mr -> mr-IN)
 * - Double-start guard and clean abort()
 * - Friendly bilingual error messages (ignores "aborted")
 */

import type { AppLang } from "./lang";
import type { InputMode } from "./types";
import type { AsrEvent } from "./live/types";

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

export const SPEECH_LANG_MAP: Record<AppLang, string> = {
  hi: "hi-IN",
  en: "en-IN",
  mr: "mr-IN",
};

export const UNSUPPORTED_BROWSER_MESSAGE =
  "Is browser me voice input support nahi hai. Chrome ya Edge use karein, ya neeche type karein. (Voice input is not supported in this browser. Please use Chrome or Edge, or type below.)";

export interface RecognizerOptions {
  lang: AppLang;
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onEvent?: (event: AsrEvent) => void;
  onError: (friendlyMessage: string) => void;
  onEnd: () => void;
}

export interface RecognizerController {
  start: () => void;
  stop: () => void;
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
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechConstructor(): SpeechRecognitionConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition;
}

export function isSpeechSupported(): boolean {
  return getSpeechConstructor() !== undefined;
}

export function mapSpeechError(errorCode: string): string | null {
  switch (errorCode) {
    case "aborted":
      return null;
    case "not-allowed":
    case "service-not-allowed":
      return "Mic ki ijazat nahi mili. Browser ke address bar me allow karein, ya type karein.";
    case "no-speech":
      return "Awaaz sunai nahi di, dobara bolein.";
    case "audio-capture":
      return "Microphone nahi mila ya kisi aur app me chal raha hai. Type kar sakte hain.";
    case "network":
      return "Speech recognition ke liye internet chahiye. Type kar sakte hain.";
    default:
      return "Voice input me dikkat aayi. Dobara koshish karein ya type karein.";
  }
}

export function createRecognizer(options: RecognizerOptions): RecognizerController {
  const { lang, onInterim, onFinal, onEvent, onError, onEnd } = options;
  let recognition: SpeechRecognitionLike | null = null;
  let isActive = false;
  let startedAt = 0;
  let lastFinalChunk = "";

  function start() {
    if (isActive) {
      // Guard against double start
      return;
    }
    const Ctor = getSpeechConstructor();
    if (!Ctor) {
      onError(UNSUPPORTED_BROWSER_MESSAGE);
      return;
    }

    try {
      const instance = new Ctor();
      instance.continuous = true;
      instance.interimResults = true;
      instance.lang = SPEECH_LANG_MAP[lang] ?? "hi-IN";
      instance.maxAlternatives = 1;
      startedAt = typeof performance !== "undefined" ? performance.now() : Date.now();
      lastFinalChunk = "";

      instance.onresult = (event: SpeechRecognitionEventLike) => {
        let interimBatch = "";
        let finalBatch = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? "";
          if (result.isFinal) {
            finalBatch += text;
          } else {
            interimBatch += text;
          }
        }

        const elapsed = Math.round(
          (typeof performance !== "undefined" ? performance.now() : Date.now()) - startedAt
        );

        const cleanFinal = finalBatch.trim();
        if (cleanFinal && cleanFinal !== lastFinalChunk) {
          lastFinalChunk = cleanFinal;
          onFinal(cleanFinal);
          onEvent?.({ kind: "final", text: cleanFinal, t: elapsed });
        }

        const cleanInterim = interimBatch.trim();
        onInterim(cleanInterim);
        if (cleanInterim) {
          onEvent?.({ kind: "interim", text: cleanInterim, t: elapsed });
        }
      };

      instance.onerror = (event: SpeechRecognitionErrorEventLike) => {
        isActive = false;
        const msg = mapSpeechError(event.error);
        if (msg !== null) {
          onError(msg);
        }
      };

      instance.onend = () => {
        isActive = false;
        onInterim("");
        onEnd();
      };

      recognition = instance;
      isActive = true;
      instance.start();
    } catch {
      isActive = false;
      onError("Microphone shuru nahi ho saka. Dobara koshish karein ya type karein.");
    }
  }

  function stop() {
    if (!recognition || !isActive) return;
    try {
      recognition.stop();
    } catch {
      isActive = false;
    }
  }

  function abort() {
    if (!recognition) return;
    isActive = false;
    try {
      recognition.abort();
    } catch {
      // Ignore abort errors on cleanup
    } finally {
      recognition = null;
    }
  }

  return { start, stop, abort };
}
