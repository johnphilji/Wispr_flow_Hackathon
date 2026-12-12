/**
 * spokenText.ts – Screen text to what an Indian voice should read: native script, numbers, dates,
 * units and blood pressure in words, and sentences cut where a person would breathe.
 */

import type { AppLang } from "../../lang";
import { spokenNumber, wholeNumber, type SpokenLang } from "./numbers";
import { byRule, SPOKEN_NAMES, SPOKEN_WORDS, spellOut, toKannada } from "./words";

export const VOICE_OF: Record<AppLang, SpokenLang> = { hi: "hi", hinglish: "hi", mr: "mr", kn: "kn", en: "en" };

export interface SpokenChunk {
  voice: SpokenLang;
  text: string;
}

const MONTHS_EN = "January February March April May June July August September October November December".split(" ");
const MONTHS: Record<SpokenLang, string[]> = {
  en: MONTHS_EN,
  hi: "जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर".split(" "),
  mr: "जानेवारी फेब्रुवारी मार्च एप्रिल मे जून जुलै ऑगस्ट सप्टेंबर ऑक्टोबर नोव्हेंबर डिसेंबर".split(" "),
  kn: "ಜನವರಿ ಫೆಬ್ರವರಿ ಮಾರ್ಚ್ ಏಪ್ರಿಲ್ ಮೇ ಜೂನ್ ಜುಲೈ ಆಗಸ್ಟ್ ಸೆಪ್ಟೆಂಬರ್ ಅಕ್ಟೋಬರ್ ನವೆಂಬರ್ ಡಿಸೆಂಬರ್".split(" "),
};
const MONTH_RE = MONTHS_EN.map((m) => m.slice(0, 3)).join("|");

/** hi, mr, kn, en */
const UNITS: Array<[RegExp, [string, string, string, string]]> = [
  [/\bkgs?\b|\bkilo(?:gram)?s?\b/gi, ["किलो", "किलो", "ಕೆಜಿ", "kilos"]],
  [/\bg\/dl\b/gi, ["ग्राम", "ग्रॅम", "ಗ್ರಾಂ", "grams per decilitre"]],
  [/\bmg\/dl\b/gi, ["मिलीग्राम", "मिलीग्रॅम", "ಮಿಲಿಗ್ರಾಂ", "milligrams per decilitre"]],
  [/°\s*F\b/gi, [" डिग्री", " डिग्री", " ಡಿಗ್ರಿ", " degrees"]],
  [/°\s*C\b/gi, [" डिग्री सेल्सियस", " डिग्री सेल्सियस", " ಡಿಗ್ರಿ ಸೆಲ್ಸಿಯಸ್", " degrees Celsius"]],
  [/%/g, [" प्रतिशत", " टक्के", " ಪ್ರತಿಶತ", " percent"]],
  [/\bMB\b/g, ["एमबी", "एमबी", "ಎಂಬಿ", "megabytes"]],
  [/\bHb\b/g, ["हीमोग्लोबिन", "हिमोग्लोबिन", "ಹಿಮೋಗ್ಲೋಬಿನ್", "haemoglobin"]],
];
const COLUMN: Record<SpokenLang, 0 | 1 | 2 | 3> = { hi: 0, mr: 1, kn: 2, en: 3 };
const AND: Record<SpokenLang, string> = { hi: "और", mr: "आणि", kn: "ಮತ್ತು", en: "and" };
const OVER: Record<SpokenLang, string> = { hi: "बटा", mr: "बटा", kn: "ಬೈ", en: "over" };

/** Marathi and Kannada fall back to English sentences in a few places: those need the English voice. */
const ENGLISH_SENTENCE = /\b(?:the|is|are|was|were|this|that|your|you|not|and|of|for|with|please|cannot|could)\b/i;
const NATIVE = /[ऀ-ॿಀ-೿]/;

function word(w: string, lang: SpokenLang, sentenceStart: boolean): string {
  const lower = w.toLowerCase();
  const name = /^[A-Z][a-z]/.test(w) && !sentenceStart ? SPOKEN_NAMES.get(lower) : undefined;
  const acronym = /^[A-Z]{2,5}$/.test(w) || !/[aeiouy]/i.test(w);
  const native = name ?? SPOKEN_WORDS.get(lower) ?? (acronym ? spellOut(w) : byRule(w));
  return lang === "kn" ? toKannada(native) : native;
}

/** "BP" in an Indian-language sentence, "B P" for the English voice. */
const englishWord = (w: string) => (w === "ASHA" ? "Asha" : /^[A-Z]{2,5}$/.test(w) ? Array.from(w).join(" ") : w);

function speakable(sentence: string, lang: SpokenLang, year: number): string {
  // "Wajan (kg) 57 kg", "Hemoglobin (Hb)": nobody says the unit or the short form twice.
  let s = sentence.replace(/\s*\((?:kg|cm|hb|bp|mmhg|m?g\/dl|°\s?[fc]|%)\)/gi, "");
  const num = (raw: string) => spokenNumber(raw, lang);
  // Dates first: "12 Nov 2026". The current year is left out, as people do.
  s = s.replace(new RegExp(`\\b(\\d{1,2}) (${MONTH_RE})[a-z]*\\.?(?: (\\d{4}))?\\b`, "gi"), (_, d, m, y) => {
    const month = MONTHS[lang][MONTHS_EN.findIndex((x) => x.slice(0, 3).toLowerCase() === m.toLowerCase())];
    return `${wholeNumber(Number(d), lang)} ${month}${y && Number(y) !== year ? ` ${num(y)}` : ""}`;
  });
  s = s.replace(/(\d{2,3})\s*\/\s*(\d{2,3})(?!\d)/g, (_, a, b) => `${num(a)} ${OVER[lang]} ${num(b)}`);
  for (const [re, forms] of UNITS) s = s.replace(re, (m, at: number) => (/\d$/.test(s.slice(0, at)) ? " " : "") + forms[COLUMN[lang]]);
  s = s.replace(/(\d),(?=\d{2,3}\b)/g, "$1");
  s = s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966)).replace(/[೦-೯]/g, (d) => String(d.charCodeAt(0) - 0x0ce6));
  s = s.replace(/(\d)\s*[-–]\s*(?=\d)/g, lang === "en" ? "$1 to " : "$1, ");
  s = s.replace(/\d+(?:\.\d+)?/g, (n) => ` ${num(n)} `);
  // A label and its value ("Wajan: 56 kilo") need a breath, not a colon.
  s = s.replace(/[:;()[\]{}·•|—–…]+|\s\/\s|\s-\s/g, ", ").replace(/["“”‘’*_#<>=+~^]/g, "").replace(/\//g, " ");
  const first = s.search(/[A-Za-z]/);
  s = s.replace(/[A-Za-z][A-Za-z']*/g, (w, at: number) =>
    lang === "en" ? englishWord(w) : word(w.replace(/'s?$/, ""), lang, at === first)
  );
  s = s.replace(/&/g, ` ${AND[lang]} `);
  return s
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.?!।])/g, "$1")
    .replace(/,(?:\s*,)+/g, ",")
    .replace(/,\s*([.?!।])/g, "$1")
    .replace(/^[,\s.]+/, "")
    .trim();
}

/** The sentences to say, in order, each with the voice that should say it. */
export function spokenChunks(text: string, lang: AppLang, year = new Date().getFullYear()): SpokenChunk[] {
  const main = VOICE_OF[lang];
  // A full stop inside a number or a short form is not the end of a sentence.
  const sentences = text.split(/(?<=[।?!…])\s*|(?<=[^\d\s]\.|\d\.)\s+|\n+/);
  const out: SpokenChunk[] = [];
  for (const sentence of sentences) {
    if (!sentence?.trim()) continue;
    const voice = (main === "mr" || main === "kn") && !NATIVE.test(sentence) && ENGLISH_SENTENCE.test(sentence) ? "en" : main;
    const said = speakable(sentence, voice, year);
    if (!/[A-Za-zऀ-ॿಀ-೿]/.test(said)) continue;
    const stop = voice === "hi" ? "।" : ".";
    const closed = /[?!]$/.test(said) ? said : said.replace(/[.,।\s]+$/, "") + stop;
    const before = out[out.length - 1];
    // "नमस्ते!" or "ठीक है।" alone sounds clipped: let it lead into the next sentence.
    if (before?.voice === voice && before.text.length <= 12 && closed.length < 100) before.text += ` ${closed}`;
    else out.push(...breathe(closed).map((t) => ({ voice, text: t })));
  }
  return out;
}

/** Very long sentences are cut at commas so the first words come quickly. */
function breathe(sentence: string, max = 140): string[] {
  if (sentence.length <= max) return [sentence];
  const parts: string[] = [];
  let rest = sentence;
  while (rest.length > max) {
    let cut = rest.lastIndexOf(",", max);
    if (cut < 30) cut = rest.lastIndexOf(" ", max) - 1;
    if (cut < 30) break;
    parts.push(rest.slice(0, cut + 1).trim());
    rest = rest.slice(cut + 1).trim();
  }
  return rest ? [...parts, rest] : parts;
}
