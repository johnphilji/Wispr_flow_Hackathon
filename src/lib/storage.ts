/**
 * storage.ts – Confirmed ASHA visit records, kept in the local store (see db/localStore.ts).
 *
 * Writes throw StorageWriteError instead of failing quietly. Wrap several writes that belong
 * together in transact(), and await it to know they are on the device.
 */

import { newId } from "./ids";
import { LEGACY_KEYS, readAll, StorageWriteError, writeAll } from "./db/localStore";
import type { InputMode, VisitDraft, VisitRecord } from "./types";

export { StorageWriteError };
export const RECORDS_STORAGE_KEY = LEGACY_KEYS.visit;

const VALID_INPUT_MODES: ReadonlySet<InputMode> = new Set<InputMode>([
  "microphone",
  "microphone_edited",
  "typed",
  "simulated",
]);

export const createRecordId = newId;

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

const readRawList = (): VisitRecord[] => readAll("visit", isValidRecord);
const writeRawList = (records: VisitRecord[]): void => writeAll("visit", records);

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
 * Save a new VisitDraft (or VisitRecord) to the local store and return the saved VisitRecord.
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
  writeRawList([record, ...existing]);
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
