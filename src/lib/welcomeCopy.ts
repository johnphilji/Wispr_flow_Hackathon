/** welcomeCopy.ts – Words of the opening screens: logo, language choice, login. */

import { langPick, type AppLang } from "./lang";

/** Before a language is chosen, the promise is shown in each one in turn. */
export const PROMISE: Array<{ lang: string; text: string }> = [
  { lang: "hi", text: "आप बोलिए, साथी लिखेगी।" },
  { lang: "en", text: "You speak. Saathi writes." },
  { lang: "mr", text: "तुम्ही बोला, साथी लिहील." },
  { lang: "kn", text: "ನೀವು ಮಾತನಾಡಿ, ಸಾಥಿ ಬರೆಯುತ್ತಾಳೆ." },
];

/** A letter everyone who reads the language knows, and what Saathi says when it is chosen. */
export const LANGUAGE_CARD: Record<AppLang, { letter: string; greeting: string }> = {
  hi: { letter: "अ", greeting: "नमस्ते! मैं आपकी साथी हूँ।" },
  hinglish: { letter: "Aa", greeting: "Namaste! Main aapki Saathi hoon." },
  en: { letter: "E", greeting: "Hello! I am your Saathi." },
  mr: { letter: "म", greeting: "नमस्कार! मी तुमची साथी आहे." },
  kn: { letter: "ಕ", greeting: "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಸಾಥಿ." },
};

const COPY = {
  hi: {
    langHint: "इसे बाद में भी बदल सकते हैं।",
    continue: "आगे बढ़ें",
    back: "वापस",
    changeLang: "भाषा बदलें",
    or: "या",
    noAccount: "बिना अकाउंट के शुरू करें",
    noAccountHint: "सब कुछ इसी फ़ोन पर रहेगा। अकाउंट बाद में भी जोड़ सकते हैं।",
    showPassword: "पासवर्ड दिखाएँ",
    hidePassword: "पासवर्ड छिपाएँ",
    welcomeBack: "फिर से स्वागत है",
  },
  hinglish: {
    langHint: "Ise baad mein bhi badal sakte hain.",
    continue: "Aage badhein",
    back: "Wapas",
    changeLang: "Bhasha badlein",
    or: "ya",
    noAccount: "Bina account ke shuru karein",
    noAccountHint: "Sab kuch isi phone par rahega. Account baad mein bhi jod sakte hain.",
    showPassword: "Password dikhayein",
    hidePassword: "Password chhupayein",
    welcomeBack: "Phir se swagat hai",
  },
  en: {
    langHint: "You can change this later.",
    continue: "Continue",
    back: "Back",
    changeLang: "Change language",
    or: "or",
    noAccount: "Start without an account",
    noAccountHint: "Everything stays on this phone. You can add an account later.",
    showPassword: "Show password",
    hidePassword: "Hide password",
    welcomeBack: "Welcome back",
  },
  mr: {
    langHint: "हे नंतरही बदलता येईल.",
    continue: "पुढे जा",
    back: "मागे",
    changeLang: "भाषा बदला",
    or: "किंवा",
    noAccount: "खात्याशिवाय सुरू करा",
    noAccountHint: "सर्व काही याच फोनवर राहील. खाते नंतरही जोडता येईल.",
    showPassword: "पासवर्ड दाखवा",
    hidePassword: "पासवर्ड लपवा",
    welcomeBack: "पुन्हा स्वागत आहे",
  },
  kn: {
    langHint: "ಇದನ್ನು ನಂತರವೂ ಬದಲಾಯಿಸಬಹುದು.",
    continue: "ಮುಂದುವರಿಯಿರಿ",
    back: "ಹಿಂದೆ",
    changeLang: "ಭಾಷೆ ಬದಲಾಯಿಸಿ",
    or: "ಅಥವಾ",
    noAccount: "ಖಾತೆ ಇಲ್ಲದೆ ಪ್ರಾರಂಭಿಸಿ",
    noAccountHint: "ಎಲ್ಲವೂ ಈ ಫೋನ್‌ನಲ್ಲೇ ಇರುತ್ತದೆ. ಖಾತೆಯನ್ನು ನಂತರವೂ ಸೇರಿಸಬಹುದು.",
    showPassword: "ಪಾಸ್‌ವರ್ಡ್ ತೋರಿಸಿ",
    hidePassword: "ಪಾಸ್‌ವರ್ಡ್ ಮರೆಮಾಡಿ",
    welcomeBack: "ಮತ್ತೆ ಸ್ವಾಗತ",
  },
};

export type WelcomeCopy = (typeof COPY)["en"];
export const welcomeCopy = (lang: AppLang): WelcomeCopy => langPick(COPY, lang);
