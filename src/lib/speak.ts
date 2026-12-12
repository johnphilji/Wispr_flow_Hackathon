/**
 * speak.ts – Optional spoken read-back through the Indian-language TTS layer.
 * Everything spoken is also on screen; plays complete sentences smoothly with ONE Indian voice
 * and zero artificial per-word pauses or unnecessary cancel() churn.
 */

import type { AppLang } from "./lang";
import { releaseMicrophone, SPEECH_LANG_MAP } from "./speech";
import {
  getTtsRate,
  getTtsVoiceUri,
  prepareSpeechText,
  selectIndianVoice,
  splitIntoSentences,
  type TtsWarningCode,
} from "./voice/tts";

const READ_ALOUD_KEY = "asha.read_aloud.v1";
let speechGeneration = 0;

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function getReadAloud(): boolean {
  try {
    return localStorage.getItem(READ_ALOUD_KEY) === "1";
  } catch {
    return false;
  }
}

export function setReadAloud(on: boolean): void {
  try {
    localStorage.setItem(READ_ALOUD_KEY, on ? "1" : "0");
  } catch {
    // Preference only
  }
}

export function stopSpeaking(): void {
  speechGeneration += 1;
  if (!canSpeak()) return;
  try {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending || synth.paused) {
      synth.cancel();
    }
  } catch {
    // ignore
  }
}

export interface SpeakOptions {
  rate?: number;
  voiceUri?: string | null;
  allowGenericFallback?: boolean;
  onWarning?: (warning: TtsWarningCode) => void;
}

/**
 * Speak `text` smoothly in `lang` using a single natural Indian voice.
 * - Normal sentences are synthesized as ONE continuous SpeechSynthesisUtterance (zero word gaps).
 * - Rapid consecutive calls cleanly supersede prior speech via generation guard.
 * - Empty or whitespace-only text exits safely without interrupting/restarting the engine.
 */
export function speak(
  text: string,
  lang: AppLang,
  onDone?: (finished: boolean) => void,
  options?: SpeakOptions
): void {
  const trimmed = text?.trim() ?? "";
  let called = false;
  const done = (finished: boolean) => {
    if (called) return;
    called = true;
    onDone?.(finished);
  };

  if (!trimmed) {
    done(false);
    return;
  }

  if (!canSpeak()) {
    options?.onWarning?.("unsupported_browser");
    done(false);
    return;
  }

  const myGen = ++speechGeneration;
  releaseMicrophone(); // never transcribe the app's own voice

  try {
    const synth = window.speechSynthesis;
    // Interrupt active or queued speech only when something is actually playing/queued.
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
    if (synth.paused) {
      synth.resume();
    }

    const voices = synth.getVoices();
    const rate = options?.rate ?? getTtsRate();
    const preferredUri = options?.voiceUri ?? getTtsVoiceUri(lang);
    const selection = selectIndianVoice(voices, lang, preferredUri);
    options?.onWarning?.(selection.warning);

    // Do not silently pick a foreign-sounding voice when browser voices are loaded and none match
    if (voices.length > 0 && !selection.voice && !options?.allowGenericFallback) {
      done(false);
      return;
    }

    const spokenText = selection.voice
      ? prepareSpeechText(trimmed, lang, selection.voice.lang)
      : trimmed;

    const chunks = splitIntoSentences(spokenText);
    const utterLang = selection.voice?.lang || selection.bcp47 || SPEECH_LANG_MAP[lang];

    chunks.forEach((chunk, index) => {
      const utter = new SpeechSynthesisUtterance(chunk);
      utter.lang = utterLang;
      if (selection.voice) utter.voice = selection.voice;
      utter.rate = rate;
      utter.pitch = 1.0;

      const isLast = index === chunks.length - 1;
      utter.onend = () => {
        if (myGen !== speechGeneration) return;
        if (isLast) done(true);
      };
      utter.onerror = () => {
        if (myGen !== speechGeneration) return;
        done(false);
      };
      // Enqueue natively into browser SpeechSynthesis queue (no artificial onend delays or cancel() calls!)
      synth.speak(utter);
    });
  } catch {
    done(false);
  }
}
