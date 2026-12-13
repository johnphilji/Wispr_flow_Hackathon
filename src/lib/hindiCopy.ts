/**
 * hindiCopy.ts – Hindi on the screen is written in Hindi letters. Much of the copy exists once, in
 * Roman letters, for Hinglish; here it is turned into Devanagari with the same word list the voice
 * uses (voice/spoken/words.ts), so both always say the same thing. Names and values put into a
 * sentence stay exactly as the worker saved them.
 */

import { byRule, SPOKEN_WORDS } from "./voice/spoken/words";

/** Short forms as Indian health workers write them in Hindi. Anything else in capitals stays. */
const SHORT = new Map(
  Object.entries({
    BP: "बीपी", ANM: "एएनएम", CHO: "सीएचओ", PHC: "पीएचसी", CHC: "सीएचसी", SMS: "SMS", HBNC: "HBNC", HBYC: "HBYC", NCD: "एनसीडी", TB: "टीबी",
    ID: "आईडी", ASHA: "आशा", AI: "AI", OK: "ठीक है", IFA: "आईएफए", TT: "टीटी", Td: "टीडी", Hb: "Hb", kg: "किलो", LMP: "LMP", EDD: "EDD",
  })
);
/** Addresses, file names and units are not words. */
const KEEP = /https?:\/\/\S+|\S+@\S+|\S*\w\.(?:json|csv|pdf|com|in)\b|\b(?:mg|g)\/dL\b|\bmmHg\b|\bMB\b|°\s?[FC]\b/gi;

const unknown = new Set<string>();
/** For the test that keeps the word list complete. */
export const unknownHindiWords = () => Array.from(unknown).sort();

function one(w: string): string {
  const short = SHORT.get(w);
  if (short) return short;
  const known = SPOKEN_WORDS.get(w.toLowerCase());
  if (known) return known;
  if (/^[A-Z0-9]{2,}$/.test(w) || w.length === 1) return w;
  unknown.add(w);
  return byRule(w) || w;
}

const words = (s: string) =>
  s.replace(/\bnot recorded\b/gi, "darj nahi").replace(/[A-Za-z]+(?:'[A-Za-z]+)*/g, one);

export function hindiText(text: string, keep: string[] = []): string {
  if (!/[A-Za-z]/.test(text)) return text;
  const escaped = keep.filter((k) => /[A-Za-z]/.test(k)).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = escaped.length ? new RegExp(`${escaped.sort((a, b) => b.length - a.length).join("|")}|${KEEP.source}`, "g") : KEEP;
  let out = "";
  let at = 0;
  for (const m of Array.from(text.matchAll(re))) {
    out += words(text.slice(at, m.index)) + m[0];
    at = m.index! + m[0].length;
  }
  return (out + words(text.slice(at))).replace(/(?<=[\u0900-\u0963])\.(?=\s|$|["”’)])/g, "।");
}

const strings = (v: unknown): string[] =>
  typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];

const done = new WeakMap<object, unknown>();

/** The same copy object with every sentence, and every sentence its functions make, in Hindi letters. */
export function hindiCopy<T>(copy: T): T {
  if (typeof copy === "string") return hindiText(copy) as T;
  if (copy === null || (typeof copy !== "object" && typeof copy !== "function")) return copy;
  const ready = done.get(copy as object);
  if (ready) return ready as T;
  let out: unknown;
  if (typeof copy === "function") {
    const fn = copy as unknown as (...a: unknown[]) => unknown;
    out = (...args: unknown[]) => {
      const said = fn(...args);
      return typeof said === "string" ? hindiText(said, args.flatMap(strings)) : hindiCopy(said);
    };
  } else if (Array.isArray(copy)) out = copy.map(hindiCopy);
  else out = Object.fromEntries(Object.entries(copy as object).map(([k, v]) => [k, hindiCopy(v)]));
  done.set(copy as object, out);
  return out as T;
}
