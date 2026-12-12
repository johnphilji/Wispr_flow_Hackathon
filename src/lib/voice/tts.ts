/**
 * tts.ts – Language-aware Indian Text-to-Speech provider abstraction.
 *
 * Root-cause design fixes for continuous Hinglish speech:
 * - Never split a sentence into per-word or per-token SpeechSynthesisUtterance objects.
 *   Switching voices or calling synth.speak() inside onend callbacks mid-sentence causes
 *   300–800ms engine restart gaps ("Namaste ... aaj aapki ... next visit ...").
 * - Instead, synthesize each sentence as ONE continuous utterance with ONE Indian voice:
 *   - For `hi` or `hinglish` on an `hi-IN` Indian voice, unambiguously Hindi Romanised tokens
 *     are lightly normalized to Devanagari within that SINGLE utterance while English words,
 *     healthcare terms, numbers, and personal/village names stay intact.
 *   - If only an `en-IN` voice is available for Hinglish, keep natural Romanised text intact
 *     and speak as ONE continuous utterance.
 *   - Never silently fall back to foreign (en-US / en-GB) voices or misread Kannada script.
 */

import { SPEECH_TAG, type AppLang } from "../lang";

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

export interface SpeechSegment {
  text: string;
  lang: "hi-IN" | "en-IN" | "mr-IN" | "kn-IN";
}

export const VOICE_TEST_SAMPLES: Record<AppLang, string> = {
  hi: "नमस्ते, आज आपको किस घर जाना है?",
  en: "Namaste, which household would you like to visit today?",
  mr: "नमस्कार, आज तुम्हाला कोणत्या घरी जायचे आहे?",
  kn: "ನಮಸ್ಕಾರ, ಇಂದು ನೀವು ಯಾವ ಮನೆಗೆ ಭೇಟಿ ನೀಡಬೇಕು?",
  hinglish: "Namaste, aaj aapko kis household ki visit karni hai?",
};

export const HINGLISH_FLOW_TEST_PHRASES: readonly string[] = [
  "Namaste, aaj aapki next visit kab hai?",
  "Aaj mujhe Sunita ke ghar jaana hai.",
  "Your next follow-up is scheduled for kal.",
  "Namaste ASHA Ji, aaj aapke five follow-ups pending hain.",
  "Aapka next appointment Monday ko hai.",
];

/**
 * Unambiguous Romanised Hindi tokens for natural Hindi voice pronunciation inside a SINGLE
 * Hinglish utterance. English loanwords, numbers, medical terms, and personal names stay untouched.
 */
const HINGLISH_TTS_PHONETIC: Record<string, string> = {
  namaste: "नमस्ते",
  namaskar: "नमस्कार",
  aaj: "आज",
  kal: "कल",
  parso: "परसों",
  abhi: "अभी",
  phir: "फिर",
  pehle: "पहले",
  baad: "बाद",
  aap: "आप",
  aapka: "आपका",
  aapki: "आपकी",
  aapke: "आपके",
  aapko: "आपको",
  mujhe: "मुझे",
  humein: "हमें",
  hum: "हम",
  main: "मैं",
  kya: "क्या",
  kab: "कब",
  kis: "किस",
  kisko: "किसको",
  kaun: "कौन",
  kaunse: "कौनसे",
  kaunsi: "कौनसी",
  kaise: "कैसे",
  kahan: "कहाँ",
  kitna: "कितना",
  kitni: "कितनी",
  kitne: "कितने",
  kyon: "क्यों",
  ghar: "घर",
  parivar: "परिवार",
  gaav: "गाँव",
  gaon: "गाँव",
  mahila: "महिला",
  bacha: "बच्चा",
  baccha: "बच्चा",
  shishu: "शिशु",
  kaam: "काम",
  karna: "करना",
  karni: "करनी",
  karein: "करें",
  karo: "करो",
  kijiye: "कीजिए",
  jaana: "जाना",
  jana: "जाना",
  jaayein: "जाएँ",
  jaiye: "जाइए",
  aana: "आना",
  hua: "हुआ",
  hui: "हुई",
  hue: "हुए",
  hai: "है",
  hain: "हैं",
  tha: "था",
  thi: "थी",
  the: "थे",
  ho: "हो",
  gaya: "गया",
  gayi: "गई",
  gaye: "गए",
  raha: "रहा",
  rahi: "रही",
  hoon: "हूँ",
  nahi: "नहीं",
  nahin: "नहीं",
  nai: "नहीं",
  haan: "हाँ",
  ji: "जी",
  di: "दी",
  diya: "दिया",
  diye: "दिए",
  liya: "लिया",
  liye: "लिए",
  ke: "के",
  ki: "की",
  ka: "का",
  ko: "को",
  se: "से",
  mein: "में",
  par: "पर",
  aur: "और",
  ya: "या",
  bhi: "भी",
  baaki: "बाकी",
  poora: "पूरा",
  poore: "पूरे",
  poori: "पूरी",
  adhoore: "अधूरे",
  agla: "अगला",
  agli: "अगली",
  pichhla: "पिछला",
  pichhli: "पिछली",
  saatva: "सातवाँ",
  aathva: "आठवाँ",
  nauva: "नौवाँ",
  mahina: "महीना",
  mahine: "महीने",
  hafte: "हफ्ते",
  din: "दिन",
  wajan: "वजन",
  kilo: "किलो",
  goli: "गोली",
  dawai: "दवाई",
  teeka: "टीका",
  jaanch: "जाँच",
  madad: "मदद",
  karun: "करूँ",
  dekhein: "देखें",
  kholo: "खोलो",
  batao: "बताओ",
  boliye: "बोलिए",
  suniye: "सुनिए",
  pakka: "पक्का",
  theek: "ठीक",
  sahi: "सही",
  galat: "गलत",
  samajh: "समझ",
  taiyaar: "तैयार",
  chahti: "चाहती",
  chahiye: "चाहिए",
  yahan: "यहाँ",
  wahan: "वहाँ",
  daura: "दौरा",
  daure: "दौरे",
};

export function getTtsRate(): number {
  try {
    const raw = Number(localStorage.getItem(TTS_RATE_KEY));
    if (Number.isFinite(raw) && raw >= 0.7 && raw <= 1.3) return raw;
  } catch {
    // ignore
  }
  return 0.96;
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
 * Prepares Hinglish text for ONE continuous `hi-IN` Indian voice utterance without breaking
 * the sentence or translating English loanwords, healthcare terms, numbers, or personal names.
 */
export function prepareHinglishForHindiVoice(text: string): string {
  const cleaned = text.trim();
  if (!cleaned) return "";

  return cleaned
    .split(/(\s+)/)
    .map((part) => {
      if (/^\s+$/.test(part)) return part;
      const match = part.match(/^([^a-zA-Z0-9\u0900-\u097F]*)([a-zA-Z0-9\u0900-\u097F]+)([^a-zA-Z0-9\u0900-\u097F]*)$/);
      if (!match) return part;
      const [, pre, word, post] = match;
      // Preserve uppercase acronyms like ASHA, BP, HBNC verbatim
      if (word.length >= 2 && word === word.toUpperCase() && /[A-Z]/.test(word)) {
        return part;
      }
      const mapped = HINGLISH_TTS_PHONETIC[word.toLowerCase()];
      return mapped ? `${pre}${mapped}${post}` : part;
    })
    .join("");
}

/**
 * Prepares an utterance text for the target language and chosen Indian voice.
 * Keeps `en-IN` and `kn-IN` untouched; only normalizes unambiguous Romanised Hindi tokens when
 * speaking through a real `hi-IN` voice.
 */
export function prepareSpeechText(
  text: string,
  lang: AppLang,
  voiceLang?: string
): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  const vl = (voiceLang ?? "").toLowerCase();
  if ((lang === "hinglish" || lang === "hi") && vl.startsWith("hi")) {
    return prepareHinglishForHindiVoice(trimmed);
  }
  return trimmed;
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

/** Retained for unit inspection: classifies contiguous language phrases cleanly. */
export function segmentHinglishText(text: string): SpeechSegment[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const isHi = (tok: string) => {
    const clean = tok.toLowerCase().replace(/^[^a-zA-Z0-9\u0900-\u097F]+|[^a-zA-Z0-9\u0900-\u097F]+$/g, "");
    return /[\u0900-\u097F]/.test(clean) || clean in HINGLISH_TTS_PHONETIC;
  };

  const segments: SpeechSegment[] = [];
  let currentLang: "hi-IN" | "en-IN" = isHi(tokens[0]) ? "hi-IN" : "en-IN";
  let buffer: string[] = [];

  for (const tok of tokens) {
    const lang: "hi-IN" | "en-IN" = isHi(tok) ? "hi-IN" : "en-IN";
    if (lang !== currentLang && buffer.length > 0) {
      segments.push({ lang: currentLang, text: buffer.join(" ") });
      buffer = [];
      currentLang = lang;
    }
    buffer.push(tok);
  }
  if (buffer.length > 0) {
    segments.push({ lang: currentLang, text: buffer.join(" ") });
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
