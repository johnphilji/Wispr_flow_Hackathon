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
import { todayISO, addDaysISO } from "./dates";
import {
  convertDevanagariDigits,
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
  return out;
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
    {
      regex: /(?:naam|नाम)\s+([^\s,।.]+)/gi,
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

  // 3. pregnancy_month (use last match to honour self-corrections like "saatva mahina nahi, aathva mahina")
  const monthTokenPattern = `(${ORDINAL_WORDS_PATTERN}|${NUMBER_WORDS_PATTERN}|\\d+(?:st|nd|rd|th)?)`;
  const monthRegex = new RegExp(
    `${monthTokenPattern}\\s+(?:mahina|mahine|month|महीना|महीने)`,
    "gi"
  );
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

  // 4. weight_kg (use last match to honour self-corrections)
  const numOrWord = `(\\d+(?:\\.\\d+)?|${NUMBER_WORDS_PATTERN})`;
  const weightPatterns: Array<{ regex: RegExp; group: number }> = [
    {
      regex: new RegExp(`${numOrWord}\\s*(?:kilo|kg|किलो|किग्रा)(?=\\s|,|।|\\.|$)`, "gi"),
      group: 1,
    },
    {
      regex: new RegExp(`(?:wajan|weight|wt|वजन|वज़न)\\s*(?:hai|है|:|-)?\\s*${numOrWord}`, "gi"),
      group: 1,
    },
  ];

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
  // Match iron/folic/goli/tablets with a giving verb in the same clause
  const ironClauseRegex =
    /(?:iron|आयरन|folic|ifa|goli|गोली|tablet|tablets)[^।.\n]{0,45}?(?:diye|diya|di|दिए|दिया|दी|given)(?:\s+(?:hain|hai|हैं|है))?/i;
  const ironMatch = ironClauseRegex.exec(norm);
  if (ironMatch) {
    const clause = ironMatch[0];
    const hasNegation = /(?:^|\s)(?:nahi|nahin|na|not|नहीं|न)(?:\s|$)/i.test(clause);
    values.iron_given = !hasNegation;
    meta.iron_given = {
      status: "extracted",
      source_phrase: orig.slice(ironMatch.index, ironMatch.index + ironMatch[0].length),
    };
  } else {
    // Also check negated form where "nahi" precedes the verb slightly differently
    const ironNegRegex =
      /(?:iron|आयरन|folic|ifa|goli|गोली|tablet|tablets)[^।.\n]{0,45}?(?:nahi|nahin|not|नहीं)\s+(?:diye|diya|di|दिए|दिया|दी|given)/i;
    const ironNegMatch = ironNegRegex.exec(norm);
    if (ironNegMatch) {
      values.iron_given = false;
      meta.iron_given = {
        status: "extracted",
        source_phrase: orig.slice(ironNegMatch.index, ironNegMatch.index + ironNegMatch[0].length),
      };
    }
  }

  // 6. hemoglobin
  const hbNotCheckedRegex =
    /(?:hb|hemoglobin|haemoglobin|हीमोग्लोबिन)[^।.\n]{0,40}?(?:(?:check|jaanch)\s+nahi(?:\s+(?:hua|hui|kiya|ki))?|nahi\s+(?:hua|hui|kiya)|not\s+(?:checked|done)|(?:जांच\s+)?नहीं\s+(?:हुआ|हुई|किया))/i;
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
    const hbRegex = new RegExp(
      `(?:hb|hemoglobin|haemoglobin|हीमोग्लोबिन)\\s*(?:hai|is|:|-|का)?\\s*(\\d+(?:\\.\\d+)?|${NUMBER_WORDS_PATTERN})`,
      "i"
    );
    const hbMatch = hbRegex.exec(norm);
    if (hbMatch) {
      const val = parseHindiNumber(hbMatch[1]);
      if (val !== null) {
        values.hemoglobin = val;
        meta.hemoglobin = {
          status: "extracted",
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
      regex: new RegExp(`(${numOrWord.slice(1, -1)})\\s*(?:din|days?|दिन)\\s*(?:baad|बाद)`, "i"),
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

  // 8. blood_pressure (optional NNN/NN)
  const bpMatch = /\b(\d{2,3})\s*\/\s*(\d{2,3})\b/.exec(norm);
  if (bpMatch) {
    values.blood_pressure = `${bpMatch[1]}/${bpMatch[2]}`;
    meta.blood_pressure = {
      status: "extracted",
      source_phrase: orig.slice(bpMatch.index, bpMatch.index + bpMatch[0].length),
    };
  }

  // Keep lang referenced cleanly for future language-specific rules
  void lang;

  return { values, meta };
}

