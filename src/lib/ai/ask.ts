/**
 * ask.ts – Asking the optional online AI from the phone. Off until she says yes once; never in
 * offline mode or with "voice only on this phone". Only the question is sent, without names or numbers.
 */

import type { AppLang } from "../lang";
import { langPick } from "../lang";
import { nameFits } from "../nameMatch";
import { isVillageMode } from "../villageMode";
import { getOnlyDevice } from "../voice/providers";
import type { AiAnswer } from "./answer";

const CONSENT = "asha.ai.v1";
const WAIT_MS = 6000;
const READY_MS = 1500;

export function aiAllowed(): boolean {
  try {
    return localStorage.getItem(CONSENT) === "1";
  } catch {
    return false;
  }
}
export function setAiAllowed(on: boolean): void {
  try {
    if (on) localStorage.setItem(CONSENT, "1");
    else localStorage.removeItem(CONSENT);
  } catch {
    // Asked again next time
  }
}

async function post(body: object, ms: number): Promise<{ ready?: boolean; answer?: AiAnswer | null } | null> {
  try {
    const res = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(ms),
    });
    return await res.json();
  } catch {
    return null;
  }
}

/** Is there anything to offer: online, not in offline mode, and a key on the server. */
export async function aiReady(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.onLine || isVillageMode() || getOnlyDevice()) return false;
  return (await post({ check: true }, READY_MS))?.ready === true;
}

const NOT_LETTERS = new RegExp("[^\\p{L}\\p{M}]", "gu");

/** Household names and long numbers (phone, Aadhaar) never leave the phone. */
export function withoutNames(text: string, names: string[]): string {
  const parts = Array.from(new Set(names.flatMap((n) => n.split(/\s+/)))).filter((p) => p.length > 2);
  return text
    .replace(/[0-9०-९೦-೯][0-9०-९೦-೯\s-]{6,}[0-9०-९೦-೯]/g, "…")
    .split(/(\s+)/)
    .map((w) => {
      const bare = w.replace(NOT_LETTERS, "");
      return bare.length > 2 && parts.some((p) => nameFits(bare, p)) ? "…" : w;
    })
    .join("")
    .slice(0, 300);
}

export async function askOnline(question: string, lang: AppLang, names: string[] = []): Promise<AiAnswer | null> {
  return (await post({ question: withoutNames(question, names), lang }, WAIT_MS))?.answer ?? null;
}

const COPY = {
  hi: { offer: "यह मुझे नहीं पता। ऑनलाइन एआई से पूछूँ? सिर्फ़ यह सवाल गूगल को जाएगा, कोई रिकॉर्ड नहीं।", ask: "ऑनलाइन AI से पूछें", tag: "ऑनलाइन AI का जवाब। ग़लत हो सकता है, ANM या डॉक्टर से पक्का करें।", wait: "ऑनलाइन पूछ रही हूँ…", failed: "ऑनलाइन जवाब नहीं मिला। अपनी ANM से पूछें।", off: "ऑनलाइन AI बंद करें" },
  hinglish: { offer: "Yeh mujhe nahi pata. Online AI se poochhoon? Sirf yeh sawaal Google ko jayega, koi record nahi.", ask: "Online AI se poochhein", tag: "Online AI ka jawab. Galat ho sakta hai, ANM ya doctor se pakka karein.", wait: "Online poochh rahi hoon…", failed: "Online jawab nahi mila. Apni ANM se poochhein.", off: "Online AI band karein" },
  en: { offer: "I do not know this. Shall I ask the online AI? Only this question goes to Google, no records.", ask: "Ask the online AI", tag: "Answer from online AI. It can be wrong: check with the ANM or doctor.", wait: "Asking online…", failed: "No answer came from online. Please ask your ANM.", off: "Turn off online AI" },
  mr: { offer: "हे मला माहीत नाही. ऑनलाइन एआयला विचारू का? फक्त हा प्रश्न गूगलला जाईल, कोणतीही नोंद नाही.", ask: "ऑनलाइन AI ला विचारा", tag: "ऑनलाइन AI चे उत्तर. चुकीचे असू शकते, ANM किंवा डॉक्टरांकडून खात्री करा.", wait: "ऑनलाइन विचारत आहे…", failed: "ऑनलाइन उत्तर मिळाले नाही. तुमच्या ANM ला विचारा.", off: "ऑनलाइन AI बंद करा" },
  kn: { offer: "ಇದು ನನಗೆ ಗೊತ್ತಿಲ್ಲ. ಆನ್‌ಲೈನ್ ಎಐ ಅನ್ನು ಕೇಳಲೇ? ಈ ಪ್ರಶ್ನೆ ಮಾತ್ರ ಗೂಗಲ್‌ಗೆ ಹೋಗುತ್ತದೆ, ದಾಖಲೆಗಳು ಹೋಗುವುದಿಲ್ಲ.", ask: "ಆನ್‌ಲೈನ್ AI ಅನ್ನು ಕೇಳಿ", tag: "ಆನ್‌ಲೈನ್ AI ಉತ್ತರ. ತಪ್ಪಿರಬಹುದು, ANM ಅಥವಾ ವೈದ್ಯರಲ್ಲಿ ಖಚಿತಪಡಿಸಿ.", wait: "ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಕೇಳುತ್ತಿದ್ದೇನೆ…", failed: "ಆನ್‌ಲೈನ್ ಉತ್ತರ ಸಿಗಲಿಲ್ಲ. ನಿಮ್ಮ ANM ಅವರನ್ನು ಕೇಳಿ.", off: "ಆನ್‌ಲೈನ್ AI ಆಫ್ ಮಾಡಿ" },
};
export const aiCopy = (lang: AppLang) => langPick(COPY, lang);
