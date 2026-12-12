/**
 * speak.ts – Optional spoken read-back through the Indian-language TTS layer.
 * Everything spoken is also on screen; never silently switches to a foreign-sounding voice.
 */

import type { AppLang } from "./lang";
import { releaseMicrophone, SPEECH_LANG_MAP } from "./speech";
import {
  getTtsRate,
  getTtsVoiceUri,
  segmentHinglishText,
  selectIndianVoice,
  type TtsWarningCode,
} from "./voice/tts";

const READ_ALOUD_KEY = "asha.read_aloud.v1";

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
  if (!canSpeak()) return;
  try {
    window.speechSynthesis.cancel();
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
 * Speak `text` in `lang` using natural Indian voices and Hinglish code-switching segmentation.
 * `onDone(finished)` is called once; finished is false if cancelled, unavailable, or failed.
 */
export function speak(
  text: string,
  lang: AppLang,
  onDone?: (finished: boolean) => void,
  options?: SpeakOptions
): void {
  let called = false;
  const done = (finished: boolean) => {
    if (called) return;
    called = true;
    onDone?.(finished);
  };
  if (!canSpeak()) {
    options?.onWarning?.("unsupported_browser");
    done(false);
    return;
  }
  releaseMicrophone(); // never transcribe the app's own voice
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const voices = synth.getVoices();
    const rate = options?.rate ?? getTtsRate();
    const preferredUri = options?.voiceUri ?? getTtsVoiceUri(lang);

    if (lang === "hinglish") {
      const segments = segmentHinglishText(text);
      const hiSel = selectIndianVoice(voices, "hi", preferredUri);
      const enSel = selectIndianVoice(voices, "en", null);
      options?.onWarning?.(hiSel.warning);

      if (voices.length > 0 && !hiSel.voice && !enSel.voice && !options?.allowGenericFallback) {
        done(false);
        return;
      }

      if (segments.length <= 1 || !hiSel.voice || !enSel.voice) {
        const utter = new SpeechSynthesisUtterance(text);
        const sel = hiSel.voice ? hiSel : enSel;
        utter.lang = sel.bcp47 || "hi-IN";
        if (sel.voice) utter.voice = sel.voice;
        utter.rate = rate;
        utter.onend = () => done(true);
        utter.onerror = () => done(false);
        synth.speak(utter);
        return;
      }

      let idx = 0;
      const speakNext = () => {
        if (idx >= segments.length) {
          done(true);
          return;
        }
        const seg = segments[idx++];
        const sel = seg.lang === "en-IN" && enSel.voice ? enSel : hiSel;
        const utter = new SpeechSynthesisUtterance(seg.text);
        utter.lang = sel.bcp47;
        if (sel.voice) utter.voice = sel.voice;
        utter.rate = rate;
        utter.onend = speakNext;
        utter.onerror = () => done(false);
        synth.speak(utter);
      };
      speakNext();
      return;
    }

    const selection = selectIndianVoice(voices, lang, preferredUri);
    options?.onWarning?.(selection.warning);

    // Do not silently use a foreign voice if browser has voices loaded and none match
    if (voices.length > 0 && !selection.voice && !options?.allowGenericFallback) {
      done(false);
      return;
    }

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = selection.bcp47 || SPEECH_LANG_MAP[lang];
    if (selection.voice) utter.voice = selection.voice;
    utter.rate = rate;
    utter.onend = () => done(true);
    utter.onerror = () => done(false);
    synth.speak(utter);
  } catch {
    done(false);
  }
}
