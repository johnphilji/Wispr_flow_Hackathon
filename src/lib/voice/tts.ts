/**
 * tts.ts – Voices that come with the device or browser, and the speaking speed.
 * The app's own voice (ownVoice.ts) is used first. These are the fallback, and only when they are
 * Indian: a foreign voice reading Hindi is worse than silence with the text on screen.
 */

import { SPEECH_TAG, type AppLang } from "../lang";
import { readSpeedFrom } from "./ownVoice";
import { spokenChunks, VOICE_OF } from "./spoken/spokenText";

const TTS_RATE_KEY = "asha.tts.rate.v1";
const TTS_VOICE_URI_KEY = "asha.tts.voice_uri.v1";

export type TtsWarningCode =
  | "unsupported_browser"
  | "no_native_voice"
  | "no_indian_english_voice"
  | "fallback_hindi"
  | "fallback_indian_english"
  | null;

export interface VoiceSelectionResult {
  voice: SpeechSynthesisVoice | undefined;
  bcp47: string;
  warning: TtsWarningCode;
  availableVoices: SpeechSynthesisVoice[];
}

export const VOICE_TEST_SAMPLES: Record<AppLang, string> = {
  hi: "नमस्ते, आज आपको किस घर जाना है?",
  en: "Namaste, which household would you like to visit today?",
  mr: "नमस्कार, आज तुम्हाला कोणत्या घरी जायचे आहे?",
  kn: "ನಮಸ್ಕಾರ, ಇಂದು ನೀವು ಯಾವ ಮನೆಗೆ ಭೇಟಿ ನೀಡಬೇಕು?",
  hinglish: "Namaste, aaj aapko kis household ki visit karni hai?",
};

export const HINGLISH_FLOW_TEST_PHRASES: readonly string[] = [
  "Namaste! Aaj aap kya karna chahti hain?",
  "Aaj aapke paanch follow-up pending hain.",
  "Sunita Sharma ka ghar mila. Kya pichhli visit ki jaankari sunni hai?",
  "Wajan: 56.5 kg. BP: 120/80. Agli visit: 15 Jan.",
  "Screen par jo likha hai, sab sahi hai? Visit save karein?",
];

export function getTtsRate(): number {
  try {
    const raw = Number(localStorage.getItem(TTS_RATE_KEY));
    if (Number.isFinite(raw) && raw >= 0.7 && raw <= 1.3) return raw;
  } catch {
    // ignore
  }
  return 1;
}

readSpeedFrom(getTtsRate);

export function setTtsRate(rate: number): void {
  const clamped = Math.min(1.3, Math.max(0.7, rate));
  try {
    localStorage.setItem(TTS_RATE_KEY, String(clamped));
  } catch {
    // ignore
  }
}

export function getTtsVoiceUri(lang: AppLang): string | null {
  try {
    return localStorage.getItem(`${TTS_VOICE_URI_KEY}.${lang}`);
  } catch {
    return null;
  }
}

export function setTtsVoiceUri(lang: AppLang, uri: string | null): void {
  try {
    const key = `${TTS_VOICE_URI_KEY}.${lang}`;
    if (uri) localStorage.setItem(key, uri);
    else localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function isIndianVoice(v: SpeechSynthesisVoice): boolean {
  const norm = v.lang.toLowerCase();
  const name = v.name.toLowerCase();
  return (
    norm.endsWith("-in") ||
    norm === "hi" ||
    norm === "mr" ||
    norm === "kn" ||
    name.includes("india") ||
    name.includes("hindi") ||
    name.includes("marathi") ||
    name.includes("kannada")
  );
}

function rankVoice(v: SpeechSynthesisVoice): number {
  let score = 0;
  const name = v.name.toLowerCase();
  if (name.includes("natural") || name.includes("neural") || name.includes("online")) score += 40;
  if (name.includes("google")) score += 30;
  if (name.includes("microsoft")) score += 25;
  if (isIndianVoice(v)) score += 20;
  if (v.localService) score += 5;
  return score;
}

export function getVoicesForLang(voices: SpeechSynthesisVoice[], lang: AppLang): SpeechSynthesisVoice[] {
  const matches = voices.filter((v) => {
    const vl = v.lang.toLowerCase();
    if (lang === "en") return vl === "en-in" || (vl.startsWith("en") && isIndianVoice(v));
    if (lang === "mr") return vl.startsWith("mr") || vl.startsWith("hi");
    if (lang === "kn") return vl.startsWith("kn");
    if (lang === "hinglish") return vl.startsWith("hi") || vl === "en-in" || (vl.startsWith("en") && isIndianVoice(v));
    return vl.startsWith("hi");
  });
  return [...matches].sort((a, b) => rankVoice(b) - rankVoice(a));
}

export function selectIndianVoice(
  voices: SpeechSynthesisVoice[],
  lang: AppLang,
  preferredUri?: string | null
): VoiceSelectionResult {
  const target = SPEECH_TAG[lang];
  const candidates = getVoicesForLang(voices, lang);

  if (preferredUri) {
    const explicit = voices.find((v) => v.voiceURI === preferredUri);
    if (explicit) {
      return { voice: explicit, bcp47: explicit.lang || target, warning: null, availableVoices: candidates };
    }
  }

  if (lang === "en") {
    if (candidates.length > 0) {
      return { voice: candidates[0], bcp47: "en-IN", warning: null, availableVoices: candidates };
    }
    return {
      voice: undefined,
      bcp47: "en-IN",
      warning: "no_indian_english_voice",
      availableVoices: [],
    };
  }

  if (lang === "mr") {
    const exactMr = candidates.filter((v) => v.lang.toLowerCase().startsWith("mr"));
    if (exactMr.length > 0) {
      return { voice: exactMr[0], bcp47: "mr-IN", warning: null, availableVoices: candidates };
    }
    const hiFallback = candidates.filter((v) => v.lang.toLowerCase().startsWith("hi"));
    if (hiFallback.length > 0) {
      return {
        voice: hiFallback[0],
        bcp47: "hi-IN",
        warning: "fallback_hindi",
        availableVoices: candidates,
      };
    }
    return { voice: undefined, bcp47: "mr-IN", warning: "no_native_voice", availableVoices: [] };
  }

  if (lang === "kn") {
    if (candidates.length > 0) {
      return { voice: candidates[0], bcp47: "kn-IN", warning: null, availableVoices: candidates };
    }
    return { voice: undefined, bcp47: "kn-IN", warning: "no_native_voice", availableVoices: [] };
  }

  if (lang === "hinglish") {
    // Prefer a hi-IN Indian voice first (handles mixed Devanagari+English continuously in 1 utterance),
    // otherwise explicitly report fallback to en-IN if only Indian English exists.
    const hiVoices = candidates.filter((v) => v.lang.toLowerCase().startsWith("hi"));
    if (hiVoices.length > 0) {
      return { voice: hiVoices[0], bcp47: "hi-IN", warning: null, availableVoices: candidates };
    }
    const enInVoices = candidates.filter((v) => v.lang.toLowerCase() === "en-in" || isIndianVoice(v));
    if (enInVoices.length > 0) {
      return {
        voice: enInVoices[0],
        bcp47: "en-IN",
        warning: "fallback_indian_english",
        availableVoices: candidates,
      };
    }
    return { voice: undefined, bcp47: "hi-IN", warning: "no_native_voice", availableVoices: [] };
  }

  // hi
  if (candidates.length > 0) {
    return { voice: candidates[0], bcp47: "hi-IN", warning: null, availableVoices: candidates };
  }
  return { voice: undefined, bcp47: "hi-IN", warning: "no_native_voice", availableVoices: [] };
}

/**
 * What a device voice should read: the same native-script text our own voice gets. Roman letters and
 * digits are what made Hinglish sound foreign. Without a Hindi voice the text stays as it is.
 */
export function prepareSpeechText(text: string, lang: AppLang, voiceLang?: string): string {
  const trimmed = text.trim();
  const vl = (voiceLang ?? "").slice(0, 2).toLowerCase();
  if (!trimmed || vl !== VOICE_OF[lang] || lang === "en") return trimmed;
  return spokenChunks(trimmed, lang)
    .map((c) => c.text)
    .join(" ");
}

/**
 * Splits long multi-sentence text ONLY at sentence punctuation boundaries when > 240 chars so
 * single sentences always play continuously without artificial mid-sentence breaks.
 */
export function splitIntoSentences(text: string, maxChunkLength = 240): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxChunkLength) return [trimmed];

  const parts = trimmed
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length <= 1) return [trimmed];

  const chunks: string[] = [];
  let buf = "";
  for (const part of parts) {
    if (!buf) {
      buf = part;
    } else if (buf.length + 1 + part.length <= maxChunkLength) {
      buf = `${buf} ${part}`;
    } else {
      chunks.push(buf);
      buf = part;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export function diagnoseTtsSupport(lang: AppLang): VoiceSelectionResult {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { voice: undefined, bcp47: SPEECH_TAG[lang], warning: "unsupported_browser", availableVoices: [] };
  }
  const voices = window.speechSynthesis.getVoices();
  return selectIndianVoice(voices, lang, getTtsVoiceUri(lang));
}

export function waitForVoicesReady(timeoutMs = 800): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve([]);
  }
  const synth = window.speechSynthesis;
  const initial = synth.getVoices();
  if (initial.length > 0) return Promise.resolve(initial);

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.("voiceschanged", onChange);
      resolve(synth.getVoices());
    };
    const onChange = () => finish();
    synth.addEventListener?.("voiceschanged", onChange);
    setTimeout(finish, timeoutMs);
  });
}
