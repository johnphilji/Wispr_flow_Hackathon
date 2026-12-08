/**
 * storage.ts – localStorage persistence for confirmed ASHA visit records.
 *
 * - Key: "asha.records.v1"
 * - All operations wrapped in try/catch (safe when storage is full/disabled/SSR).
 * - Validates records on load and skips corrupted entries without crashing.
 * - Generates IDs via crypto.randomUUID() with timestamp fallback.
 */

import type { InputMode, VisitDraft, VisitRecord } from "./types";

export const RECORDS_STORAGE_KEY = "asha.records.v1";

/** Thrown when a confirmed record could not be written (storage full, disabled, private mode). */
export class StorageWriteError extends Error {
  constructor(message = "Could not save to device storage") {
    super(message);
    this.name = "StorageWriteError";
  }
}

const VALID_INPUT_MODES: ReadonlySet<InputMode> = new Set<InputMode>([
  "microphone",
  "microphone_edited",
  "typed",
  "simulated",
]);

export function createRecordId(): string {
  try {
    if (
      typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
    ) {
      return crypto.randomUUID();
    }
  } catch {
    // Fallback below
  }
  return `rec-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export function isValidRecord(item: unknown): item is VisitRecord {
  if (!item || typeof item !== "object") return false;
  const r = item as Record<string, unknown>;
  if (typeof r.id !== "string" || !r.id.trim()) return false;
  if (typeof r.created_at !== "string" || !r.created_at.trim()) return false;
  if (
    typeof r.input_mode !== "string" ||
    !VALID_INPUT_MODES.has(r.input_mode as InputMode)
  ) {
    return false;
  }
  return true;
}

function readRawList(): VisitRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRecord);
  } catch {
    return [];
  }
}

function writeRawList(records: VisitRecord[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}

/** List all valid records sorted newest first. */
export function listRecords(): VisitRecord[] {
  const items = readRawList();
  return [...items].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Get a single record by ID, or null if not found. */
export function getRecord(id: string): VisitRecord | null {
  if (!id) return null;
  const items = readRawList();
  return items.find((r) => r.id === id) ?? null;
}

/**
 * Save a new VisitDraft (or VisitRecord) to localStorage and return the saved VisitRecord.
 * Throws StorageWriteError if the write fails, so the caller never reports a lost visit as saved.
 */
export function saveRecord(input: VisitDraft | VisitRecord): VisitRecord {
  const now = new Date().toISOString();
  let record: VisitRecord;

  if ("id" in input && typeof input.id === "string") {
    record = {
      ...input,
      updated_at: now,
      confirmed: true,
    };
  } else {
    const draft = input as VisitDraft;
    record = {
      id: createRecordId(),
      created_at: now,
      updated_at: now,
      input_mode: draft.input_mode,
      lang: draft.lang,
      household_id: draft.household_id,
      correction_history: draft.correction_history,
      history: draft.history,
      corrections: draft.corrections,
      values: { ...draft.values },
      meta: { ...draft.meta },
      beneficiary_name: draft.values.woman_name,
      visit_date: draft.values.visit_date,
      pregnancy_month: draft.values.pregnancy_month,
      next_visit_date: draft.values.next_visit,
      raw_narration: draft.transcript,
      confirmed: true,
    };
  }

  const existing = readRawList().filter((r) => r.id !== record.id);
  if (!writeRawList([record, ...existing])) {
    throw new StorageWriteError();
  }
  return record;
}

/** Update an existing record by ID. Returns the updated record or null if not found. */
export function updateRecord(
  id: string,
  patch: Partial<VisitRecord>
): VisitRecord | null {
  const items = readRawList();
  const idx = items.findIndex((r) => r.id === id);
  if (idx === -1) return null;

  const updated: VisitRecord = {
    ...items[idx],
    ...patch,
    id: items[idx].id,
    updated_at: new Date().toISOString(),
  };
  items[idx] = updated;
  writeRawList(items);
  return updated;
}

/** Delete a record by ID. Returns true if a record was removed. */
export function deleteRecord(id: string): boolean {
  const items = readRawList();
  const filtered = items.filter((r) => r.id !== id);
  if (filtered.length === items.length) return false;
  writeRawList(filtered);
  return true;
}
