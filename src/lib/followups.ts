/**
 * followups.ts – Follow-up action tracking and speech/manual next-visit creation.
 * Never silently assumes an ambiguous date; flags date_ambiguous = true so UI asks for clarification.
 */

import type { FieldKey, FollowUpAction, FollowUpStatus } from "./types";
import { createRecordId } from "./storage";
import { addDaysISO, todayISO } from "./dates";
import { convertDevanagariDigits, parseHindiNumber } from "./hindiNumbers";

export const FOLLOWUPS_STORAGE_KEY = "asha.followups.v1";

export function isValidFollowUp(item: unknown): item is FollowUpAction {
  if (!item || typeof item !== "object") return false;
  const f = item as Record<string, unknown>;
  return (
    typeof f.id === "string" &&
    typeof f.household_id === "string" &&
    typeof f.title === "string" &&
    (f.status === "pending" ||
      f.status === "completed" ||
      f.status === "not_completed")
  );
}

function readFollowUpsRaw(): FollowUpAction[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(FOLLOWUPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidFollowUp);
  } catch {
    return [];
  }
}

function writeFollowUpsRaw(items: FollowUpAction[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(FOLLOWUPS_STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function listFollowUps(householdId?: string): FollowUpAction[] {
  const all = readFollowUpsRaw();
  const filtered = householdId
    ? all.filter((f) => f.household_id === householdId)
    : all;
  return [...filtered].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function getPendingFollowUps(householdId: string): FollowUpAction[] {
  return listFollowUps(householdId).filter((f) => f.status === "pending");
}

export function createFollowUp(input: {
  household_id: string;
  visit_id?: string;
  title: string;
  fieldRef?: FieldKey;
  due_date?: string;
  due_date_raw?: string;
  date_ambiguous?: boolean;
  note?: string;
  kind?: "hbnc";
  hbnc_day?: number;
}): FollowUpAction {
  const now = new Date().toISOString();
  const trimmedTitle = input.title.trim();
  const all = readFollowUpsRaw();

  // Prevent duplicate pending follow-ups for the same household, title, and due_date
  const duplicate = all.find(
    (f) =>
      f.status === "pending" &&
      f.household_id === input.household_id &&
      f.title.toLowerCase() === trimmedTitle.toLowerCase() &&
      (f.due_date ?? "") === (input.due_date ?? "")
  );
  if (duplicate) {
    return duplicate;
  }

  const action: FollowUpAction = {
    id: createRecordId(),
    household_id: input.household_id,
    visit_id: input.visit_id,
    title: trimmedTitle,
    fieldRef: input.fieldRef,
    due_date: input.due_date,
    due_date_raw: input.due_date_raw,
    date_ambiguous: input.date_ambiguous ?? false,
    status: "pending",
    note: input.note,
    ...(input.kind ? { kind: input.kind, hbnc_day: input.hbnc_day } : {}),
    created_at: now,
    updated_at: now,
  };
  writeFollowUpsRaw([action, ...all]);
  return action;
}

export function updateFollowUpStatus(
  id: string,
  status: FollowUpStatus,
  note?: string,
  closedByVisitId?: string
): FollowUpAction | null {
  const all = readFollowUpsRaw();
  const idx = all.findIndex((f) => f.id === id);
  if (idx === -1) return null;

  const updated: FollowUpAction = {
    ...all[idx],
    status,
    note: note ?? all[idx].note,
    closed_by_visit_id: closedByVisitId ?? all[idx].closed_by_visit_id,
    updated_at: new Date().toISOString(),
  };
  all[idx] = updated;
  writeFollowUpsRaw(all);
  return updated;
}

export interface ParsedFollowUp {
  title: string;
  due_date?: string;
  due_date_raw?: string;
  date_ambiguous: boolean;
  clarification_question?: string;
}

/**
 * Parse a spoken or typed follow-up action.
 * Resolves clear dates (kal, parso, agle hafte, N din baad, DD/MM/YYYY, YYYY-MM-DD).
 * Never silently guesses ambiguous phrases (e.g. "baad mein", "agle mahine", "kuch din baad").
 */
export function parseFollowUpFromSpeech(
  utterance: string,
  now: Date = new Date()
): ParsedFollowUp {
  const orig = utterance.trim();
  const norm = convertDevanagariDigits(orig.toLowerCase());
  const base = todayISO(now);

  // 1. Explicit ISO YYYY-MM-DD
  const isoM = /\b(\d{4}-\d{2}-\d{2})\b/.exec(norm);
  if (isoM) {
    return {
      title: orig,
      due_date: isoM[1],
      due_date_raw: isoM[1],
      date_ambiguous: false,
    };
  }

  // 2. Explicit DD/MM/YYYY or DD-MM-YYYY
  const dmyM = /\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})\b/.exec(norm);
  if (dmyM) {
    const iso = `${dmyM[3]}-${dmyM[2].padStart(2, "0")}-${dmyM[1].padStart(2, "0")}`;
    return {
      title: orig,
      due_date: iso,
      due_date_raw: dmyM[0],
      date_ambiguous: false,
    };
  }

  // 3. Unambiguous relative phrases
  if (/\b(?:agle\s+hafte|next\s+week)\b|अगले\s+हफ्ते/i.test(norm)) {
    return {
      title: orig,
      due_date: addDaysISO(base, 7),
      due_date_raw: "agle hafte",
      date_ambiguous: false,
    };
  }

  const daysM = /\b(\d+|[a-z]+)\s*(?:din|days?|दिन)\s*(?:baad|बाद)\b/i.exec(norm);
  if (daysM) {
    const n = parseHindiNumber(daysM[1]);
    if (n !== null && n > 0 && n <= 365) {
      return {
        title: orig,
        due_date: addDaysISO(base, Math.round(n)),
        due_date_raw: daysM[0],
        date_ambiguous: false,
      };
    }
  }

  if (/\b(parso|परसों)\b/i.test(norm)) {
    return {
      title: orig,
      due_date: addDaysISO(base, 2),
      due_date_raw: "parso",
      date_ambiguous: false,
    };
  }

  if (/\b(kal|कल|tomorrow)\b/i.test(norm)) {
    return {
      title: orig,
      due_date: addDaysISO(base, 1),
      due_date_raw: "kal",
      date_ambiguous: false,
    };
  }

  // 4. Ambiguous date phrases — NEVER silently assume!
  const ambiguousM =
    /\b(?:agle\s+mahine|next\s+month|kuch\s+din\s+baad|thodi\s+der\s+baad|baad\s+mein|soon|later|mahine\s+ke\s+baad|agle\s+somwar|next\s+monday)\b|अगले\s+महीने|कुछ\s+दिन\s+बाद|बाद\s+में/i.exec(
      norm
    );
  if (ambiguousM) {
    return {
      title: orig,
      due_date: undefined,
      due_date_raw: ambiguousM[0],
      date_ambiguous: true,
      clarification_question: `Date "${ambiguousM[0]}" clear nahi hai — pakki taareekh chunein (exact date required).`,
    };
  }

  // 5. No date mentioned at all — also flag for explicit date selection if user wants one
  return {
    title: orig,
    due_date: undefined,
    date_ambiguous: true,
    clarification_question:
      "Follow-up ki pakki taareekh batayein (ya date picker se chunein).",
  };
}

