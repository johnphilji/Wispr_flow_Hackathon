/**
 * grounder.ts – Deterministic local-calendar temporal grounder for Hindi/Hinglish/English.
 * All arithmetic uses local calendar dates (never UTC).
 * Clamps month arithmetic to month end (e.g. 31 Mar - 1 month = 28 Feb in 2026).
 */

import type { Ambiguity } from "./types";
import { addDaysISO, toLocalISO } from "../dates";
import { convertDevanagariDigits, parseHindiNumber } from "../hindiNumbers";

export type TemporalDirection = "past" | "future";

export type GroundResult =
  | { kind: "resolved"; date: string; direction: TemporalDirection | "present" }
  | { kind: "ambiguity"; ambiguity: Ambiguity }
  | { kind: "none" };

const WEEKDAY_MAP: Record<string, number> = {
  // 0 = Sunday .. 6 = Saturday
  ravivar: 0, raviwar: 0, itwar: 0, sunday: 0, sun: 0, "रविवार": 0, "इतवार": 0,
  somvar: 1, somwar: 1, monday: 1, mon: 1, "सोमवार": 1,
  mangalvar: 2, mangalwar: 2, tuesday: 2, tue: 2, "मंगलवार": 2, "मंगळवार": 2,
  budhvar: 3, budhwar: 3, wednesday: 3, wed: 3, "बुधवार": 3,
  guruvar: 4, guruwar: 4, brihaspativar: 4, veervar: 4, thursday: 4, thu: 4, "गुरुवार": 4, "बृहस्पतिवार": 4,
  shukravar: 5, shukrawar: 5, friday: 5, fri: 5, "शुक्रवार": 5,
  shanivar: 6, shaniwar: 6, saturday: 6, sat: 6, "शनिवार": 6,
};

const MONTH_MAP: Record<string, number> = {
  january: 1, jan: 1, "जनवरी": 1,
  february: 2, feb: 2, "फरवरी": 2,
  march: 3, mar: 3, "मार्च": 3,
  april: 4, apr: 4, "अप्रैल": 4,
  may: 5, "मई": 5,
  june: 6, jun: 6, "जून": 6,
  july: 7, jul: 7, "जुलाई": 7,
  august: 8, aug: 8, "अगस्त": 8,
  september: 9, sep: 9, sept: 9, "सितंबर": 9, "सितम्बर": 9,
  october: 10, oct: 10, "अक्टूबर": 10, "अक्तूबर": 10,
  november: 11, nov: 11, "नवंबर": 11, "नवम्बर": 11,
  december: 12, dec: 12, "दिसंबर": 12, "दिसम्बर": 12,
  "जानेवारी": 1, "फेब्रुवारी": 2, "एप्रिल": 4, "मे": 5, "जुलै": 7, "ऑगस्ट": 8,
  "सप्टेंबर": 9, "ऑक्टोबर": 10, "नोव्हेंबर": 11, "डिसेंबर": 12,
};

function parseLocalISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map((n) => parseInt(n, 10));
  return new Date(y, m - 1, d);
}

/** Add months on local calendar, clamping to the last day of the target month. */
export function addMonthsClamped(baseISO: string, months: number): string {
  const [y, m, d] = baseISO.split("-").map((n) => parseInt(n, 10));
  const totalMonths = y * 12 + (m - 1) + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonthIndex = ((totalMonths % 12) + 12) % 12; // 0-11
  const lastDayOfTarget = new Date(targetYear, targetMonthIndex + 1, 0).getDate();
  const clampedDay = Math.min(d, lastDayOfTarget);
  return toLocalISO(new Date(targetYear, targetMonthIndex, clampedDay));
}

function inferTenseDirection(contextText?: string): TemporalDirection | null {
  if (!contextText) return null;
  const norm = convertDevanagariDigits(contextText.toLowerCase());
  const hasFuture =
    /\b(?:jaana\s+hai|aana\s+hai|jaungi|jayegi|karna\s+hai|hogi|aayegi|will|next)\b|जाना\s+है|आना\s+है|करना\s+है|होगी|जाऊंगी|जाऊँगी|जाएंगे|जायचे|जाणार|येणार|करायची/i.test(
      norm
    );
  const hasPast =
    /\b(?:thi|tha|the|gayi|gaya|hua|hui|aayi|aaya|last)\b|थी|था|थे|गई|गया|हुआ|हुई|आई|आया|गेले|गेली|होते|होती/i.test(
      norm
    );
  if (hasFuture && !hasPast) return "future";
  if (hasPast && !hasFuture) return "past";
  return null;
}

function nearestWeekday(
  refISO: string,
  targetDow: number,
  direction: TemporalDirection
): string {
  const ref = parseLocalISO(refISO);
  const refDow = ref.getDay();
  if (direction === "past") {
    let diff = (refDow - targetDow + 7) % 7;
    if (diff === 0) diff = 7; // strictly before today
    return addDaysISO(refISO, -diff);
  }
  let diff = (targetDow - refDow + 7) % 7;
  if (diff === 0) diff = 7; // strictly after today
  return addDaysISO(refISO, diff);
}

function nearestAbsoluteDate(refISO: string, day: number, month: number): string | null {
  const ref = parseLocalISO(refISO);
  const refYear = ref.getFullYear();
  let bestDate: Date | null = null;
  let bestDiff = Infinity;

  for (const yr of [refYear - 1, refYear, refYear + 1]) {
    const candidate = new Date(yr, month - 1, day);
    if (candidate.getMonth() !== month - 1 || candidate.getDate() !== day) continue;
    const diff = Math.abs(candidate.getTime() - ref.getTime());
    if (diff < bestDiff) {
      bestDiff = diff;
      bestDate = candidate;
    }
  }
  return bestDate ? toLocalISO(bestDate) : null;
}

export function groundTemporal(
  phrase: string,
  refDate: string,
  direction?: TemporalDirection | null,
  contextText?: string
): GroundResult {
  const norm = convertDevanagariDigits(phrase.trim().toLowerCase()).replace(/\s+/g, " ");
  if (!norm) return { kind: "none" };

  // 1. aaj / आज / today
  if (/^(?:aaj|आज|today)$/.test(norm)) {
    return { kind: "resolved", date: refDate, direction: "present" };
  }

  // 2. pichhle / agle hafte
  if (/^(?:pichhle|pichle|पिछले|last)\s+(?:hafte|hafta|हफ्ते|हफ़्ते|week)$/.test(norm)) {
    return { kind: "resolved", date: addDaysISO(refDate, -7), direction: "past" };
  }
  if (/^(?:agle|agale|अगले|next)\s+(?:hafte|hafta|हफ्ते|हफ़्ते|week)$/.test(norm)) {
    return { kind: "resolved", date: addDaysISO(refDate, 7), direction: "future" };
  }

  // 3. pichhle / agle <weekday>
  const wdM = /^(pichhle|pichle|पिछले|last|agle|agale|अगले|next)\s+([^\s]+)$/i.exec(norm);
  if (wdM) {
    const dow = WEEKDAY_MAP[wdM[2].toLowerCase()];
    if (dow !== undefined) {
      const dir: TemporalDirection = /^(?:pichhle|pichle|पिछले|last)$/i.test(wdM[1])
        ? "past"
        : "future";
      return {
        kind: "resolved",
        date: nearestWeekday(refDate, dow, dir),
        direction: dir,
      };
    }
  }

  // 4. N din|hafte|mahine pehle|baad
  const relM =
    /^(.+?)\s+(din|dino|day|days|दिन|hafte|hafta|week|weeks|हफ्ते|हफ़्ते|mahine|mahina|month|months|महीने|महीना)\s+(pehle|pahle|पहले|ago|baad|bad|बाद|later)$/i.exec(
      norm
    );
  if (relM) {
    const count = parseHindiNumber(relM[1]);
    if (count !== null && count > 0) {
      const unit = relM[2];
      const isPast = /^(?:pehle|pahle|पहले|ago)$/i.test(relM[3]);
      const sign = isPast ? -1 : 1;
      const dir: TemporalDirection = isPast ? "past" : "future";

      if (/^(?:din|dino|day|days|दिन)$/.test(unit)) {
        return {
          kind: "resolved",
          date: addDaysISO(refDate, sign * Math.round(count)),
          direction: dir,
        };
      }
      if (/^(?:hafte|hafta|week|weeks|हफ्ते|हफ़्ते)$/.test(unit)) {
        return {
          kind: "resolved",
          date: addDaysISO(refDate, sign * Math.round(count) * 7),
          direction: dir,
        };
      }
      if (/^(?:mahine|mahina|month|months|महीने|महीना)$/.test(unit)) {
        return {
          kind: "resolved",
          date: addMonthsClamped(refDate, sign * Math.round(count)),
          direction: dir,
        };
      }
    }
  }

  // Marathi "पुढच्या आठवड्यात" and "3 दिवसांनी"
  if (/^(?:पुढच्या|पुढील)\s+आठवड्यात$/.test(norm)) {
    return { kind: "resolved", date: addDaysISO(refDate, 7), direction: "future" };
  }
  if (/^(?:मागच्या|मागील)\s+आठवड्यात$/.test(norm)) {
    return { kind: "resolved", date: addDaysISO(refDate, -7), direction: "past" };
  }
  const mrM = /^(.+?)\s+(दिवसांनी|दिवसांनंतर|आठवड्यांनी|महिन्यांनी)$/.exec(norm);
  if (mrM) {
    const n = parseHindiNumber(mrM[1]);
    if (n !== null && n > 0) {
      const date = mrM[2].startsWith("महिन्या")
        ? addMonthsClamped(refDate, Math.round(n))
        : addDaysISO(refDate, Math.round(n) * (mrM[2].startsWith("आठवड्या") ? 7 : 1));
      return { kind: "resolved", date, direction: "future" };
    }
  }

  // 5. Absolute "12 October", "12 अक्टूबर", "5 December"
  const absMonthM = /^(\d{1,2})\s+([^\s\d]+)(?:\s+(\d{4}))?$/i.exec(norm);
  if (absMonthM) {
    const day = parseInt(absMonthM[1], 10);
    const mon = MONTH_MAP[absMonthM[2].toLowerCase()];
    if (mon !== undefined && day >= 1 && day <= 31) {
      if (absMonthM[3]) {
        const yr = parseInt(absMonthM[3], 10);
        const d = new Date(yr, mon - 1, day);
        if (d.getMonth() === mon - 1 && d.getDate() === day) {
          const iso = toLocalISO(d);
          return {
            kind: "resolved",
            date: iso,
            direction: iso < refDate ? "past" : "future",
          };
        }
      } else {
        const iso = nearestAbsoluteDate(refDate, day, mon);
        if (iso) {
          return {
            kind: "resolved",
            date: iso,
            direction: iso < refDate ? "past" : "future",
          };
        }
      }
    }
  }

  // 6. Absolute dd/mm or dd/mm/yyyy
  const dmyM = /^(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?$/.exec(norm);
  if (dmyM) {
    const day = parseInt(dmyM[1], 10);
    const mon = parseInt(dmyM[2], 10);
    if (mon >= 1 && mon <= 12 && day >= 1 && day <= 31) {
      if (dmyM[3]) {
        const yr = dmyM[3].length === 2 ? 2000 + parseInt(dmyM[3], 10) : parseInt(dmyM[3], 10);
        const d = new Date(yr, mon - 1, day);
        if (d.getMonth() === mon - 1 && d.getDate() === day) {
          const iso = toLocalISO(d);
          return {
            kind: "resolved",
            date: iso,
            direction: iso < refDate ? "past" : "future",
          };
        }
      } else {
        const iso = nearestAbsoluteDate(refDate, day, mon);
        if (iso) {
          return {
            kind: "resolved",
            date: iso,
            direction: iso < refDate ? "past" : "future",
          };
        }
      }
    }
  }

  // 7. kal / कल and parso / परसों (depends on direction)
  const isKal = /^(?:kal|कल|tomorrow|yesterday|उद्या|काल)$/.test(norm);
  const isParso = /^(?:parso|परसों|परवा)$/.test(norm);
  if (isKal || isParso) {
    const offset = isKal ? 1 : 2;
    let resolvedDir: TemporalDirection | null = direction ?? null;
    // These words carry their own direction, whatever the surrounding words suggest.
    if (norm === "yesterday" || norm === "काल") resolvedDir = "past";
    else if (norm === "tomorrow" || norm === "उद्या") resolvedDir = "future";
    if (!resolvedDir) {
      resolvedDir = inferTenseDirection(contextText);
    }

    if (!resolvedDir) {
      const pastDate = addDaysISO(refDate, -offset);
      const futureDate = addDaysISO(refDate, offset);
      return {
        kind: "ambiguity",
        ambiguity: {
          reason: "past_or_future",
          question: isKal
            ? "Kal matlab beeta hua ya aane wala?"
            : "Parso matlab beeta hua ya aane wala?",
          options: [
            { label: `Beeta hua (${pastDate})`, field: "last_visit_date", value: pastDate },
            { label: `Aane wala (${futureDate})`, field: "next_visit", value: futureDate },
          ],
        },
      };
    }

    return {
      kind: "resolved",
      date: addDaysISO(refDate, resolvedDir === "past" ? -offset : offset),
      direction: resolvedDir,
    };
  }

  return { kind: "none" };
}

