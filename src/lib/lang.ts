/**
 * lang.ts – Separate App Interface, Voice Input, and Voice Output language preferences.
 *
 * Supports 5 first-class options:
 * - hi       (हिंदी, hi-IN)
 * - en       (English India, en-IN)
 * - mr       (मराठी, mr-IN)
 * - kn       (ಕನ್ನಡ, kn-IN)
 * - hinglish (Hinglish code-switching, hi-IN)
 *
 * Wrapped in try/catch so SSR and private-browsing never crash.
 */

import { hindiCopy } from "./hindiCopy";

export type AppLang = "hi" | "en" | "mr" | "kn" | "hinglish";

export interface LangOption {
  code: AppLang;
  /** Short badge code */
  short: string;
  /** Native label shown in the selector */
  label: string;
  /** Secondary hint */
  nativeHint: string;
  /** BCP-47 tag for SpeechRecognition.lang & TTS */
  bcp47: string;
}

export const LANG_OPTIONS: LangOption[] = [
  { code: "hi", short: "HI", label: "हिंदी", nativeHint: "Hindi", bcp47: "hi-IN" },
  { code: "hinglish", short: "HG", label: "Hinglish", nativeHint: "Hindi + English", bcp47: "hi-IN" },
  { code: "en", short: "EN", label: "English (India)", nativeHint: "Indian English", bcp47: "en-IN" },
  { code: "mr", short: "MR", label: "मराठी", nativeHint: "Marathi", bcp47: "mr-IN" },
  { code: "kn", short: "KN", label: "ಕನ್ನಡ", nativeHint: "Kannada", bcp47: "kn-IN" },
];

export const SPEECH_TAG = Object.fromEntries(LANG_OPTIONS.map((o) => [o.code, o.bcp47])) as Record<AppLang, string>;

const STORAGE_KEY = "asha.lang";
const VOICE_INPUT_KEY = "asha.voice_input_lang";
const VOICE_OUTPUT_KEY = "asha.voice_output_lang";
const DEFAULT_LANG: AppLang = "hi";

export function langPick<T>(
  map: { hi: T; en: T; mr: T; kn?: T; hinglish?: T },
  lang: AppLang
): T {
  if (lang === "kn") return map.kn ?? map.en;
  if (lang === "hinglish") return map.hinglish ?? map.hi;
  return lang === "hi" ? hindiCopy(map.hi) : map[lang] ?? map.hi;
}

export function isValidLang(value: string | null): value is AppLang {
  return value === "hi" || value === "en" || value === "mr" || value === "kn" || value === "hinglish";
}

export function getLang(): AppLang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isValidLang(stored)) return stored;
  } catch {
    // localStorage unavailable (SSR, private mode, quota exceeded)
  }
  return DEFAULT_LANG;
}

export function setLang(lang: AppLang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Silently ignore
  }
}

export function getVoiceInputLang(): AppLang {
  try {
    const stored = localStorage.getItem(VOICE_INPUT_KEY);
    if (isValidLang(stored)) return stored;
  } catch {
    // ignore
  }
  return getLang();
}

export function setVoiceInputLang(lang: AppLang): void {
  try {
    localStorage.setItem(VOICE_INPUT_KEY, lang);
  } catch {
    // ignore
  }
}

export function getVoiceResponseLang(): AppLang {
  try {
    const stored = localStorage.getItem(VOICE_OUTPUT_KEY);
    if (isValidLang(stored)) return stored;
  } catch {
    // ignore
  }
  return getLang();
}

export function setVoiceResponseLang(lang: AppLang): void {
  try {
    localStorage.setItem(VOICE_OUTPUT_KEY, lang);
  } catch {
    // ignore
  }
}

export function getLangOption(code: AppLang): LangOption {
  return LANG_OPTIONS.find((o) => o.code === code) ?? LANG_OPTIONS[0];
}
