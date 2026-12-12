/**
 * spokenDate.ts – Reads the answer to "Agli visit kab karni hai?".
 * The question fixes the direction (future), but a vague or contradictory answer is returned
 * as such so the app asks again instead of picking a date.
 */

import { addDaysISO, todayISO } from "./dates";
import { findMentions } from "./extract";
import { parseHindiNumber } from "./hindiNumbers";
import { groundTemporal } from "./live/grounder";

export type SpokenDate =
  | { kind: "date"; iso: string; phrase: string }
  | { kind: "vague"; phrase: string }
  | { kind: "several"; dates: string[] }
  | { kind: "not_future"; iso: string }
  | { kind: "none" };

const VAGUE =
  /agle\s+(?:mahine|maheene)|next\s+month|mahine\s+ke\s+baad|(?:kuch|kuchh|thode)\s+(?:din|dino)|baad\s+me(?:in)?|jaldi|soon|later|अगले\s+महीने|(?:कुछ|थोड़े)\s+दिन|बाद\s+में|जल्दी|पुढच्या\s+महिन्यात|काही\s+दिवसांनी|नंतर|लवकर/i;
const WEEKDAY =
  /(?:^|[\s,।.])(ravivar|raviwar|itwar|somvar|somwar|mangalvar|mangalwar|budhvar|budhwar|guruvar|guruwar|veervar|shukravar|shukrawar|shanivar|shaniwar|sunday|monday|tuesday|wednesday|thursday|friday|saturday|रविवार|इतवार|सोमवार|मंगलवार|मंगळवार|बुधवार|गुरुवार|शुक्रवार|शनिवार)(?=[\s,।.]|$)/gi;
const DAY_OF_MONTH =
  /(?:^|[\s,।.])(\S+)\s+(?:tareekh|taareekh|tarikh|taarikh|तारीख|तारखेला)(?=[\s,।.]|$)/gi;
const NUMERIC_DATE =
  /(?:^|\s)(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{4}-\d{2}-\d{2})(?=[\s,।.]|$)/g;
const CORRECTION_CUE =
  /(?:^|[\s,।.])(?:nahi|nahin|matlab|sorry|no|not|actually|नहीं|मतलब|सॉरी|नाही)(?=[\s,।.]|$)/i;

/** Next date (after today) whose day of month is `day`; months without that day are skipped. */
function nextDayOfMonth(today: string, day: number): string | null {
  const [y, m] = today.split("-").map(Number);
  for (let i = 0; i < 4; i++) {
    const d = new Date(y, m - 1 + i, day);
    if (d.getDate() !== day) continue;
    const iso = todayISO(d);
    if (iso > today) return iso;
  }
  return null;
}

/** A day and month said without a year means the coming one. */
function rollForward(iso: string, today: string): string {
  return iso < today ? `${Number(iso.slice(0, 4)) + 1}${iso.slice(4)}` : iso;
}

export function parseSpokenDate(utterance: string, now: Date = new Date()): SpokenDate {
  const text = utterance.normalize("NFC").trim();
  const today = todayISO(now);
  const found: Array<{ iso: string; start: number; end: number; phrase: string }> = [];
  const add = (iso: string | null, start: number, phrase: string) => {
    if (iso) found.push({ iso, start, end: start + phrase.length, phrase });
  };

  for (const m of findMentions(text)) {
    if (m.kind !== "bare_temporal") continue;
    const g = groundTemporal(m.phrase, today, "future");
    if (g.kind !== "resolved") continue;
    const dayAndMonth = /^\S+\s+[^\s\d]+$/.test(m.phrase) && /^[\d०-९]/.test(m.phrase);
    add(dayAndMonth ? rollForward(g.date, today) : g.date, m.start, m.phrase);
  }
  for (const m of Array.from(text.matchAll(NUMERIC_DATE))) {
    const start = (m.index ?? 0) + m[0].length - m[1].length;
    if (/^\d{4}-/.test(m[1])) {
      add(m[1], start, m[1]);
      continue;
    }
    const g = groundTemporal(m[1], today);
    if (g.kind !== "resolved") continue;
    const noYear = m[1].split(/[/-]/).length === 2;
    add(noYear ? rollForward(g.date, today) : g.date, start, m[1]);
  }
  const overlaps = (start: number) => found.some((f) => start >= f.start && start < f.end);
  for (const m of Array.from(text.matchAll(WEEKDAY))) {
    const start = (m.index ?? 0) + m[0].length - m[1].length;
    if (overlaps(start)) continue;
    const g = groundTemporal(`agle ${m[1]}`, today);
    if (g.kind === "resolved") add(g.date, start, m[1]);
  }
  for (const m of Array.from(text.matchAll(DAY_OF_MONTH))) {
    const day = parseHindiNumber(m[1]);
    if (day !== null && Number.isInteger(day) && day >= 1 && day <= 31) {
      add(nextDayOfMonth(today, day), m.index ?? 0, m[0].trim());
    }
  }

  found.sort((a, b) => a.start - b.start);
  const last = found[found.length - 1];
  if (last) {
    const distinct = Array.from(new Set(found.map((f) => f.iso)));
    if (distinct.length > 1) {
      const before = found[found.length - 2];
      const corrected = CORRECTION_CUE.test(text.slice(before.end, last.start));
      if (!corrected) return { kind: "several", dates: distinct };
    }
    if (last.iso <= today) return { kind: "not_future", iso: last.iso };
    return { kind: "date", iso: last.iso, phrase: last.phrase };
  }

  const vague = VAGUE.exec(text);
  if (vague) return { kind: "vague", phrase: vague[0] };

  // A bare number answers "in how many days"; it is always read back before it counts.
  const days = parseHindiNumber(
    text.replace(/[।.,!?]+$/g, "").replace(/\s*(?:din|days?|दिन|दिवस)$/i, "")
  );
  if (days !== null && days > 0 && days <= 365) {
    return { kind: "date", iso: addDaysISO(today, Math.round(days)), phrase: text };
  }
  return { kind: "none" };
}
