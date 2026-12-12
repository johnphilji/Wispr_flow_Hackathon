/**
 * backup.ts – Device backup & restore for ASHA Saathi.
 *
 * Until a visit is synced it lives only in this browser. If the phone is lost, reset or the
 * browser data is cleared, it is gone. A backup file (JSON) the worker can keep in Downloads,
 * WhatsApp-to-self or Drive protects against that without any account.
 *
 * - `createBackup()` snapshots records, households and follow-ups with a schema version.
 * - `parseBackup()` validates untrusted file text item-by-item and never throws.
 * - `restoreBackup()` merges by id (newer `updated_at` wins) or replaces everything, and
 *   rolls back all three stores if any write fails.
 */

import type {
  AshaWorkEntry,
  CommunityEventRecord,
  FollowUpAction,
  HouseholdProfile,
  MemberProfile,
  ReferralRecord,
  UniversalActivity,
  VisitRecord,
} from "./types";
import { isValidRecord } from "./storage";
import { isValidHousehold } from "./households";
import { isValidFollowUp } from "./followups";
import { isValidMember } from "./members";
import { isValidActivity } from "./activities";
import { isValidReferral } from "./referrals";
import { isValidCommunityEvent } from "./community";
import { isValidWorkEntry } from "./worklog";
import {
  readAll,
  readCompanionAll,
  transact,
  withStableIds,
  writeAll,
  writeCompanionAll,
} from "./db/localStore";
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
  members?: MemberProfile[];
  activities?: UniversalActivity[];
  referrals?: ReferralRecord[];
  community?: CommunityEventRecord[];
  worklog?: AshaWorkEntry[];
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

/** Snapshot all local data into a versioned backup object. */
export function createBackup(now: Date = new Date()): AshaBackup {
  const members = readCompanionAll("member", isValidMember);
  const activities = readCompanionAll("activity", isValidActivity);
  const referrals = readCompanionAll("referral", isValidReferral);
  const community = readCompanionAll("community", isValidCommunityEvent);
  const worklog = readCompanionAll("worklog", isValidWorkEntry);
  const data: BackupData = {
    records: readAll("visit", isValidRecord),
    households: readAll("household", isValidHousehold),
    followups: readAll("followup", isValidFollowUp),
    ...(members.length ? { members } : {}),
    ...(activities.length ? { activities } : {}),
    ...(referrals.length ? { referrals } : {}),
    ...(community.length ? { community } : {}),
    ...(worklog.length ? { worklog } : {}),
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

  const records = rawRecords.filter(isValidRecord).map((r) => withStableIds("visit", r));
  const households = rawHouseholds
    .filter(isValidHousehold)
    .map((h) => withStableIds("household", h));
  const followups = rawFollowups
    .filter(isValidFollowUp)
    .map((f) => withStableIds("followup", f));

  const members = (Array.isArray(data.members) ? data.members : []).filter(isValidMember);
  const activities = (Array.isArray(data.activities) ? data.activities : []).filter(isValidActivity);
  const referrals = (Array.isArray(data.referrals) ? data.referrals : []).filter(isValidReferral);
  const community = (Array.isArray(data.community) ? data.community : []).filter(isValidCommunityEvent);
  const worklog = (Array.isArray(data.worklog) ? data.worklog : []).filter(isValidWorkEntry);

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
      data: {
        records,
        households,
        followups,
        ...(members.length ? { members } : {}),
        ...(activities.length ? { activities } : {}),
        ...(referrals.length ? { referrals } : {}),
        ...(community.length ? { community } : {}),
        ...(worklog.length ? { worklog } : {}),
      },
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
 * the previous contents are kept and the promise rejects.
 */
export function restoreBackup(
  backup: AshaBackup,
  mode: "merge" | "replace" = "merge"
): Promise<RestoreSummary> {
  return transact(() => restoreNow(backup, mode));
}

function restoreNow(backup: AshaBackup, mode: "merge" | "replace"): RestoreSummary {
  const local: BackupData =
    mode === "replace"
      ? {
          records: [],
          households: [],
          followups: [],
          members: [],
          activities: [],
          referrals: [],
          community: [],
          worklog: [],
        }
      : createBackup().data;

  const r = mergeById(local.records, backup.data.records);
  const h = mergeById(local.households, backup.data.households);
  const f = mergeById(local.followups, backup.data.followups);

  writeAll("household", h.merged);
  writeAll("visit", r.merged);
  writeAll("followup", f.merged);

  if (mode === "replace" || backup.data.members?.length) {
    writeCompanionAll("member", mergeById(local.members ?? [], backup.data.members ?? []).merged);
  }
  if (mode === "replace" || backup.data.activities?.length) {
    writeCompanionAll("activity", mergeById(local.activities ?? [], backup.data.activities ?? []).merged);
  }
  if (mode === "replace" || backup.data.referrals?.length) {
    writeCompanionAll("referral", mergeById(local.referrals ?? [], backup.data.referrals ?? []).merged);
  }
  if (mode === "replace" || backup.data.community?.length) {
    writeCompanionAll("community", mergeById(local.community ?? [], backup.data.community ?? []).merged);
  }
  if (mode === "replace" || backup.data.worklog?.length) {
    writeCompanionAll("worklog", mergeById(local.worklog ?? [], backup.data.worklog ?? []).merged);
  }

  // A restored device must never be re-seeded with demo households.
  localStorage.setItem(DEMO_SEEDED_KEY, "1");

  return {
    records: { added: r.added, updated: r.updated, total: r.merged.length },
    households: { added: h.added, updated: h.updated, total: h.merged.length },
    followups: { added: f.added, updated: f.updated, total: f.merged.length },
  };
}

/** What "merge" would do, without writing anything. */
export function previewMerge(backup: AshaBackup): { added: number; updated: number } {
  const local = createBackup().data;
  const parts = [
    mergeById(local.records, backup.data.records),
    mergeById(local.households, backup.data.households),
    mergeById(local.followups, backup.data.followups),
  ];
  return {
    added: parts.reduce((n, p) => n + p.added, 0),
    updated: parts.reduce((n, p) => n + p.updated, 0),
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
