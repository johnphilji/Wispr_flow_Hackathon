/**
 * lang.ts – language preference stored in localStorage.
 *
 * Supported languages and their speech-recognition BCP-47 tags.
 * Wrapped in try/catch so SSR and private-browsing never crash.
 */

export type AppLang = "hi" | "en" | "mr";

export interface LangOption {
  code: AppLang;
  /** Label shown in the selector */
  label: string;
  /** BCP-47 tag for SpeechRecognition.lang */
  bcp47: string;
}

export const LANG_OPTIONS: LangOption[] = [
  { code: "hi", label: "हिन्दी / Hinglish", bcp47: "hi-IN" },
  { code: "en", label: "English", bcp47: "en-IN" },
  { code: "mr", label: "मराठी / Marathi", bcp47: "mr-IN" },
];

const STORAGE_KEY = "asha.lang";
const DEFAULT_LANG: AppLang = "hi";

export function getLang(): AppLang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "hi" || stored === "en" || stored === "mr") return stored;
  } catch {
    // localStorage unavailable (SSR, private mode, quota exceeded) – use default
  }
  return DEFAULT_LANG;
}

export function setLang(lang: AppLang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Silently ignore – preference simply won't persist
  }
}

export function getLangOption(code: AppLang): LangOption {
  return LANG_OPTIONS.find((o) => o.code === code) ?? LANG_OPTIONS[0];
}

