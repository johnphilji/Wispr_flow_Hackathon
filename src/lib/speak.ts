/**
 * speak.ts – Reads text aloud with an Indian voice. Everything spoken is also on screen.
 */

import type { AppLang } from "./lang";
import { releaseMicrophone } from "./speech";
import {
  canSayOwn,
  checkOwnVoice,
  installOwnVoice,
  mayDownloadUnasked,
  ownVoiceSupported,
  sayOwn,
  stopOwnVoice,
  wakeAudio,
} from "./voice/ownVoice";
import { VOICE_OF } from "./voice/spoken/spokenText";
import {
  getTtsRate,
  getTtsVoiceUri,
  prepareSpeechText,
  selectIndianVoice,
  splitIntoSentences,
  waitForVoicesReady,
  type TtsWarningCode,
} from "./voice/tts";

const READ_ALOUD_KEY = "asha.read_aloud.v1";
let speechGeneration = 0;
let speakingNow = false;
export const isSpeaking = () => speakingNow;

export function canSpeak(): boolean {
  return typeof window !== "undefined" && ("speechSynthesis" in window || ownVoiceSupported());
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
  speakingNow = false;
  stopOwnVoice();
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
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
  onWarning?: (warning: TtsWarningCode) => void;
}

/**
 * Say `text` in `lang`, with one Indian voice and no gaps inside a sentence.
 * The app's own voice comes first, then an Indian voice of the device. With neither, nothing is said
 * (`onDone(false)`): the text is on screen, and a foreign voice would only confuse.
 * A newer call always replaces an older one, whose `onDone` is then never called.
 */
export function speak(
  text: string,
  lang: AppLang,
  onDone?: (finished: boolean) => void,
  options?: SpeakOptions
): void {
  const trimmed = text?.trim() ?? "";
  if (!trimmed || !canSpeak()) {
    if (trimmed) options?.onWarning?.("unsupported_browser");
    onDone?.(false);
    return;
  }
  stopSpeaking();
  const mine = ++speechGeneration;
  let called = false;
  const done = (finished: boolean) => {
    if (called || mine !== speechGeneration) return;
    called = true;
    speakingNow = false;
    onDone?.(finished);
  };
  speakingNow = true;
  releaseMicrophone(); // never transcribe the app's own voice
  wakeAudio();

  const chosen = options?.voiceUri ?? getTtsVoiceUri(lang);
  const rate = options?.rate ?? getTtsRate();
  const device = () => deviceSpeak(trimmed, lang, rate, chosen, done, () => mine === speechGeneration, options);
  if (chosen || !ownVoiceSupported()) {
    device();
    return;
  }
  void checkOwnVoice().then(async () => {
    if (mine !== speechGeneration) return;
    if (!canSayOwn(trimmed, lang)) {
      if (mayDownloadUnasked()) void installOwnVoice(VOICE_OF[lang]); // ready for the next line
      device();
      return;
    }
    options?.onWarning?.(null);
    try {
      done(await sayOwn(trimmed, lang, rate));
    } catch {
      if (mine === speechGeneration) device();
    }
  });
}

function deviceSpeak(
  text: string,
  lang: AppLang,
  rate: number,
  chosen: string | null,
  done: (finished: boolean) => void,
  current: () => boolean,
  options?: SpeakOptions
): void {
  if (!("speechSynthesis" in window)) {
    options?.onWarning?.("unsupported_browser");
    done(false);
    return;
  }
  const synth = window.speechSynthesis;
  const run = (voices: SpeechSynthesisVoice[]) => {
    if (!current()) return;
    const { voice, warning } = selectIndianVoice(voices, lang, chosen);
    options?.onWarning?.(warning);
    if (!voice) {
      done(false);
      return;
    }
    const chunks = splitIntoSentences(prepareSpeechText(text, lang, voice.lang));
    chunks.forEach((chunk, i) => {
      const utter = new SpeechSynthesisUtterance(chunk);
      utter.lang = voice.lang;
      utter.voice = voice;
      utter.rate = rate;
      utter.onend = () => i === chunks.length - 1 && done(true);
      utter.onerror = () => done(false);
      synth.speak(utter); // the browser's own queue: no pause between sentences
    });
  };
  try {
    if (synth.paused) synth.resume();
    // The list is empty until the browser has loaded it. Speaking then uses the system voice,
    // which is usually American, so wait for the list instead.
    const voices = synth.getVoices();
    if (voices.length > 0) run(voices);
    else void waitForVoicesReady().then(run);
  } catch {
    done(false);
  }
}
