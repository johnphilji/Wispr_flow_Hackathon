/**
 * extract.ts – Rule-based, browser-only structured field extraction
 * from Hindi / Hinglish / English / Marathi visit narrations.
 *
 * Preserves character offsets into the normalised original transcript so
 * every extracted field carries an exact `source_phrase`.
 * Never invents missing values.
 */

import type { AppLang } from "./lang";
import type { FieldKey, FieldMeta, VisitDraft, VisitValues } from "./types";
import type { Mention } from "./live/types";
import { todayISO, addDaysISO } from "./dates";
import { groundTemporal } from "./live/grounder";
import { implausible } from "./plausible";
import { lmpSpans, monthFromWeeks, weeksMentions } from "./clinical/pregnancy";
import {
  COMPOUND_NUMBER,
  repairHeard,
  convertDevanagariDigits,
  DECIMAL_WORDS,
  HINDI_NUMBER_WORDS,
  HINDI_ORDINALS,
  parseHindiNumber,
  parseHindiOrdinal,
} from "./hindiNumbers";

export const FIELD_ORDER: FieldKey[] = [
  "woman_name",
  "pregnancy_month",
  "weight_kg",
  "iron_given",
  "hemoglobin",
  "next_visit",
  "blood_pressure",
  "visit_date",
];

/**
 * Build a 1-to-1 normalised string (lowercased + Devanagari digits -> ASCII)
 * with the exact same character length as `orig`, so regex match indices
 * map directly back to `orig.slice(start, end)`.
 */
function buildSearchString(orig: string): string {
  const withDigits = convertDevanagariDigits(orig);
  let out = "";
  for (let i = 0; i < withDigits.length; i++) {
    const ch = withDigits[i];
    const low = ch.toLowerCase();
    out += low.length === 1 ? low : ch;
  }
  return repairHeard(out);
}

function isRoman(word: string): boolean {
  return /^[a-z]+$/i.test(word);
}

function capitaliseRomanName(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .map((w) => (isRoman(w) ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(" ");
}

const NAME_STOPWORDS = new Set([
  "aaj", "kal", "parso", "unke", "unka", "unki", "is", "us", "yahan", "wahan",
  "mein", "main", "hum", "ham", "mere", "meri", "apne", "apni", "kisi",
  "nahi", "nahin", "नहीं",
  "आज", "कल", "परसों", "उनके", "उनका", "उनकी", "इस", "उस", "मैं", "हम", "मेरे", "अपने",
]);

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const NUMBER_WORDS_PATTERN = Object.keys(HINDI_NUMBER_WORDS)
  .sort((a, b) => b.length - a.length)
  .map(escapeRegex)
  .join("|");

const ORDINAL_WORDS_PATTERN = Object.keys(HINDI_ORDINALS)
  .sort((a, b) => b.length - a.length)
  .map(escapeRegex)
  .join("|");

const FRAC_PREFIX = "(?:sawa|सवा|saadhe|sadhe|साढ़े|साढे|paune|पौने)";
const FRAC_STANDALONE = "(?:dhai|ढाई|dedh|डेढ़|डेढ)";
const PLAIN_NUMBER = `(?:\\d+(?:\\.\\d+)?|${COMPOUND_NUMBER}|${NUMBER_WORDS_PATTERN})`;
/** Any spoken or written number, including fractions and "10 point 5". No capture groups. */
const NUM_EXPR = `(?:${PLAIN_NUMBER}\\s+(?:${DECIMAL_WORDS})\\s+${PLAIN_NUMBER}|${FRAC_PREFIX}\\s+${PLAIN_NUMBER}|${FRAC_STANDALONE}|${PLAIN_NUMBER})`;

/** Not followed by another Roman/Devanagari letter (a Devanagari-safe word end). */
const WORD_END = "(?![a-z\\u0900-\\u0963])";

const MONTH_EXPR =
  `(${ORDINAL_WORDS_PATTERN}|${NUMBER_WORDS_PATTERN}|\\d+(?:st|nd|rd|th)?)` +
  `\\s+(?:mahina|mahine|months?|महीना|महीने|महिना|महिने)${WORD_END}` +
  // "do mahine baad" is a date, not a month of pregnancy
  `(?!\\s+(?:baad|bad|pehle|pahle|ago|later|बाद|पहले|नंतर|पूर्वी))`;

const WEIGHT_WORDS = "wajan|vajan|vazan|weight|wt|वजन|वज़न";
const HB_WORDS = "hb|hemoglobin|haemoglobin|हीमोग्लोबिन|हिमोग्लोबिन|हीमोग्लोबीन|हेमोग्लोबिन|एचबी";
const IRON_WORDS = "iron|आयरन|folic|ifa|goli|गोली|tablets?|लोहाच्या|गोळ्या|गोळी";
/** Small words that may sit between a field name and its number ("wajan aaj 54"). */
const FIELD_FILLER = "(?:\\s*(?:hai|है|is|was|to|aahe|आहे|का|ab|abhi|aaj|अब|आज|:|-)(?=[\\s:\\d-]))*";

/**
 * What the offline recogniser writes for "weight" and "hemoglobin" (heard by playing real sound to
 * it). Read only directly before a number, and never "wait 30 minutes".
 */
const WEIGHT_HEARD = `wait(?=${FIELD_FILLER}\\s*${NUM_EXPR}${WORD_END}(?!\\s*(?:minutes?|mins?|hours?|days?|weeks?|seconds?)))`;
const HB_HEARD = "he\\s+(?:may|more|mow|mo)\\s+(?:globe|glob|globin)(?:\\s+(?:and|in|an)(?=\\s))?";

const WEIGHT_PATTERNS = [
  `(${NUM_EXPR})\\s*(?:kilos?|kilograms?|k\\s?g|किलो|किलोग्राम|किग्रा)(?=\\s|,|।|\\.|$)`,
  `(?:${WEIGHT_WORDS}|${WEIGHT_HEARD})${FIELD_FILLER}\\s*(${NUM_EXPR})${WORD_END}`,
];
const HB_NUMBER_PATTERN = `(?:${HB_WORDS}|${HB_HEARD})${FIELD_FILLER}\\s*(${NUM_EXPR})${WORD_END}`;

const IRON_PATTERN =
  `(?:${IRON_WORDS})(?:[^।.\\n]{0,45}?\\s)(?:diye|diya|di|दिए|दिया|दी|given|दिल्या|दिली|दिले|le\\s+rahi|kha\\s+rahi|leti|khati|ले\\s+रही|खा\\s+रही|लेती|खाती|घेते|घेत)${WORD_END}` +
  `(?:\\s+(?:nahin|nahi|नहीं|नाहीत|नाही)${WORD_END})?(?:\\s+(?:hain|hai|हैं|है|आहेत|आहे))?` +
  // English puts the verb first: "taking iron tablets", "is not taking her iron"
  `|(?:(?:not|stopped)\\s+)?(?:taking|takes)\\s+(?:(?:her|the)\\s+)?(?:iron|ifa|folic)(?:\\s+(?:and\\s+folic\\s+acid|tablets?))*`;
const IRON_NEGATION = /(?:^|\s)(?:nahi|nahin|na|not|stopped|नहीं|न|नाही|नाहीत)(?:\s|$)/i;

const BP_WORDS = "b\\s?\\.?p|blood\\s+pressure|बीपी|बी\\s+पी|ब्लड\\s+प्रेशर|रक्तदाब";
/** Also "one forty eight", as people read a BP machine. */
const BP_NUMBER = `(?:\\d{2,3}|one\\s+(?:${NUMBER_WORDS_PATTERN})(?:[\\s-]+(?:one|two|three|four|five|six|seven|eight|nine))?${WORD_END}|(?:${COMPOUND_NUMBER})|(?:${NUMBER_WORDS_PATTERN})${WORD_END})`;
const BP_SEPARATOR = "\\/|by|bata|batta|upon|over|slash|par|pe|बाय|बटा|बट्टा|बाई|पर|ओवर|अपॉन|बता|पता";
const BP_PAIR = `(?:^|[^\\d/a-z\\u0900-\\u0963])((${BP_NUMBER})\\s*(${BP_SEPARATOR})\\s*(${BP_NUMBER}))(?![\\d/])`;
/** "BP 148 96", and "BP 400" on its own, which has to be asked about. */
const BP_NAMED = `(?:^|[\\s,।.])(?:${BP_WORDS})${FIELD_FILLER}(?:\\s+(?:to|ko|को))?\\s*((${BP_NUMBER})(?:(?:\\s+(?:and|aur|और))?\\s+(${BP_NUMBER}))?)(?![\\d/])`;

function bpNumber(raw: string): number | null {
  const text = raw.trim();
  const spoken = /^one\s+(.+)$/.exec(text);
  const rest = spoken && !/^(?:hundred|sau)/.test(spoken[1]) ? parseHindiNumber(spoken[1]) : null;
  return rest !== null && rest >= 10 && rest < 100 ? 100 + rest : parseHindiNumber(text);
}

/** "Sunita Devi, 32 weeks": a first name with Devi / Kumari / Bai … needs no "ke ghar" after it. */
const TITLED_NAME = /(?:^|[\s,।.])([a-z]{3,}\s+(?:devi|kumari|bai|begum|khatoon|khatun|bibi)|[\u0900-\u0963]{2,}\s+(?:देवी|कुमारी|बाई|बेगम|खातून|बीबी))(?![a-z\u0900-\u0963])/;
function titledName(norm: string): { start: number; end: number } | null {
  const m = TITLED_NAME.exec(norm);
  if (!m || NAME_STOPWORDS.has(m[1].split(/\s+/)[0]) || /^(?:i\s+am|asha)/.test(m[1])) return null;
  const end = m.index + m[0].length;
  const start = end - m[1].length;
  // The worker saying who she is
  return /(?:^|\s)(?:main|mai|i\s+am|asha|मैं|आशा|मी)\s+$/.test(norm.slice(0, start)) ? null : { start, end };
}
/** Plain English: "I visited Meera Joshi", "her name is Meera", "went to Meera's house". */
const ENGLISH_NAME = /(?:^|[\s,.])(?:(?:visited|met|name\s+is)\s+([a-z]{3,})(?:\s+([a-z]{3,}))?|([a-z]{3,})['’]s\s+(?:house|home))(?![a-z'’])/g;
const NOT_A_NAME = /^(?:the|her|his|him|she|them|their|this|that|these|those|one|two|three|four|five|six|seven|eight|nine|ten|some|many|all|every|each|any|another|new|our|your|and|with|for|not|today|yesterday|tomorrow|again|house|houses|home|homes|household|households|family|families|village|patient|patients|woman|women|lady|mother|mothers|baby|child|children|pregnant|people|anganwadi|hospital|clinic|doctor|nurse|anm|asha|neighbou?r|sister|beneficiary|at|who|missing|still)$/;
function englishName(norm: string, orig: string): { start: number; end: number } | null {
  for (const m of Array.from(norm.matchAll(ENGLISH_NAME))) {
    const first = m[1] ?? m[3];
    if (NOT_A_NAME.test(first) || NAME_STOPWORDS.has(first)) continue;
    const start = m.index! + m[0].indexOf(first, m[1] ? m[0].search(/(?:visited|met|is)\s/) + 2 : 0);
    const end = start + first.length;
    // A second word only when it was written as a name too: "Meera Joshi", not "Meera today".
    const surname = m[2] && !NOT_A_NAME.test(m[2]) ? /^\s+[A-Z][a-z]{2,}/.exec(orig.slice(end)) : null;
    return { start, end: end + (surname ? surname[0].length : 0) };
  }
  return null;
}
const titleCase = (name: string) => name.split(/\s+/).map(capitaliseRomanName).join(" ");

/** Every blood pressure said, written "148/96"; a single number stays "400" and is asked about. */
function findBloodPressure(norm: string): Array<{ value: string; start: number; end: number }> {
  const out: Array<{ value: string; start: number; end: number }> = [];
  for (const m of Array.from(norm.matchAll(new RegExp(BP_PAIR, "gi")))) {
    const [upper, lower] = [bpNumber(m[2]), bpNumber(m[4])];
    if (upper === null || lower === null || lower < 10) continue;
    const value = `${upper}/${lower}`;
    // "par" joins other things too ("120 par 80 log"), so it needs the words "BP" before it.
    if (/^(?:par|pe|पर)$/.test(m[3]) && !new RegExp(`(?:${BP_WORDS})[^।.]{0,25}$`).test(norm.slice(0, m.index! + 1))) continue;
    if (!/^(?:\/|by|bata|बाय|बटा)$/.test(m[3]) && implausible("blood_pressure", value)) continue;
    const end = m.index! + m[0].length;
    out.push({ value, start: end - m[1].length, end });
  }
  for (const m of Array.from(norm.matchAll(new RegExp(BP_NAMED, "gi")))) {
    const end = m.index! + m[0].length;
    const start = end - m[1].length;
    if (out.some((o) => start < o.end && o.start < end)) continue;
    const [upper, lower] = [bpNumber(m[2]), m[3] ? bpNumber(m[3]) : null];
    if (upper === null) continue;
    const pair = `${upper}/${lower}`;
    if (lower !== null && !implausible("blood_pressure", pair)) out.push({ value: pair, start, end });
    else if (upper >= 50) out.push({ value: String(upper), start, end: start + m[2].length });
  }
  return out.sort((a, b) => a.start - b.start);
}

/** Words that name the next visit, so a nearby date can be read as the future. */
export const NEXT_VISIT_WORDS =
  /(?:next|agl[ie]|agali)\s+(?:visit|baar|bar)|अगली\s+(?:विजिट|विज़िट|बार|मुलाकात|भेंट)|पुढ(?:ची|ील)\s+(?:भेट|व्हिजिट)/i;

/** "I don't know / not measured" in Hinglish, Hindi, English and Marathi. */
export const UNKNOWN_PATTERN =
  "(?:nahi|nahin)\\s+(?:pata|maloom|yaad|naapa|napa|liya|check)|(?:pata|maloom|yaad|check)\\s+(?:nahi|nahin)" +
  "|not\\s+(?:recorded|known|measured|checked|taken|available)|(?:don'?t|do\\s+not)\\s+know|unknown" +
  "|नहीं\\s+(?:पता|मालूम|याद|नापा|लिया)|(?:पता|मालूम|याद|चेक)\\s+नहीं" +
  "|(?:माहीत|माहिती|नोंद)\\s+नाही|(?:मोजले|घेतले|तपासले)\\s+नाही";

const UNKNOWN_FIELDS: Array<{ field: FieldKey; words: string }> = [
  { field: "weight_kg", words: WEIGHT_WORDS },
  { field: "hemoglobin", words: HB_WORDS },
  { field: "blood_pressure", words: BP_WORDS },
  { field: "pregnancy_month", words: "mahina|month|महीना|महिना" },
  { field: "iron_given", words: IRON_WORDS },
  {
    field: "next_visit",
    words: "agl[ie]\\s+visit|next\\s+visit|अगली\\s+(?:विजिट|विज़िट)|पुढ(?:ची|ील)\\s+भेट",
  },
];

/** Explicit "<field> … not known" statements. Never inferred: the worker has to say it. */
function findUnknowns(norm: string): Array<{ field: FieldKey; start: number; end: number }> {
  const out: Array<{ field: FieldKey; start: number; end: number }> = [];
  for (const { field, words } of UNKNOWN_FIELDS) {
    const re = new RegExp(
      `(?:^|[\\s,।.])((?:${words})${WORD_END}[^।.,\\n\\d]{0,24}?(?:${UNKNOWN_PATTERN})${WORD_END})`,
      "gi"
    );
    let m: RegExpExecArray | null;
    while ((m = re.exec(norm)) !== null) {
      const end = m.index + m[0].length;
      out.push({ field, start: end - m[1].length, end });
    }
  }
  return out;
}

export function extractDraft(
  transcript: string,
  lang: AppLang,
  now: Date = new Date()
): { values: VisitValues; meta: Record<FieldKey, FieldMeta> } {
  const orig = transcript.normalize("NFC");
  const norm = buildSearchString(orig);

  const values: VisitValues = {};
  const meta: Record<FieldKey, FieldMeta> = {
    woman_name: { status: "missing" },
    pregnancy_month: { status: "missing" },
    weight_kg: { status: "missing" },
    iron_given: { status: "missing" },
    hemoglobin: { status: "missing" },
    next_visit: { status: "missing" },
    blood_pressure: { status: "missing" },
    visit_date: { status: "missing" },
  };

  // 1. visit_date – always defaults to today, marked "assumed"
  const today = todayISO(now);
  values.visit_date = today;
  meta.visit_date = {
    status: "assumed",
    note: "Defaulted to today",
  };

  // 2. woman_name
  // Patterns: "<Name> ke ghar", "<नाम> के घर", "naam <Name>", "नाम <नाम>"
  const namePatterns: Array<{ regex: RegExp; group: number }> = [
    {
      regex: /(?:^|[\s,।.])([^\s,।.]+(?:\s+[^\s,।.]+)?)\s+(?:ke|ki|ka)\s+ghar/gi,
      group: 1,
    },
    {
      regex: /(?:^|[\s,।.])([^\s,।.]+(?:\s+[^\s,।.]+)?)\s+(?:के|की|का)\s+घर/gi,
      group: 1,
    },
    { regex: /(?:^|[\s,।.])([^\s,।.]+?)(?:च्या|यांच्या)\s+घरी/gi, group: 1 },
    {
      regex: /(?:naam|नाम|नाव)\s+([^\s,।.]+)/gi,
      group: 1,
    },
  ];

  for (const { regex, group } of namePatterns) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(norm)) !== null) {
      const candidateRaw = m[group].trim();
      const words = candidateRaw.split(/\s+/).filter((w) => !NAME_STOPWORDS.has(w));
      if (words.length === 0) continue;

      // Take the last non-stopword (e.g. "aaj sunita" -> "sunita")
      const chosen = words.length > 1 && NAME_STOPWORDS.has(candidateRaw.split(/\s+/)[0])
        ? words.join(" ")
        : words[words.length - 1];

      if (!chosen || NAME_STOPWORDS.has(chosen)) continue;
      // Avoid matching generic words like "ghar" or "mahila"
      if (["ghar", "घर", "mahila", "महिला", "doctor"].includes(chosen)) continue;

      const rawFirstWord = candidateRaw.split(/\s+/)[0];
      let startIdx = m.index + (m[0].startsWith(" ") || /^[\s,।.]/.test(m[0][0]) ? 1 : 0);
      if (NAME_STOPWORDS.has(rawFirstWord)) {
        const idxInOrig = orig.toLowerCase().indexOf(chosen, startIdx);
        if (idxInOrig !== -1) startIdx = idxInOrig;
      }
      const sourcePhrase = orig.slice(startIdx, m.index + m[0].length).trim();

      values.woman_name = capitaliseRomanName(chosen);
      meta.woman_name = {
        status: "extracted",
        source_phrase: sourcePhrase,
      };
      break;
    }
    if (values.woman_name) break;
  }
  const titled = values.woman_name ? null : titledName(norm) ?? englishName(norm, orig);
  if (titled) {
    const phrase = orig.slice(titled.start, titled.end);
    values.woman_name = titleCase(phrase);
    meta.woman_name = { status: "extracted", source_phrase: phrase };
  }

  // 3. pregnancy_month (use last match to honour self-corrections like "saatva mahina nahi, aathva mahina")
  const monthRegex = new RegExp(MONTH_EXPR, "gi");
  let monthMatch: RegExpExecArray | null;
  let lastMonthMatch: RegExpExecArray | null = null;
  while ((monthMatch = monthRegex.exec(norm)) !== null) {
    lastMonthMatch = monthMatch;
  }
  if (lastMonthMatch) {
    const parsed = parseHindiOrdinal(lastMonthMatch[1]);
    if (parsed !== null) {
      values.pregnancy_month = parsed;
      meta.pregnancy_month = {
        status: parsed < 1 || parsed > 9 ? "needs_check" : "extracted",
        source_phrase: orig.slice(
          lastMonthMatch.index,
          lastMonthMatch.index + lastMonthMatch[0].length
        ),
        note: parsed < 1 || parsed > 9 ? "Typo check: month outside 1–9" : undefined,
      };
    }
  }

  const weeks = weeksMentions(norm).pop();
  if (values.pregnancy_month === undefined && weeks) {
    values.pregnancy_month = monthFromWeeks(weeks.weeks);
    meta.pregnancy_month = { status: "extracted", source_phrase: orig.slice(weeks.start, weeks.end) };
  }

  // 4. weight_kg (use last match to honour self-corrections)
  const weightPatterns = WEIGHT_PATTERNS.map((src) => ({
    regex: new RegExp(src, "gi"),
    group: 1,
  }));

  for (const { regex, group } of weightPatterns) {
    let wm: RegExpExecArray | null;
    let lastWm: RegExpExecArray | null = null;
    while ((wm = regex.exec(norm)) !== null) {
      lastWm = wm;
    }
    if (lastWm) {
      const val = parseHindiNumber(lastWm[group]);
      if (val !== null) {
        values.weight_kg = val;
        meta.weight_kg = {
          status: val < 25 || val > 150 ? "needs_check" : "extracted",
          source_phrase: orig.slice(lastWm.index, lastWm.index + lastWm[0].length),
          note: val < 25 || val > 150 ? "Typo check: weight outside 25–150 kg" : undefined,
        };
        break;
      }
    }
  }

  // 5. iron_given
  // Match iron/folic/goli/tablets with a giving verb in the same clause (last one wins)
  const ironMatches = Array.from(norm.matchAll(new RegExp(IRON_PATTERN, "gi")));
  const ironMatch = ironMatches[ironMatches.length - 1];
  if (ironMatch && ironMatch.index !== undefined) {
    values.iron_given = !IRON_NEGATION.test(ironMatch[0]);
    meta.iron_given = {
      status: "extracted",
      source_phrase: orig.slice(ironMatch.index, ironMatch.index + ironMatch[0].length),
    };
  }

  // 6. hemoglobin
  const hbNotCheckedRegex =
    /(?:hb|hemoglobin|haemoglobin|हीमोग्लोबिन|हिमोग्लोबिन|हीमोग्लोबीन|हेमोग्लोबिन)[^।.\n]{0,40}?(?:(?:check|jaanch)\s+nahi(?:\s+(?:hua|hui|kiya|ki))?|nahi\s+(?:hua|hui|kiya)|not\s+(?:checked|done)|(?:जांच\s+)?नहीं\s+(?:हुआ|हुई|किया))/i;
  const hbNotCheckedMatch = hbNotCheckedRegex.exec(norm);
  if (hbNotCheckedMatch) {
    values.hemoglobin = "not_recorded";
    meta.hemoglobin = {
      status: "not_recorded",
      source_phrase: orig.slice(
        hbNotCheckedMatch.index,
        hbNotCheckedMatch.index + hbNotCheckedMatch[0].length
      ),
    };
  } else {
    const hbRegex = new RegExp(HB_NUMBER_PATTERN, "i");
    const hbMatch = hbRegex.exec(norm);
    if (hbMatch) {
      const val = parseHindiNumber(hbMatch[1]);
      if (val !== null) {
        values.hemoglobin = val;
        meta.hemoglobin = {
          status: implausible("hemoglobin", val) ? "needs_check" : "extracted",
          source_phrase: orig.slice(hbMatch.index, hbMatch.index + hbMatch[0].length),
        };
      }
    }
  }

  // 7. next_visit
  const nextVisitPatterns: Array<{
    regex: RegExp;
    getDays: (m: RegExpExecArray) => number | null;
  }> = [
    {
      regex: /(?:agle\s+hafte|अगले\s+हफ्ते|next\s+week)/i,
      getDays: () => 7,
    },
    {
      regex: new RegExp(`(${NUM_EXPR})\\s*(?:din|days?|दिन)\\s*(?:baad|बाद)`, "i"),
      getDays: (m) => {
        const n = parseHindiNumber(m[1]);
        return n !== null && n > 0 ? Math.round(n) : null;
      },
    },
    {
      regex: /(?:^|[\s,।.])(parso|परसों)(?=[\s,।.]|$)/i,
      getDays: () => 2,
    },
    {
      // Match "kal" / "कल" only when not followed by past-tense visit verbs
      regex: /(?:^|[\s,।.])(kal|कल)(?!\s+(?:gayi|gaya|thi|tha|गई|गया|थी|था))(?=[\s,।.]|$)/i,
      getDays: () => 1,
    },
  ];

  for (const { regex, getDays } of nextVisitPatterns) {
    const nm = regex.exec(norm);
    if (nm) {
      const days = getDays(nm);
      if (days !== null) {
        const proposed = addDaysISO(today, days);
        const startOffset = /^[\s,।.]/.test(nm[0][0]) ? 1 : 0;
        const sourcePhrase = orig.slice(nm.index + startOffset, nm.index + nm[0].length).trim();
        values.next_visit = proposed;
        meta.next_visit = {
          status: "assumed",
          source_phrase: sourcePhrase,
          proposed_iso: proposed,
          note: `Proposed +${days} day${days === 1 ? "" : "s"}`,
        };
        break;
      }
    }
  }

  // Other future dates ("20 December", "agle somvar", "परवा") once the next visit is named
  if (!values.next_visit && NEXT_VISIT_WORDS.test(norm)) {
    for (const m of findMentions(orig)) {
      if (m.kind !== "bare_temporal") continue;
      const g = groundTemporal(String(m.value), today, "future");
      if (g.kind === "resolved" && g.date > today) {
        values.next_visit = g.date;
        meta.next_visit = {
          status: "assumed",
          source_phrase: m.phrase,
          proposed_iso: g.date,
        };
      }
    }
  }

  // 8. blood_pressure (optional NNN/NN)
  const readings = findBloodPressure(norm);
  const reading = readings[readings.length - 1];
  if (reading) {
    values.blood_pressure = reading.value;
    meta.blood_pressure = {
      status: implausible("blood_pressure", reading.value) ? "needs_check" : "extracted",
      source_phrase: orig.slice(reading.start, reading.end),
    };
  }

  // 9. Explicit "<field> nahi pata" for anything that has no value
  for (const u of findUnknowns(norm)) {
    if (meta[u.field].status !== "missing") continue;
    if (u.field === "hemoglobin") values.hemoglobin = "not_recorded";
    meta[u.field] = { status: "not_recorded", source_phrase: orig.slice(u.start, u.end) };
  }

  // Keep lang referenced cleanly for future language-specific rules
  void lang;

  return { values, meta };
}

/**
 * findMentions(text, lang) – Returns ALL mentions in order with exact [start, end)
 * offsets into the ORIGINAL text. Used by the Live Register reconciliation engine.
 */
export function findMentions(text: string, lang: AppLang = "hi"): Mention[] {
  void lang;
  const orig = text;
  // The date of the last period is neither the last visit nor the next one.
  const norm = lmpSpans(buildSearchString(orig)).reduce(
    (text, [start, end]) => text.slice(0, start) + " ".repeat(end - start) + text.slice(end),
    buildSearchString(orig)
  );
  const mentions: Mention[] = [];

  // 1. woman_name mentions
  const nameRegexes: Array<{ regex: RegExp; group: number }> = [
    {
      regex: /(?:^|[\s,।.])([^\s,।.]+(?:\s+[^\s,।.]+)?)\s+(?:ke|ki|ka)\s+ghar/gi,
      group: 1,
    },
    {
      regex: /(?:^|[\s,।.])([^\s,।.]+(?:\s+[^\s,।.]+)?)\s+(?:के|की|का)\s+घर/gi,
      group: 1,
    },
    { regex: /(?:^|[\s,।.])([^\s,।.]+?)(?:च्या|यांच्या)\s+घरी/gi, group: 1 },
    {
      regex: /(?:naam|नाम|नाव)\s+([^\s,।.]+)/gi,
      group: 1,
    },
  ];
  for (const { regex, group } of nameRegexes) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(norm)) !== null) {
      const candidateRaw = m[group].trim();
      const words = candidateRaw.split(/\s+/).filter((w) => !NAME_STOPWORDS.has(w));
      if (words.length === 0) continue;
      const chosen = words[words.length - 1];
      if (!chosen || NAME_STOPWORDS.has(chosen)) continue;
      if (["ghar", "घर", "mahila", "महिला", "doctor"].includes(chosen)) continue;

      const rawFirstWord = candidateRaw.split(/\s+/)[0];
      let startIdx = m.index + (/^[\s,।.]/.test(m[0][0]) ? 1 : 0);
      if (NAME_STOPWORDS.has(rawFirstWord)) {
        const idxInOrig = norm.indexOf(chosen, startIdx);
        if (idxInOrig !== -1) startIdx = idxInOrig;
      }
      const endIdx = m.index + m[0].length;
      mentions.push({
        field: "woman_name",
        kind: "typed",
        value: capitaliseRomanName(chosen),
        start: startIdx,
        end: endIdx,
        phrase: orig.slice(startIdx, endIdx),
      });
    }
  }

  const titled = mentions.length === 0 ? titledName(norm) ?? englishName(norm, orig) : null;
  if (titled) {
    const phrase = orig.slice(titled.start, titled.end);
    mentions.push({ field: "woman_name", kind: "typed", value: titleCase(phrase), ...titled, phrase });
  }

  // 2. pregnancy_month mentions
  const monthRegex = new RegExp(MONTH_EXPR, "gi");
  let mm: RegExpExecArray | null;
  while ((mm = monthRegex.exec(norm)) !== null) {
    const parsed = parseHindiOrdinal(mm[1]);
    if (parsed !== null) {
      mentions.push({
        field: "pregnancy_month",
        kind: "typed",
        value: parsed,
        start: mm.index,
        end: mm.index + mm[0].length,
        phrase: orig.slice(mm.index, mm.index + mm[0].length),
      });
    }
  }

  // "32 weeks" gives the month, unless the month itself was said
  if (!mentions.some((m) => m.field === "pregnancy_month")) {
    for (const w of weeksMentions(norm)) {
      mentions.push({
        field: "pregnancy_month",
        kind: "typed",
        value: monthFromWeeks(w.weeks),
        start: w.start,
        end: w.end,
        phrase: orig.slice(w.start, w.end),
      });
    }
  }

  // 3. weight_kg mentions
  const weightRegexes = WEIGHT_PATTERNS.map((src) => ({
    regex: new RegExp(src, "gi"),
    group: 1,
  }));
  for (const { regex, group } of weightRegexes) {
    let wm: RegExpExecArray | null;
    while ((wm = regex.exec(norm)) !== null) {
      const val = parseHindiNumber(wm[group]);
      if (val !== null) {
        mentions.push({
          field: "weight_kg",
          kind: "typed",
          value: val,
          start: wm.index,
          end: wm.index + wm[0].length,
          phrase: orig.slice(wm.index, wm.index + wm[0].length),
        });
      }
    }
  }

  // 4. iron_given mentions
  const ironRegex = new RegExp(IRON_PATTERN, "gi");
  let im: RegExpExecArray | null;
  while ((im = ironRegex.exec(norm)) !== null) {
    const clause = im[0];
    const hasNeg = IRON_NEGATION.test(clause);
    mentions.push({
      field: "iron_given",
      kind: "typed",
      value: !hasNeg,
      start: im.index,
      end: im.index + im[0].length,
      phrase: orig.slice(im.index, im.index + im[0].length),
    });
  }

  // 5. hemoglobin mentions
  const hbNotCheckedRe =
    /(?:hb|hemoglobin|haemoglobin|हीमोग्लोबिन|हिमोग्लोबिन|हीमोग्लोबीन|हेमोग्लोबिन)[^।.\n]{0,40}?(?:(?:check|jaanch)\s+nahi(?:\s+(?:hua|hui|kiya|ki))?|nahi\s+(?:hua|hui|kiya)|not\s+(?:checked|done)|(?:जांच\s+)?नहीं\s+(?:हुआ|हुई|किया))/gi;
  let hbn: RegExpExecArray | null;
  while ((hbn = hbNotCheckedRe.exec(norm)) !== null) {
    mentions.push({
      field: "hemoglobin",
      kind: "typed",
      value: "not_recorded",
      start: hbn.index,
      end: hbn.index + hbn[0].length,
      phrase: orig.slice(hbn.index, hbn.index + hbn[0].length),
    });
  }
  const hbNumRe = new RegExp(HB_NUMBER_PATTERN, "gi");
  let hbm: RegExpExecArray | null;
  while ((hbm = hbNumRe.exec(norm)) !== null) {
    const val = parseHindiNumber(hbm[1]);
    if (val !== null) {
      mentions.push({
        field: "hemoglobin",
        kind: "typed",
        value: val,
        start: hbm.index,
        end: hbm.index + hbm[0].length,
        phrase: orig.slice(hbm.index, hbm.index + hbm[0].length),
      });
    }
  }

  // 6. blood_pressure mentions
  for (const { value, start, end } of findBloodPressure(norm)) {
    mentions.push({ field: "blood_pressure", kind: "typed", value, start, end, phrase: orig.slice(start, end) });
  }

  // 6b. Explicit "<field> nahi pata" (the hemoglobin rule above already covers "check nahi hua")
  for (const u of findUnknowns(norm)) {
    if (mentions.some((m) => m.field === u.field && m.start < u.end && u.start < m.end)) continue;
    mentions.push({
      field: u.field,
      kind: "typed",
      value: "not_recorded",
      start: u.start,
      end: u.end,
      phrase: orig.slice(u.start, u.end),
    });
  }

  // 7. Temporal mentions (bare_temporal — grounded in reconcile with direction/context)
  const temporalRegexes: RegExp[] = [
    /(?:^|[\s,।.])((?:pichhle|pichle|पिछले|last|agle|agale|अगले|next)\s+(?:hafte|hafta|हफ्ते|हफ़्ते|week|ravivar|raviwar|itwar|somvar|somwar|mangalvar|mangalwar|budhvar|budhwar|guruvar|guruwar|brihaspativar|veervar|shukravar|shanivar|shaniwar|monday|tuesday|wednesday|thursday|friday|saturday|sunday|रविवार|सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार))(?=[\s,।.]|$)/gi,
    new RegExp(
      `(${NUM_EXPR})\\s+(?:din|dino|day|days|दिन|hafte|hafta|week|weeks|हफ्ते|हफ़्ते|mahine|mahina|month|months|महीने|महीना)\\s+(?:pehle|pahle|पहले|ago|baad|bad|बाद|later)${WORD_END}`,
      "gi"
    ),
    /(?:^|[\s,।.])(\d{1,2})\s+(?:january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec|जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|सितम्बर|अक्टूबर|अक्तूबर|नवंबर|नवम्बर|दिसंबर|दिसम्बर|जानेवारी|फेब्रुवारी|एप्रिल|मे|जुलै|ऑगस्ट|सप्टेंबर|ऑक्टोबर|नोव्हेंबर|डिसेंबर)(?:\s+\d{4})?(?=[\s,।.]|$)/gi,
    /(?:^|[\s,।.])(kal|कल|parso|परसों|aaj|आज|today|tomorrow|yesterday|उद्या|काल|परवा)(?=[\s,।.]|$)/gi,
  ];
  // Marathi relative dates ("पुढच्या आठवड्यात", "3 दिवसांनी")
  temporalRegexes.unshift(
    /(?:^|[\s,।.])((?:पुढच्या|पुढील|मागच्या|मागील)\s+आठवड्यात)(?=[\s,।.]|$)/gi,
    new RegExp(`(${NUM_EXPR})\\s+(?:दिवसांनी|दिवसांनंतर|आठवड्यांनी|महिन्यांनी)${WORD_END}`, "gi")
  );
  for (const tre of temporalRegexes) {
    let tm: RegExpExecArray | null;
    while ((tm = tre.exec(norm)) !== null) {
      const leadOffset = /^[\s,।.]/.test(tm[0][0]) ? 1 : 0;
      const start = tm.index + leadOffset;
      const end = tm.index + tm[0].length;
      const phrase = orig.slice(start, end);
      mentions.push({
        kind: "bare_temporal",
        value: phrase,
        start,
        end,
        phrase,
      });
    }
  }

  // 8. Bare numbers (non-overlapping with typed/temporal mentions)
  const bareNumRe = new RegExp(
    `(?:^|[\\s,।.])(${NUM_EXPR})(?=[\\s,।.]|$)`,
    "gi"
  );
  let bnm: RegExpExecArray | null;
  while ((bnm = bareNumRe.exec(norm)) !== null) {
    const leadOffset = /^[\s,।.]/.test(bnm[0][0]) ? 1 : 0;
    const start = bnm.index + leadOffset;
    const end = bnm.index + bnm[0].length;
    const overlaps = mentions.some((m) => !(end <= m.start || start >= m.end));
    if (overlaps) continue;
    const val = parseHindiNumber(bnm[1]);
    if (val !== null) {
      mentions.push({
        kind: "bare_number",
        value: val,
        start,
        end,
        phrase: orig.slice(start, end),
      });
    }
  }

  // Sort by start offset, preferring typed mentions on exact start ties
  mentions.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.kind === "typed" && b.kind !== "typed") return -1;
    if (b.kind === "typed" && a.kind !== "typed") return 1;
    return b.end - a.end;
  });

  // Remove overlapping bare mentions contained inside typed mentions
  const deduped: Mention[] = [];
  for (const m of mentions) {
    const prev = deduped[deduped.length - 1];
    if (prev && m.start < prev.end) {
      // Keep the higher-priority one (already sorted typed-first)
      continue;
    }
    deduped.push(m);
  }

  return deduped;
}

