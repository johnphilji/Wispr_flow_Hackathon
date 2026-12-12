/**
 * pregnancy.ts – Weeks, last period, expected delivery date and age from spoken text.
 * Dates are worked out only from a last period date the worker said, by the rule in ASHA Module 6
 * ("count nine months after that date, add seven days"), and are shown as approximate.
 */

import { addDaysISO } from "../dates";
import { COMPOUND_NUMBER, convertDevanagariDigits, HINDI_NUMBER_WORDS, parseHindiNumber, repairHeard } from "../hindiNumbers";
import { addMonthsClamped } from "../live/grounder";

const END = "(?![a-z\\u0900-\\u0963\\u0c80-\\u0cff])";
const START = "(?:^|[\\s,।.:(])";
/** "32", "thirty two", "battis": the offline recogniser writes every number as words. */
const COUNT = `(\\d{1,2}|${COMPOUND_NUMBER}|${Object.keys(HINDI_NUMBER_WORDS).sort((a, b) => b.length - a.length).join("|")})`;
const N = "(\\d{1,2}|[a-z]+(?:[\\s-][a-z]+)?|[\\u0900-\\u0963]+)";

/** Weeks of pregnancy said as such. "2 hafte baad" and "3 weeks se khansi" are not. */
export function weeksMentions(norm: string): Array<{ weeks: number; start: number; end: number }> {
  const re = new RegExp(
    `${START}(${COUNT}\\s*(?:weeks?|wks?|hafte|hafta|hafton|हफ्ते|हफ़्ते|हफ्तों|सप्ताह|आठवडे|आठवड्यांची|ವಾರ|ವಾರಗಳ)${END})` +
      `(?!\\s+(?:baad|bad|later|after|pehle|pahle|ago|before|se|mein|me|बाद|पहले|से|में|नंतर|पूर्वी|ನಂತರ))`,
    "gi"
  );
  const out: Array<{ weeks: number; start: number; end: number }> = [];
  for (const m of Array.from(norm.matchAll(re))) {
    const weeks = parseHindiNumber(m[2]) ?? 0;
    const end = m.index! + m[0].length;
    const start = end - m[1].length;
    // Short spans are only a pregnancy when that is said ("6 weeks pregnant").
    const around = norm.slice(Math.max(0, start - 25), end + 25);
    const named = /pregnan|garbh|गर्भ|गरोदर|ಗರ್ಭ|anc/i.test(around);
    if (/(?:next|agle|for|last|pichhle|after|in)\s*$/i.test(norm.slice(0, start))) continue;
    if (weeks <= 42 && weeks >= (named ? 4 : 13)) out.push({ weeks, start, end });
  }
  return out;
}

/** Running month of pregnancy, counted in calendar months: 32 weeks is the 8th month. */
export const monthFromWeeks = (weeks: number): number => Math.min(9, Math.floor(weeks / 4.345) + 1);

const MONTHS: string[] = [
  "january|jan|janvari|जनवरी|जानेवारी",
  "february|feb|farvari|फरवरी|फ़रवरी|फेब्रुवारी",
  "march|mar|मार्च",
  "april|apr|aprail|अप्रैल|एप्रिल",
  "may|mai|मई|मे",
  "june|jun|जून",
  "july|jul|julai|जुलाई|जुलै",
  "august|aug|agast|अगस्त|ऑगस्ट",
  "september|sept|sep|sitambar|सितंबर|सितम्बर|सप्टेंबर",
  "october|oct|aktubar|अक्टूबर|अक्तूबर|ऑक्टोबर",
  "november|nov|navambar|नवंबर|नवम्बर|नोव्हेंबर",
  "december|dec|disambar|दिसंबर|दिसम्बर|डिसेंबर",
];
const LMP_WORDS =
  "l\\s?m\\s?p|last\\s+(?:menstrual\\s+)?periods?|(?:aakhri|akhri|aakhiri|akhiri|pichhli|last)\\s+(?:mahwari|maahwari|mahvari|period|masik|mc)" +
  "|(?:आखिरी|आख़िरी|अंतिम|पिछली)\\s+(?:माहवारी|मासिक|पीरियड)|एलएमपी|शेवटची\\s+(?:पाळी|मासिक\\s+पाळी)";
const LMP_RE = new RegExp(
  `${START}((?:${LMP_WORDS})(?:\\s+(?:was|is|on|date|ki|ka|ko|thi|tareekh|tarikh|की|को|थी|तारीख|होती|:|-))*\\s*` +
    `${COUNT}(?:st|nd|rd|th)?\\s*(?:(${MONTHS.join("|")})${END}|[/.-]\\s*(\\d{1,2}))(?:\\s*[/.-]?\\s*(\\d{4})(?!\\d))?)`,
  "gi"
);

/** Where a last period date stands in the text. */
export const lmpSpans = (norm: string): Array<[number, number]> =>
  Array.from(norm.matchAll(LMP_RE)).map((m) => [m.index! + m[0].length - m[1].length, m.index! + m[0].length]);

export interface PregnancyDetails {
  /** Weeks said, or counted from the last period. */
  weeks?: number;
  lmp?: string;
  edd?: string;
  /** The date said cannot be the last period of a running pregnancy. */
  lmpUnlikely?: boolean;
  age?: number;
}

function lastPeriod(norm: string, refDate: string): string | null {
  const m = Array.from(norm.matchAll(LMP_RE)).pop();
  if (!m) return null;
  const day = parseHindiNumber(m[2]) ?? 0;
  const month = m[3] ? MONTHS.findIndex((names) => names.split("|").includes(m[3].toLowerCase())) + 1 : Number(m[4]);
  const date = (year: number) => {
    const d = new Date(year, month - 1, day);
    return d.getMonth() === month - 1 && d.getDate() === day
      ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
      : null;
  };
  const year = Number(refDate.slice(0, 4));
  if (m[5]) return date(Number(m[5]));
  const thisYear = date(year);
  return thisYear && thisYear <= refDate ? thisYear : date(year - 1);
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

export const eddFromLmp = (lmp: string): string => addDaysISO(addMonthsClamped(lmp, 9), 7);

export function readPregnancyDetails(text: string, refDate: string): PregnancyDetails {
  const norm = repairHeard(convertDevanagariDigits(text).toLowerCase());
  const out: PregnancyDetails = {};
  const said = weeksMentions(norm).pop();
  if (said) out.weeks = said.weeks;

  const lmp = lastPeriod(norm, refDate);
  if (lmp) {
    const days = daysBetween(lmp, refDate);
    if (days < 0 || days > 44 * 7) out.lmpUnlikely = true;
    else {
      out.lmp = lmp;
      out.edd = eddFromLmp(lmp);
      out.weeks ??= Math.floor(days / 7);
    }
  }

  const ages = [
    new RegExp(`${START}(?:umar|umr|age|aayu|उम्र|उमर|आयु|वय|ವಯಸ್ಸು)\\s+(?:hai\\s+|is\\s+|ki\\s+|है\\s+)?${N}${END}`, "gi"),
    new RegExp(`${START}${N}\\s*(?:saal|sal|years?|varsh|साल|वर्ष|वर्षांची|वर्षे|ವರ್ಷ)${END}(?!\\s+(?:pehle|pahle|ago|baad|later|से|se|पहले|बाद|ka\\s+bac|ki\\s+bac|का\\s+बच|की\\s+बच|ka\\s+bet|ki\\s+bet))`, "gi"),
  ];
  for (const re of ages) {
    const m = Array.from(norm.matchAll(re)).pop();
    if (!m) continue;
    const last = m[1].split(/[\s-]+/).pop()!;
    const age = parseHindiNumber(m[1]) ?? parseHindiNumber(last);
    if (age !== null && Number.isInteger(age) && age >= 10 && age <= 60) {
      out.age = age;
      break;
    }
  }

  return out;
}
