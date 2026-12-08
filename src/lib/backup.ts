/**
 * backup.ts – Device backup & restore for ASHA Saathi.
 *
 * Every visit lives only in this browser's localStorage. If the phone is lost, reset or the
 * browser data is cleared, the register is gone. A backup file (JSON) the worker can keep in
 * Downloads, WhatsApp-to-self or Drive is the only zero-backend protection against that.
 *
 * - `createBackup()` snapshots records, households and follow-ups with a schema version.
 * - `parseBackup()` validates untrusted file text item-by-item and never throws.
 * - `restoreBackup()` merges by id (newer `updated_at` wins) or replaces everything, and
 *   rolls back all three stores if any write fails.
 */

import type { FollowUpAction, HouseholdProfile, VisitRecord } from "./types";
import { isValidRecord, RECORDS_STORAGE_KEY, StorageWriteError } from "./storage";
import { HOUSEHOLDS_STORAGE_KEY, isValidHousehold } from "./households";
import { FOLLOWUPS_STORAGE_KEY, isValidFollowUp } from "./followups";
import { DEMO_SEEDED_KEY } from "./demo-seed";
import { toLocalISO } from "./dates";

export const BACKUP_FORMAT = "asha-saathi-backup";
export const BACKUP_SCHEMA_VERSION = 1;
export const LAST_BACKUP_KEY = "asha.last_backup.v1";
export const SCHEMA_VERSION_KEY = "asha.schema_version";
export const CURRENT_SCHEMA_VERSION = 1;
/** Remind the worker to back up when unsaved work is older than this. */
export const BACKUP_REMINDER_DAYS = 7;

export interface BackupData {
  records: VisitRecord[];
  households: HouseholdProfile[];
  followups: FollowUpAction[];
}

export interface AshaBackup {
  format: typeof BACKUP_FORMAT;
  schema_version: number;
  exported_at: string;
  counts: { records: number; households: number; followups: number };
  data: BackupData;
}

export type ParseBackupResult =
  | { ok: true; backup: AshaBackup; skipped: number }
  | { ok: false; error: "invalid_json" | "wrong_format" | "newer_version" };

export interface RestoreSummary {
  records: { added: number; updated: number; total: number };
  households: { added: number; updated: number; total: number };
  followups: { added: number; updated: number; total: number };
}

function readArray(key: string): unknown[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Snapshot all local data into a versioned backup object. */
export function createBackup(now: Date = new Date()): AshaBackup {
  const data: BackupData = {
    records: readArray(RECORDS_STORAGE_KEY).filter(isValidRecord),
    households: readArray(HOUSEHOLDS_STORAGE_KEY).filter(isValidHousehold),
    followups: readArray(FOLLOWUPS_STORAGE_KEY).filter(isValidFollowUp),
  };
  return {
    format: BACKUP_FORMAT,
    schema_version: BACKUP_SCHEMA_VERSION,
    exported_at: now.toISOString(),
    counts: {
      records: data.records.length,
      households: data.households.length,
      followups: data.followups.length,
    },
    data,
  };
}

export function serializeBackup(backup: AshaBackup): string {
  return JSON.stringify(backup, null, 2);
}

export function backupFileName(now: Date = new Date()): string {
  return `asha-saathi-backup-${toLocalISO(now)}.json`;
}

/** Validate untrusted backup text. Invalid items are skipped and counted, never imported. */
export function parseBackup(text: string): ParseBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "invalid_json" };
  }
  if (!parsed || typeof parsed !== "object") return { ok: false, error: "wrong_format" };
  const obj = parsed as Record<string, unknown>;
  if (obj.format !== BACKUP_FORMAT || typeof obj.schema_version !== "number") {
    return { ok: false, error: "wrong_format" };
  }
  if (obj.schema_version > BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: "newer_version" };
  }
  const data = (obj.data ?? {}) as Record<string, unknown>;
  const rawRecords = Array.isArray(data.records) ? data.records : [];
  const rawHouseholds = Array.isArray(data.households) ? data.households : [];
  const rawFollowups = Array.isArray(data.followups) ? data.followups : [];

  const records = rawRecords.filter(isValidRecord);
  const households = rawHouseholds.filter(isValidHousehold);
  const followups = rawFollowups.filter(isValidFollowUp);
  const skipped =
    rawRecords.length - records.length +
    (rawHouseholds.length - households.length) +
    (rawFollowups.length - followups.length);

  return {
    ok: true,
    skipped,
    backup: {
      format: BACKUP_FORMAT,
      schema_version: obj.schema_version,
      exported_at: typeof obj.exported_at === "string" ? obj.exported_at : "",
      counts: {
        records: records.length,
        households: households.length,
        followups: followups.length,
      },
      data: { records, households, followups },
    },
  };
}

interface Stamped {
  id: string;
  updated_at?: string;
  created_at?: string;
}

function stamp(item: Stamped): string {
  return item.updated_at ?? item.created_at ?? "";
}

/** Merge two lists by id; the item with the newer updated_at wins (ties keep the local copy). */
export function mergeById<T extends Stamped>(
  local: T[],
  incoming: T[]
): { merged: T[]; added: number; updated: number } {
  const byId = new Map<string, T>(local.map((item) => [item.id, item]));
  let added = 0;
  let updated = 0;
  for (const item of incoming) {
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
      added++;
    } else if (stamp(item) > stamp(existing)) {
      byId.set(item.id, item);
      updated++;
    }
  }
  return { merged: Array.from(byId.values()), added, updated };
}

/**
 * Restore a parsed backup. "merge" keeps local data and adds/updates from the file;
 * "replace" makes the device match the file exactly. All-or-nothing: on any write failure
 * the previous contents are restored and StorageWriteError is thrown.
 */
export function restoreBackup(
  backup: AshaBackup,
  mode: "merge" | "replace" = "merge"
): RestoreSummary {
  const local: BackupData =
    mode === "replace" ? { records: [], households: [], followups: [] } : createBackup().data;

  const r = mergeById(local.records, backup.data.records);
  const h = mergeById(local.households, backup.data.households);
  const f = mergeById(local.followups, backup.data.followups);

  const writes: Array<[string, string]> = [
    [RECORDS_STORAGE_KEY, JSON.stringify(r.merged)],
    [HOUSEHOLDS_STORAGE_KEY, JSON.stringify(h.merged)],
    [FOLLOWUPS_STORAGE_KEY, JSON.stringify(f.merged)],
  ];
  const previous = writes.map(([key]) => [key, localStorage.getItem(key)] as const);
  try {
    for (const [key, value] of writes) localStorage.setItem(key, value);
    // A restored device must never be re-seeded with demo households.
    localStorage.setItem(DEMO_SEEDED_KEY, "1");
  } catch {
    for (const [key, value] of previous) {
      try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch {
        // Best effort rollback.
      }
    }
    throw new StorageWriteError("Could not restore backup to device storage");
  }

  return {
    records: { added: r.added, updated: r.updated, total: r.merged.length },
    households: { added: h.added, updated: h.updated, total: h.merged.length },
    followups: { added: f.added, updated: f.updated, total: f.merged.length },
  };
}

export function markBackupDone(now: Date = new Date()): void {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, now.toISOString());
  } catch {
    // Ignore – the reminder will simply show again.
  }
}

export function getLastBackupAt(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

/**
 * Number of real (non-demo) visit records changed since the last backup, and whether the
 * worker should be reminded (unbacked work exists and the last backup is old or missing).
 */
export function getBackupStatus(
  records: VisitRecord[],
  lastBackupAt: string | null,
  now: Date = new Date()
): { unbackedCount: number; remind: boolean; daysSinceBackup: number | null } {
  const real = records.filter((rec) => rec.input_mode !== "simulated");
  const unbacked = lastBackupAt
    ? real.filter((rec) => (rec.updated_at ?? rec.created_at) > lastBackupAt)
    : real;
  const daysSinceBackup = lastBackupAt
    ? Math.floor((now.getTime() - new Date(lastBackupAt).getTime()) / 86_400_000)
    : null;
  const remind =
    unbacked.length > 0 &&
    (daysSinceBackup === null || daysSinceBackup >= BACKUP_REMINDER_DAYS || unbacked.length >= 10);
  return { unbackedCount: unbacked.length, remind, daysSinceBackup };
}

/**
 * Forward-only schema migrations for local data. v1 is the first versioned schema, so this
 * only stamps the version; later versions add steps here keyed on the stored version.
 */
export function runMigrations(): number {
  if (typeof window === "undefined") return CURRENT_SCHEMA_VERSION;
  try {
    const stored = Number(localStorage.getItem(SCHEMA_VERSION_KEY) ?? "0");
    if (!Number.isFinite(stored) || stored < CURRENT_SCHEMA_VERSION) {
      localStorage.setItem(SCHEMA_VERSION_KEY, String(CURRENT_SCHEMA_VERSION));
    }
    return Math.max(stored, CURRENT_SCHEMA_VERSION);
  } catch {
    return CURRENT_SCHEMA_VERSION;
  }
}
