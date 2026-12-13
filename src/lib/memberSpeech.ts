/** memberSpeech.ts – "Sunita Devi, 28 saal" → name and age. Unclear numbers are left out, not guessed. */

import { parseHindiNumber } from "./hindiNumbers";

const YEARS = "saal|sal|years?|yrs?|varsh|varshe|baras|साल|वर्ष|वर्षे|वर्षांची|वर्षांचा|बरस|ವರ್ಷ|ವರ್ಷದ";
const LETTER = "[\\p{L}\\p{M}]";
const FILLER = new RegExp(
  `(?<!${LETTER})(?:(?:uska|uski|iska|iski|mera|meri|her|his|my|the)\\s+)?(?:naam|name|umar|umr|age|old|hai|hain|is|aur|and|lagbhag|about|karib|nam|नाम|उम्र|उमर|है|और|लगभग|करीब|क़रीब|नाव|वय|आहे|आणि|अंदाजे|ಹೆಸರು|ವಯಸ್ಸು|ಮತ್ತು|ಸುಮಾರು)(?!${LETTER})`,
  "giu"
);

export function parseNameAge(text: string): { name: string; age?: number } {
  const t = text.normalize("NFC").replace(/[,।?!]/g, " ").replace(/\s+/g, " ").trim();
  const m = new RegExp(`(\\S+(?:\\s\\S+)?)\\s+(?:${YEARS})(?!${LETTER})`, "iu").exec(t);
  let age: number | undefined;
  let rest = t;
  if (m) {
    // "Devi 28 saal" and "assi do saal": try both words, then the last one.
    const tries = [m[1], m[1].split(" ").pop()!];
    const word = tries.find((w) => parseHindiNumber(w.toLowerCase()) !== null);
    const n = word === undefined ? null : parseHindiNumber(word.toLowerCase());
    if (word !== undefined && n !== null && Number.isInteger(n) && n >= 0 && n <= 120) {
      age = n;
      const end = m.index + m[1].length;
      rest = `${t.slice(0, end - word.length)} ${t.slice(m.index + m[0].length)}`;
    }
  }
  const name = rest
    .replace(FILLER, " ")
    .replace(/[0-9०-९೦-೯.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(new RegExp(`(^|\\s)([a-z])`, "g"), (_, s: string, l: string) => s + l.toUpperCase());
  return { name, age };
}
