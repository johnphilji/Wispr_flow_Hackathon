/**
 * tts.ts – Language-aware Indian Text-to-Speech provider abstraction.
 *
 * Design principles:
 * - Never silently pick a foreign (en-US / en-GB) voice and pretend it is Indian English,
 *   or read Kannada script with an unrelated voice.
 * - Prefer native Indian voices (en-IN, hi-IN, mr-IN, kn-IN) with natural speaking rate (0.94).
 * - For Hinglish, segment Hindi vs. English clauses so Hindi segments use hi-IN and English
 *   segments use en-IN without awkward pauses or altering user-visible text.
 * - Supports configurable voice URI, speech rate, and optional external TTS endpoint hook
 *   (disabled by default; zero hardcoded keys).
 */

import { SPEECH_TAG, type AppLang } from "../lang";

const TTS_RATE_KEY = "asha.tts.rate.v1";
const TTS_VOICE_URI_KEY = "asha.tts.voice_uri.v1";

export type TtsWarningCode =
  | "unsupported_browser"
  | "no_native_voice"
  | "no_indian_english_voice"
  | "fallback_hindi"
  | null;

export interface VoiceSelectionResult {
  voice: SpeechSynthesisVoice | undefined;
  bcp47: string;
  warning: TtsWarningCode;
  availableVoices: SpeechSynthesisVoice[];
}

export interface SpeechSegment {
  text: string;
  lang: "hi-IN" | "en-IN" | "mr-IN" | "kn-IN";
}

export const VOICE_TEST_SAMPLES: Record<AppLang, string> = {
  hi: "नमस्ते, आज आपको किस घर की यात्रा करनी है?",
  en: "Namaste. Which household would you like to visit today?",
  mr: "नमस्कार, आज तुम्हाला कोणत्या घरी भेट द्यायची आहे?",
  kn: "ನಮಸ್ಕಾರ, ಇಂದು ನೀವು ಯಾವ ಮನೆಗೆ ಭೇಟಿ ನೀಡಬೇಕು?",
  hinglish: "Namaste, aaj aapko kis household ki visit karni hai?",
};

/**
 * Common Romanised Hindi tokens used for Hinglish code-switching detection.
 * Names and unknown nouns stay untouched so personal/village names are preserved.
 */
const ROMAN_HINDI_WORDS = new Set([
  "namaste", "namaskar", "aaj", "kal", "parso", "abhi", "phir", "pehle", "baad",
  "kya", "kaun", "kaunse", "kaunsi", "kis", "kisko", "kab", "kaise", "kahan", "kitna", "kitni",
  "main", "hum", "aap", "aapka", "aapki", "aapko", "mujhe", "humein", "tum",
  "ghar", "parivar", "gaav", "gaon", "mahila", "bacha", "baccha", "shishu",
  "kaam", "karna", "karni", "karein", "karo", "kijiye", "hua", "hui", "hue",
  "hai", "hain", "tha", "thi", "the", "ho", "gaya", "gayi", "gaye", "raha", "rahi",
  "nahi", "nahin", "nai", "haan", "ji", "di", "diya", "diye", "liya", "liye",
  "ke", "ki", "ka", "ko", "se", "me", "mein", "par", "aur", "ya", "bhi", "to", "hi",
  "baaki", "poora", "poore", "poori", "adhoore", "agla", "agli", "pichhla", "pichhli",
  "saatva", "aathva", "nauva", "mahina", "mahine", "hafte", "din", "wajan", "kilo",
  "goli", "dawai", "teeka", "jaanch", "madad", "karun", "dekhein", "kholo", "batao",
  "boliye", "suniye", "pakka", "theek", "sahi", "galat", "samajh", "taiyaar",
]);

/** Safe phonetic Devanagari equivalents for common Romanised Hindi function words during TTS only. */
const HINGLISH_TTS_PHONETIC: Record<string, string> = {
  namaste: "नमस्ते",
  aaj: "आज",
  kal: "कल",
  parso: "परसों",
  aap: "आप",
  aapka: "आपका",
  aapki: "आपकी",
  aapko: "आपको",
  mujhe: "मुझे",
  kya: "क्या",
  kab: "कब",
  kis: "किस",
  kaun: "कौन",
  ghar: "घर",
  parivar: "परिवार",
  kaam: "काम",
  karna: "करना",
  karni: "करनी",
  karein: "करें",
  hai: "है",
  hain: "हैं",
  nahi: "नहीं",
  haan: "हाँ",
  ke: "के",
  ki: "की",
  ka: "का",
  ko: "को",
  se: "से",
  mein: "में",
  aur: "और",
  baaki: "बाकी",
  poore: "पूरे",
  ho: "हो",
  gaye: "गए",
  madad: "मदद",
  karun: "करूँ",
};

export function getTtsRate(): number {
  try {
    const raw = Number(localStorage.getItem(TTS_RATE_KEY));
    if (Number.isFinite(raw) && raw >= 0.7 && raw <= 1.3) return raw;
  } catch {
    // ignore
  }
  return 0.94;
}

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
  const target = SPEECH_TAG[lang];
  const prefix = target.slice(0, 2).toLowerCase();
  const matches = voices.filter((v) => {
    const vl = v.lang.toLowerCase();
    if (lang === "en") return vl === "en-in" || (vl.startsWith("en") && isIndianVoice(v));
    if (lang === "mr") return vl.startsWith("mr") || vl.startsWith("hi");
    return vl.startsWith(prefix);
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

  // hi or hinglish
  if (candidates.length > 0) {
    return { voice: candidates[0], bcp47: "hi-IN", warning: null, availableVoices: candidates };
  }
  return { voice: undefined, bcp47: "hi-IN", warning: "no_native_voice", availableVoices: [] };
}

function isHindiToken(token: string): boolean {
  const cleaned = token.toLowerCase().replace(/^[^a-zA-Z0-9\u0900-\u097F]+|[^a-zA-Z0-9\u0900-\u097F]+$/g, "");
  if (!cleaned) return false;
  if (/[\u0900-\u097F]/.test(cleaned)) return true;
  return ROMAN_HINDI_WORDS.has(cleaned);
}

function toSafeHindiSpeechToken(token: string): string {
  const match = token.match(/^([^a-zA-Z0-9\u0900-\u097F]*)([a-zA-Z0-9\u0900-\u097F]+)([^a-zA-Z0-9\u0900-\u097F]*)$/);
  if (!match) return token;
  const [, pre, word, post] = match;
  const mapped = HINGLISH_TTS_PHONETIC[word.toLowerCase()];
  return mapped ? `${pre}${mapped}${post}` : token;
}

/**
 * Segments Hinglish text into natural Hindi (`hi-IN`) and Indian English (`en-IN`) spans
 * without altering the meaning or translating user names/medical terms.
 */
export function segmentHinglishText(text: string): SpeechSegment[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const segments: SpeechSegment[] = [];
  let currentLang: "hi-IN" | "en-IN" = isHindiToken(tokens[0]) ? "hi-IN" : "en-IN";
  let buffer: string[] = [];

  for (const tok of tokens) {
    const lang: "hi-IN" | "en-IN" = isHindiToken(tok) ? "hi-IN" : "en-IN";
    if (lang !== currentLang && buffer.length > 0) {
      segments.push({
        lang: currentLang,
        text: buffer.map((w) => (currentLang === "hi-IN" ? toSafeHindiSpeechToken(w) : w)).join(" "),
      });
      buffer = [];
      currentLang = lang;
    }
    buffer.push(tok);
  }

  if (buffer.length > 0) {
    segments.push({
      lang: currentLang,
      text: buffer.map((w) => (currentLang === "hi-IN" ? toSafeHindiSpeechToken(w) : w)).join(" "),
    });
  }

  return segments;
}

export function diagnoseTtsSupport(lang: AppLang): VoiceSelectionResult {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { voice: undefined, bcp47: SPEECH_TAG[lang], warning: "unsupported_browser", availableVoices: [] };
  }
  const voices = window.speechSynthesis.getVoices();
  return selectIndianVoice(voices, lang, getTtsVoiceUri(lang));
}
