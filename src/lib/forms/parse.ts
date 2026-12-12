/**
 * parse.ts – One voice parser for every form in `schemas.ts`. Pure, offline, rule-based.
 *
 * It reads the whole transcript again each time, so a flickering interim result can never leave a
 * wrong value or a false correction behind. What is unclear is marked "check", never settled here:
 * a value outside the plausible range, two values without a correction word, or a vague date.
 */

import { UNKNOWN_PATTERN } from "../extract";
import { HINDI_NUMBER_WORDS, HINDI_ORDINALS } from "../hindiNumbers";
import { parseSpokenDate } from "../spokenDate";
import { detectIntent, saysNotRecorded } from "../spokenIntent";
import { VACCINES, type BoolField, type FormField, type FormSchema, type NumberField } from "./schemas";

export type FormValue = string | number | boolean;

export interface FieldReading {
  status: "heard" | "check" | "not_recorded";
  value: FormValue | null;
  reason?: "range" | "two_values" | "vague_date";
  /** The other value, when two were said. */
  other?: FormValue;
  /** The worker's own words. */
  phrase: string;
  /** Said first and then corrected. */
  correctedFrom?: FormValue;
}
export type FormReadings = Record<string, FieldReading>;

interface Token {
  w: string;
  start: number;
  end: number;
  /** Ends a statement. */
  stop: boolean;
}

/* ---------- words ---------- */

const canon = (s: string) => s.normalize("NFC").toLowerCase().replace(/[़‌‍]/g, "").replace(/ँ/g, "ं");
const set = (list: string) => new Set(list.split(/[\s|]+/).filter(Boolean).map(canon));

const asciiDigits = (s: string) =>
  s.replace(/[०-९೦-೯]/g, (ch) => String(ch.charCodeAt(0) - (ch <= "९" ? 0x0966 : 0x0ce6)));

const BREAK = set("lekin but magar however लेकिन मगर पण ಆದರೆ");
const CONJ = set("aur and or ya ani और या आणि किंवा ಮತ್ತು , &");
const NEG = set("nahi nahin nahee nai no not without bina never नहीं नही बिना नाही नाहीत नको ಇಲ್ಲ ಅಲ್ಲ");
const LEADING_NEG = set("no not without bina बिना");
const YES = set(
  "hai hain haan han ha yes ho hua hui raha rahi rahe has have is are present there diya di gaya gayi " +
    "है हैं हां हा हो हुआ हुई रहा रही रहे आहे आहेत होय दिया दी गया गई ಇದೆ ಹೌದು ಆಗಿದೆ"
);
const LEADING_YES = set("has have having got with");
const FIX = set("nahi nahin no sorry matlab actually नहीं नही सॉरी मतलब नाही ಅಲ್ಲ");
const PENDING = set(
  "baaki baki pending due left remaining missed chhoota chhuta chhoot chhut बाकी पेंडिंग छूटा छूट राहिली राहिले राहिला ಬಾಕಿ"
);
const GIVEN = set(
  "lag laga lagi lage lagaya lagwaya given done mil mila mili taken received लग लगा लगी लगे लगाया लगवाया मिल मिला मिली दिली दिला दिले झाली झाले ನೀಡಲಾಗಿದೆ"
);
const UNKNOWN = new RegExp(`(?:^|[\\s,।.])(?:${UNKNOWN_PATTERN})(?=[\\s,।.!?]|$)`, "i");

const UNITS = {
  kg: set("kilo kilos kilogram kilograms kg kgs किलो किलोग्राम केजी ಕೆಜಿ ಕಿಲೋ"),
  gram: set("gram grams gm gms g ग्राम ग्रॅम ಗ್ರಾಂ"),
  day: set("din dino day days दिन दिनों दिवस दिवसां दिवसांपासून दिवसाची दिवसांनी ದಿನ ದಿನದಿಂದ ದಿನಗಳಿಂದ"),
  month: set("mahine mahina maheene month months महीने महीना महिने महिन्यांचे महिन्यांचा महिन्यांची ತಿಂಗಳು"),
  year: set("saal sal year years varsh साल वर्ष वर्षे वर्षांचे ವರ್ಷ"),
  pad: set("pad pads पैड पॅड ಪ್ಯಾಡ್"),
  f: set("fahrenheit f फारेनहाइट"),
  c: set("celsius centigrade c सेल्सियस"),
  week: set("hafte hafta week weeks हफ्ते हफ्ता आठवडे"),
};
const anyUnit = (w: string) => Object.values(UNITS).some((u) => u.has(w));
const SINCE_AFTER = set("se से");
const SINCE_BEFORE = set("for since last pichhle pichle पिछले गेले");
const SINCE_JOINED = set("दिवसांपासून ದಿನದಿಂದ ದಿನಗಳಿಂದ");
const DATE_AFTER = set("baad later after pehle ago before बाद पहले नंतर दिवसांनी ನಂತರ");

/* ---------- numbers ---------- */

/** Marathi and Kannada words and spoken halves that the shared Hindi table does not have. */
const MORE_NUMBERS: Record<string, number> = {
  don: 2, "दोन": 2, "पाच": 5, "सहा": 6, "नऊ": 9, "दहा": 10, "अकरा": 11, "बारा": 12, "तेरा": 13, "चौदा": 14,
  "पंधरा": 15, "सोळा": 16, "वीस": 20, "एकवीस": 21, "अठ्ठावीस": 28, "तीस": 30, "चाळीस": 40, "पन्नास": 50,
  "नव्वद": 90, "अठ्ठ्याण्णव": 98, "नव्व्याण्णव": 99, "शंभर": 100, "एकशे": 100,
  "ಒಂದು": 1, "ಎರಡು": 2, "ಮೂರು": 3, "ನಾಲ್ಕು": 4, "ಐದು": 5, "ಆರು": 6, "ಏಳು": 7, "ಎಂಟು": 8, "ಒಂಬತ್ತು": 9, "ಹತ್ತು": 10, "ನೂರು": 100,
  zero: 0, shunya: 0, "शून्य": 0, aadha: 0.5, "आधा": 0.5, dedh: 1.5, "डेढ": 1.5, "दीड": 1.5, dhai: 2.5, "ढाई": 2.5, "अडीच": 2.5,
  thirty: 30, forty: 40, fifty: 50,
};
const NUMBER = new Map([...Object.entries(HINDI_NUMBER_WORDS), ...Object.entries(MORE_NUMBERS)].map(([k, v]) => [canon(k), v]));
const MORE_ORDINALS: Record<string, number> = {
  pehle: 1, pahle: 1, teesre: 3, tisre: 3, saatve: 7, satve: 7, saatven: 7, chaudahve: 14, chaudahven: 14, ikkisve: 21,
  "पहले": 1, "तीसरे": 3, "सातवें": 7, "चौदहवें": 14, "इक्कीसवें": 21, "पहिल्या": 1, "तिसऱ्या": 3, "सातव्या": 7, "चौदाव्या": 14,
};
const ORDINAL = new Map([...Object.entries(HINDI_ORDINALS), ...Object.entries(MORE_ORDINALS)].map(([k, v]) => [canon(k), v]));

const ENGLISH_TENS = set("twenty thirty forty fifty sixty seventy eighty ninety");
const ENGLISH_ONES = set("one two three four five six seven eight nine");
const HUNDRED = set("sau hundred सौ");
const THOUSAND = set("hazaar hazar hajar thousand हजार ಸಾವಿರ");
const POINT = set("point poynt dashamlav dashmlav पॉइंट पॉईंट पॉइन्ट प्वाइंट दशमलव दशांश ಪಾಯಿಂಟ್");
const PARTS: Array<[Set<string>, number]> = [
  [set("saadhe sadhe साढे साडे"), 0.5],
  [set("sawa सवा सव्वा"), 0.25],
  [set("paune पौने पावणे"), -0.25],
];

interface Num {
  value: number;
  from: number;
  /** First token after the number. */
  to: number;
}

/** "6.5", "ninety nine", "ek sau ek", "do hazaar aath sau", "saadhe chhe", "98 point 4". */
function readNumber(t: Token[], i: number): Num | null {
  if (!t[i]) return null;
  for (const [words, part] of PARTS) {
    if (!words.has(t[i].w)) continue;
    const base = readNumber(t, i + 1);
    return base && { value: base.value + part, from: i, to: base.to };
  }
  const word = (j: number): { v: number; to: number } | null => {
    const w = t[j]?.w;
    if (w === undefined) return null;
    if (/^\d+(\.\d+)?$/.test(w)) return { v: parseFloat(w), to: j + 1 };
    const v = NUMBER.get(w);
    if (v === undefined) return null;
    const ones = ENGLISH_TENS.has(w) && t[j + 1] && ENGLISH_ONES.has(t[j + 1].w) ? NUMBER.get(t[j + 1].w)! : 0;
    return { v: v + ones, to: ones ? j + 2 : j + 1 };
  };
  const first = word(i);
  if (!first) return null;
  let { v: value, to } = first;
  // "140 90" are two readings; only a spoken hundred or thousand is continued by words.
  const addBelow100 = (): boolean => {
    const j = t[to]?.w === "and" ? to + 1 : to;
    const next = word(j);
    if (!next || next.v >= 100 || !Number.isInteger(next.v) || /^\d/.test(t[j].w)) return false;
    value += next.v;
    to = next.to;
    return true;
  };
  if (t[to] && THOUSAND.has(t[to].w)) {
    value *= 1000;
    to += 1;
    const thousands = value;
    if (addBelow100() && t[to] && HUNDRED.has(t[to].w)) {
      value = thousands + (value - thousands) * 100;
      to += 1;
      addBelow100();
    }
  } else if (t[to] && HUNDRED.has(t[to].w) && value < 100) {
    value *= 100;
    to += 1;
    addBelow100();
  } else if (value === 100 && !/^\d/.test(t[i].w)) {
    addBelow100();
  }
  if (t[to] && POINT.has(t[to].w)) {
    let digits = "";
    let j = to + 1;
    for (let d = word(j); d && Number.isInteger(d.v) && digits.length < 2; d = word(j)) {
      digits += String(d.v);
      j = d.to;
    }
    if (digits) {
      value = parseFloat(`${value}.${digits}`);
      to = j;
    }
  }
  return { value, from: i, to };
}

/* ---------- tokens and field names ---------- */

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  const re = /\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|[,;:!?।./]|[^\s\d,;:!?।./"“”()–—-]+/g;
  for (const m of Array.from(asciiDigits(text).matchAll(re))) {
    const raw = m[0];
    const w = /^\d/.test(raw) ? raw.replace(/,/g, "") : canon(raw);
    tokens.push({
      w: /n[’']t$/.test(w) ? "not" : w,
      start: m.index!,
      end: m.index! + raw.length,
      stop: /^[;:!?।.]$/.test(raw) || BREAK.has(w),
    });
  }
  return tokens;
}

interface Anchor {
  field: string;
  from: number;
  to: number;
}

const phraseCache = new Map<string, string[][]>();
function matchLength(t: Token[], list: string, i: number): number {
  let phrases = phraseCache.get(list);
  if (!phrases) {
    phrases = list.split("|").filter(Boolean).map((p) => canon(p).split(" "));
    phraseCache.set(list, phrases);
  }
  return phrases.reduce((best, p) => (p.length > best && p.every((w, k) => t[i + k]?.w === w) ? p.length : best), 0);
}

function findAnchors(t: Token[], fields: FormField[], withVaccines: boolean): Anchor[] {
  const names = fields.map((f) => [f.id, f.keywords]);
  if (withVaccines) names.push(...VACCINES.map((v) => [`vaccine:${v.name}`, v.keywords]));
  const found: Anchor[] = [];
  for (let i = 0; i < t.length; i++) {
    let hit: Anchor | null = null;
    for (const [field, keywords] of names) {
      const n = matchLength(t, keywords, i);
      if (n > (hit ? hit.to - hit.from : 0)) hit = { field, from: i, to: i + n };
    }
    if (!hit) continue;
    found.push(hit);
    i = hit.to - 1;
  }
  return found;
}

/** "Pentavalent-3": the dose only if it was said. */
function vaccineName(t: Token[], a: Anchor): string {
  const dose = readNumber(t, a.to);
  return a.field.slice("vaccine:".length) + (dose && Number.isInteger(dose.value) && dose.value <= 3 ? `-${dose.value}` : "");
}

/* ---------- values ---------- */

interface Heard {
  /** null = said to be not recorded, or a date too vague to use. */
  value: FormValue | null;
  from: number;
  to: number;
  vague?: boolean;
}

/** The number with its unit, if it can belong to this field. `named`: the field's name was said. */
function measured(t: Token[], n: Num, f: NumberField, named: boolean): Heard | null {
  const unit = t[n.to]?.w ?? "";
  const hit = (value: number, to: number): Heard => ({ value: Math.round(value * 1000) / 1000, from: n.from, to });
  switch (f.measure) {
    case "weight":
      if (UNITS.gram.has(unit)) return hit(n.value / 1000, n.to + 1);
      if (UNITS.kg.has(unit)) {
        const g = readNumber(t, n.to + 1);
        const grams = g && g.value >= 10 && g.value < 1000 && UNITS.gram.has(t[g.to]?.w ?? "") ? g : null;
        return grams ? hit(n.value + grams.value / 1000, grams.to + 1) : hit(n.value, n.to + 1);
      }
      break;
    case "temperature": {
      if (!named) return null;
      const j = /^(degrees?|डिग्री)$/.test(unit) ? n.to + 1 : n.to;
      const u = t[j]?.w ?? "";
      if (UNITS.f.has(u)) return hit(n.value, j + 1);
      // A body thermometer never reads 30–45 °F, so such a number can only be Celsius.
      if (UNITS.c.has(u) || (n.value >= 30 && n.value <= 45 && !anyUnit(u))) {
        return hit(Math.round(((n.value * 9) / 5 + 32) * 10) / 10, UNITS.c.has(u) ? j + 1 : j);
      }
      if (j > n.to) return hit(n.value, j);
      break;
    }
    case "days_since": {
      if (!UNITS.day.has(unit)) return null;
      const since =
        SINCE_JOINED.has(unit) || SINCE_AFTER.has(t[n.to + 1]?.w ?? "") || SINCE_BEFORE.has(t[n.from - 1]?.w ?? "");
      return since ? hit(n.value, n.to + 1) : null;
    }
    case "months":
    case "years": {
      if (f.measure === "months" && named && UNITS.year.has(unit)) return hit(n.value * 12, n.to + 1);
      const own = f.measure === "months" ? UNITS.month : UNITS.year;
      const next = [t[n.to + 1]?.w ?? "", t[n.to + 2]?.w ?? ""];
      if (own.has(unit) && !next.some((w) => DATE_AFTER.has(w) || SINCE_AFTER.has(w))) return hit(n.value, n.to + 1);
      break;
    }
    case "pads":
      if (UNITS.pad.has(unit)) return hit(n.value, n.to + 1);
      break;
    case "visit_day":
      return null; // see visitDays
  }
  return named && !anyUnit(unit) ? hit(n.value, n.to) : null;
}

/** "day 7", "saatve din ki visit", "7 din ka baccha"; never "7 din baad" or "3 din se". */
function visitDays(t: Token[], f: NumberField): Heard[] {
  const out: Heard[] = [];
  t.forEach((tok, i) => {
    if (!UNITS.day.has(tok.w) || SINCE_JOINED.has(tok.w) || DATE_AFTER.has(tok.w)) return;
    const after = [t[i + 1]?.w ?? "", t[i + 2]?.w ?? ""];
    if (SINCE_AFTER.has(after[0]) || after.some((w) => DATE_AFTER.has(w)) || SINCE_BEFORE.has(t[i - 2]?.w ?? "")) return;
    const next = readNumber(t, i + 1);
    const value = ORDINAL.get(t[i - 1]?.w ?? "") ?? (i > 0 ? readNumber(t, i - 1)?.value : undefined) ?? next?.value;
    if (value === undefined || !f.oneOf?.includes(value)) return;
    const usedNext = value === next?.value;
    out.push({ value, from: usedNext ? i : i - 1, to: usedNext ? next.to : i + 1 });
  });
  return out;
}

const BP_JOIN = set("by over upon bata bate on बटा बाय बाई / ಬೈ");
function pressures(t: Token[]): Heard[] {
  const out: Heard[] = [];
  for (let i = 0; i < t.length; i++) {
    const a = readNumber(t, i);
    if (!a || a.value < 60 || a.value > 260 || !BP_JOIN.has(t[a.to]?.w ?? "")) continue;
    const b = readNumber(t, a.to + 1);
    if (!b || b.value < 30 || b.value >= a.value) continue;
    out.push({ value: `${a.value}/${b.value}`, from: i, to: b.to });
    i = b.to - 1;
  }
  return out;
}

/** Words that end a statement in Hindi, Marathi and Kannada. */
const FINAL_VERB = set("hai hain है हैं आहे आहेत ಇದೆ ಆಗಿದೆ");
const MAX_STATEMENT = 7;
/**
 * The words said about one name. Stops where the statement ends, so a word the recogniser got wrong
 * cannot hand this name the verdict of the next one: "बुखार है [misheard] नहीं है" is still a fever.
 */
function statement(t: Token[], a: Anchor, limit: number): number {
  let end = a.to;
  while (end < limit && end - a.to < MAX_STATEMENT && !t[end].stop && t[end].w !== ",") {
    if (FINAL_VERB.has(t[end].w)) return end + 1 < limit && NEG.has(t[end + 1].w) && !FINAL_VERB.has(t[end + 2]?.w ?? "") ? end + 2 : end + 1;
    end++;
  }
  return end;
}

/** For vaccines the first cue after the name decides, and a second number belongs to something else. */
function vaccineStatement(t: Token[], a: Anchor, end: number): number {
  for (let i = a.to; i < end; i++) {
    if (i > a.to && readNumber(t, i)) return i;
    if (PENDING.has(t[i].w) || NEG.has(t[i].w)) return i + 1;
    if (GIVEN.has(t[i].w) || YES.has(t[i].w)) {
      const next = t.slice(i + 1, Math.min(end, i + 3)).findIndex((x) => NEG.has(x.w));
      return next >= 0 ? i + next + 2 : i + 1;
    }
  }
  return end;
}

/** Words that count as yes and no for one name. */
interface Cues {
  yes: Set<string>;
  no: Set<string>;
}
const cuesOf = (f: BoolField): Cues => ({ yes: set(f.yesWords ?? ""), no: set(f.noWords ?? "") });
const VACCINE_CUES: Cues = { yes: GIVEN, no: PENDING };
type Polarity = "yes" | "no" | "unknown" | null;

function readCue(words: string[], c: Cues): Polarity {
  if (UNKNOWN.test(words.join(" "))) return "unknown";
  const negated = words.some((w) => NEG.has(w));
  if (words.some((w) => c.no.has(w))) return negated ? "yes" : "no";
  if (negated) return "no";
  return words.some((w) => c.yes.has(w) || YES.has(w)) ? "yes" : null;
}

/** Yes or no for each named sign, also when several share one verb: "bukhar aur khansi nahi hai". */
function polarities(t: Token[], anchors: Anchor[], cuesFor: (a: Anchor) => Cues | null) {
  const result = new Map<Anchor, { p: Polarity; to: number }>();
  const ledByNo = new Set<Anchor>();
  anchors.forEach((a, k) => {
    const cues = cuesFor(a);
    if (!cues) return;
    const next = anchors[k + 1];
    let end = statement(t, a, next?.from ?? t.length);
    if (cues === VACCINE_CUES) end = vaccineStatement(t, a, end);
    let words = t.slice(a.to, end).map((x) => x.w);
    // "fever is there no cough": the last "no" belongs to the cough.
    if (next && end === next.from && words.length > 1 && LEADING_NEG.has(words[words.length - 1])) words = words.slice(0, -1);
    let p = readCue(words, cues);
    if (p === null) {
      // "no fever", "has fever", "weak cry"
      const before = t.slice(Math.max(anchors[k - 1]?.to ?? 0, a.from - 3), a.from);
      const near = before.slice(before.map((x) => x.stop || x.w === ",").lastIndexOf(true) + 1).map((x) => x.w);
      const closest = near[near.length - 1] ?? "";
      if (LEADING_NEG.has(closest)) {
        p = "no";
        ledByNo.add(a);
      } else if (LEADING_YES.has(closest)) p = "yes";
      else if (near.some((w) => cues.yes.has(w) || cues.no.has(w))) p = readCue(near, cues);
    }
    result.set(a, { p, to: end });
  });
  const joined = (a: Anchor, b: Anchor) => t.slice(a.to, b.from).every((x) => CONJ.has(x.w) || NUMBER.has(x.w) || /^\d$/.test(x.w));
  for (let k = anchors.length - 2; k >= 0; k--) {
    const [a, b] = [result.get(anchors[k]), result.get(anchors[k + 1])];
    if (a && b && a.p === null && !ledByNo.has(anchors[k + 1]) && joined(anchors[k], anchors[k + 1])) a.p = b.p;
  }
  for (let k = 1; k < anchors.length; k++) {
    const [a, b] = [result.get(anchors[k - 1]), result.get(anchors[k])];
    if (a && b && b.p === null && ledByNo.has(anchors[k - 1]) && joined(anchors[k - 1], anchors[k])) {
      b.p = a.p;
      ledByNo.add(anchors[k]);
    }
  }
  return result;
}

/* ---------- the parser ---------- */

export function outOfRange(f: NumberField, value: number): boolean {
  return value < f.min || value > f.max || (f.oneOf !== undefined && !f.oneOf.includes(value));
}

export function parseForm(schema: Pick<FormSchema, "fields">, text: string, now: Date = new Date()): FormReadings {
  const t = tokenize(text);
  const out: FormReadings = {};
  if (t.length === 0) return out;
  const { fields } = schema;
  const withVaccines = fields.some((f) => f.type === "vaccines_given");
  const anchors = findAnchors(t, fields, withVaccines);
  const phrase = (from: number, to: number) => text.slice(t[from].start, t[Math.max(from, to - 1)].end);
  const heard = new Map<string, Heard[]>();
  const claimed = new Set<number>();
  const add = (id: string, h: Heard, claim = true) => {
    heard.set(id, [...(heard.get(id) ?? []), h]);
    if (claim) for (let i = h.from; i < h.to; i++) claimed.add(i);
  };

  // Dates first: "agli visit 7 din baad" must not become a visit day or an age.
  for (const f of fields) {
    if (f.type !== "date") continue;
    for (const a of anchors) {
      if (a.field !== f.id || claimed.has(a.from)) continue;
      const limit = anchors.find((x) => x.from >= a.to && x.field !== f.id)?.from ?? t.length;
      let end = a.to;
      while (end < limit && !t[end].stop) end++;
      const d = parseSpokenDate(text.slice(t[a.from].start, t[end - 1].end), now);
      if (d.kind === "none") continue;
      add(f.id, { value: d.kind === "date" ? d.iso : null, from: a.from, to: end, vague: d.kind !== "date" });
    }
  }
  for (const f of fields) {
    const found = f.type === "bp" ? pressures(t) : f.type === "number" && f.measure === "visit_day" ? visitDays(t, f) : [];
    for (const h of found) if (!claimed.has(h.from)) add(f.id, h);
  }

  const numberFields = fields.filter((f): f is NumberField => f.type === "number");
  // Numbers that name themselves by their unit: "6.5 kilo", "3 din se".
  for (let i = 0; i < t.length; i++) {
    const n = claimed.has(i) ? null : readNumber(t, i);
    if (!n) continue;
    i = n.to - 1;
    for (const f of numberFields) {
      const h = measured(t, n, f, false);
      if (!h) continue;
      add(f.id, h);
      i = h.to - 1;
      break;
    }
  }
  // Numbers beside the field's name, also when corrected at once: "taapmaan 99 nahi 98".
  anchors.forEach((a, k) => {
    const f = numberFields.find((x) => x.id === a.field);
    if (!f) return;
    const end = anchors[k + 1]?.from ?? t.length;
    if ((heard.get(f.id) ?? []).some((h) => h.from >= a.to && h.from < end)) return;
    let last: Heard | null = null;
    for (let i = a.to; i < end; i++) {
      const n: Num | null = claimed.has(i) ? null : readNumber(t, i);
      if (!n) continue;
      i = n.to - 1;
      if (last && !t.slice((last as Heard).to, n.from).some((x) => FIX.has(x.w))) continue;
      const h = measured(t, n, f, true);
      if (!h) continue;
      add(f.id, h);
      last = h;
    }
    if (last) return;
    // "99 temperature"
    for (let back = a.from - 1; back >= Math.max(0, a.from - 3); back--) {
      const n = claimed.has(back) ? null : readNumber(t, back);
      if (!n || n.to > a.from || t.slice(n.to, a.from).some((x) => !YES.has(x.w))) continue;
      const h = measured(t, n, f, true);
      if (!h) continue;
      add(f.id, h);
      return;
    }
    const said = t.slice(a.to, end).map((x) => x.w);
    if (said.some((w) => NEG.has(w)) || UNKNOWN.test(said.join(" "))) {
      add(f.id, { value: null, from: a.from, to: Math.max(a.to, end) }, false);
    }
  });

  const bools = new Map(fields.filter((f): f is BoolField => f.type === "bool").map((f) => [f.id, cuesOf(f)]));
  polarities(t, anchors, (a) => bools.get(a.field) ?? null).forEach(({ p, to }, a) => {
    if (p !== null) add(a.field, { value: p === "unknown" ? null : p === "yes", from: a.from, to }, false);
  });

  if (withVaccines) {
    const lists: Record<string, Array<{ name: string; from: number; to: number }>> = { vaccines_given: [], vaccines_pending: [] };
    polarities(t, anchors, (a) => (a.field.startsWith("vaccine:") ? VACCINE_CUES : null)).forEach(({ p, to }, a) => {
      if (p !== "yes" && p !== "no") return;
      const name = vaccineName(t, a);
      // The last word on a vaccine counts.
      for (const id of Object.keys(lists)) lists[id] = lists[id].filter((v) => v.name !== name);
      lists[p === "yes" ? "vaccines_given" : "vaccines_pending"].push({ name, from: a.from, to });
    });
    for (const [id, list] of Object.entries(lists)) {
      if (list.length === 0) continue;
      out[id] = { status: "heard", value: list.map((v) => v.name).join(", "), phrase: list.map((v) => phrase(v.from, v.to)).join(" … ") };
    }
  }

  // The last value counts; how it replaced the one before decides whether the worker is asked.
  for (const f of fields) {
    const list = (heard.get(f.id) ?? []).sort((a, b) => a.from - b.from);
    const last = list[list.length - 1];
    if (!last) continue;
    const before = list.filter((h) => h.value !== null && h.value !== last.value).pop();
    const r: FieldReading = { status: last.value === null ? "not_recorded" : "heard", value: last.value, phrase: phrase(last.from, last.to) };
    if (last.vague) Object.assign(r, { status: "check", reason: "vague_date" });
    else if (before && last.value !== null) {
      if (t.slice(before.to, last.from).some((x) => FIX.has(x.w))) r.correctedFrom = before.value!;
      else Object.assign(r, { status: "check", reason: "two_values", other: before.value });
    }
    if (f.type === "number" && typeof r.value === "number" && outOfRange(f, r.value)) Object.assign(r, { status: "check", reason: "range" });
    out[f.id] = r;
  }
  return out;
}

/** The answer to one question, where a bare "99" or "nahi" is enough. null = not understood. */
export function parseAnswer(field: FormField, text: string, now: Date = new Date()): FieldReading | null {
  const phrase = text.trim();
  if (!phrase) return null;
  const reading = (value: FormValue): FieldReading => ({ status: "heard", value, phrase });
  const notRecorded: FieldReading = { status: "not_recorded", value: null, phrase };
  const t = tokenize(phrase);
  const intent = detectIntent(phrase);

  if (field.type === "bool") {
    // "Rona kamzor?" – "theek hai" means the cry is fine, so the field's own words come first.
    const cues = cuesOf(field);
    const own = t.some((x) => cues.yes.has(x.w) || cues.no.has(x.w)) ? readCue(t.map((x) => x.w), cues) : null;
    if (own === "yes" || own === "no") return reading(own === "yes");
    if (intent === "yes" || intent === "no") return reading(intent === "yes");
    const full = parseForm({ fields: [field] }, phrase, now)[field.id];
    if (full) return full;
    if (saysNotRecorded(phrase)) return notRecorded;
    const p = readCue(t.map((x) => x.w), cues);
    return p === "yes" || p === "no" ? reading(p === "yes") : null;
  }
  if (field.type === "vaccines_given" || field.type === "vaccines_pending") {
    const named = findAnchors(t, [], true);
    if (named.length > 0) return reading(named.map((a) => vaccineName(t, a)).join(", "));
    return intent === "no" || saysNotRecorded(phrase) ? notRecorded : null;
  }
  const full = parseForm({ fields: [field] }, phrase, now)[field.id];
  if (full && (full.value !== null || full.status === "check")) return full;

  if (field.type === "date") {
    const d = parseSpokenDate(phrase, now);
    if (d.kind === "date") return reading(d.iso);
    if (d.kind !== "none") return { status: "check", value: null, reason: "vague_date", phrase };
  }
  if (field.type === "number") {
    const weighed = field.measure === "weight" || field.measure === "temperature";
    let last: Heard | null = null;
    for (let i = 0; i < t.length; i++) {
      const n = readNumber(t, i);
      if (!n) continue;
      i = n.to - 1;
      if (last && !t.slice((last as Heard).to, n.from).some((x) => FIX.has(x.w))) continue;
      last = (weighed || field.measure === "plain" ? measured(t, n, field, true) : { value: n.value, from: n.from, to: n.to }) ?? last;
    }
    const value = (last?.value as number | undefined) ?? t.map((x) => ORDINAL.get(x.w)).find((v) => v !== undefined);
    if (value !== undefined) return outOfRange(field, value) ? { ...reading(value), status: "check", reason: "range" } : reading(value);
  }
  return intent === "no" || saysNotRecorded(phrase) ? notRecorded : null;
}
