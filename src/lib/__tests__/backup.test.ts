import { stableId } from "../ids";
/**
 * Backup & restore: round-trip, validation of untrusted files, merge rules, rollback.
 */

import { beforeEach, describe, expect, test } from "vitest";
import { installMockStorage } from "./testStorage";
import {
  BACKUP_FORMAT,
  CURRENT_SCHEMA_VERSION,
  SCHEMA_VERSION_KEY,
  backupFileName,
  createBackup,
  getBackupStatus,
  mergeById,
  parseBackup,
  restoreBackup,
  runMigrations,
  serializeBackup,
} from "../backup";
import { listRecords, RECORDS_STORAGE_KEY, saveRecord, StorageWriteError } from "../storage";
import { HOUSEHOLDS_STORAGE_KEY, findOrCreateHousehold, listHouseholds } from "../households";
import { FOLLOWUPS_STORAGE_KEY, createFollowUp, listFollowUps } from "../followups";
import { DEMO_SEEDED_KEY } from "../demo-seed";
import type { VisitDraft, VisitRecord } from "../types";

const draft: VisitDraft = {
  transcript: "Aaj Sunita ke ghar gayi, vajan 54 kilo.",
  input_mode: "microphone",
  lang: "hi",
  values: { woman_name: "Sunita", weight_kg: 54, visit_date: "2026-12-01" },
  meta: {
    woman_name: { status: "confirmed" },
    pregnancy_month: { status: "missing" },
    weight_kg: { status: "confirmed" },
    iron_given: { status: "missing" },
    hemoglobin: { status: "missing" },
    next_visit: { status: "missing" },
    blood_pressure: { status: "missing" },
    visit_date: { status: "confirmed" },
  },
};

function seedOneOfEach() {
  const h = findOrCreateHousehold("Sunita", { village: "Rampur" });
  const rec = saveRecord({ ...draft, household_id: h.id });
  const fu = createFollowUp({ household_id: h.id, title: "Hb test", due_date: "2026-12-10" });
  return { h, rec, fu };
}

describe("backup", () => {
  beforeEach(() => {
    installMockStorage();
  });

  test("round-trips all data through serialize/parse/restore on a fresh device", async () => {
    const { h, rec, fu } = seedOneOfEach();
    const text = serializeBackup(createBackup(new Date("2026-12-08T10:00:00")));

    installMockStorage(); // "new phone"
    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.skipped).toBe(0);
    expect(parsed.backup.counts).toEqual({ records: 1, households: 1, followups: 1 });

    const summary = await restoreBackup(parsed.backup, "merge");
    expect(summary.records).toEqual({ added: 1, updated: 0, total: 1 });
    expect(listRecords()[0].id).toBe(rec.id);
    expect(listHouseholds().map((x) => x.id)).toEqual([h.id]);
    expect(listFollowUps()[0].id).toBe(fu.id);
    // Restored devices are never re-seeded with demo data.
    expect(localStorage.getItem(DEMO_SEEDED_KEY)).toBe("1");
  });

  test("rejects non-JSON, foreign JSON and newer-version files", () => {
    expect(parseBackup("not json")).toEqual({ ok: false, error: "invalid_json" });
    expect(parseBackup(JSON.stringify({ hello: 1 }))).toEqual({ ok: false, error: "wrong_format" });
    expect(
      parseBackup(JSON.stringify({ format: BACKUP_FORMAT, schema_version: 999, data: {} }))
    ).toEqual({ ok: false, error: "newer_version" });
  });

  test("skips invalid entries instead of importing them", () => {
    const text = JSON.stringify({
      format: BACKUP_FORMAT,
      schema_version: 1,
      data: {
        records: [{ id: "ok", created_at: "2026-12-01T00:00:00Z", input_mode: "typed" }, { id: 5 }],
        households: [{ nope: true }],
        followups: "garbage",
      },
    });
    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.skipped).toBe(2);
    expect(parsed.backup.data.records.map((r) => r.id)).toEqual([stableId("ok")]);
  });

  test("merge keeps the newer copy of a record and local-only data", () => {
    const local = [
      { id: "a", updated_at: "2026-12-05T00:00:00Z", v: "local-new" },
      { id: "b", updated_at: "2026-12-01T00:00:00Z", v: "local-only" },
    ];
    const incoming = [
      { id: "a", updated_at: "2026-12-01T00:00:00Z", v: "file-old" },
      { id: "c", updated_at: "2026-12-02T00:00:00Z", v: "file-new" },
    ];
    const { merged, added, updated } = mergeById(local, incoming);
    expect(added).toBe(1);
    expect(updated).toBe(0);
    expect(merged.find((x) => x.id === "a")?.v).toBe("local-new");
    expect(merged.map((x) => x.id).sort()).toEqual(["a", "b", "c"]);
  });

  test("replace mode drops local data that is not in the file", async () => {
    seedOneOfEach();
    const empty = createBackup();
    empty.data = { records: [], households: [], followups: [] };
    await restoreBackup(empty, "replace");
    expect(listRecords()).toEqual([]);
    expect(listFollowUps()).toEqual([]);
  });

  test("rolls back every store if any write fails", async () => {
    seedOneOfEach();
    const before = {
      r: localStorage.getItem(RECORDS_STORAGE_KEY),
      h: localStorage.getItem(HOUSEHOLDS_STORAGE_KEY),
    };
    const backup = createBackup();
    backup.data.records = [];
    // Re-install storage with the same contents but follow-up writes failing.
    const snapshot = new Map([
      [RECORDS_STORAGE_KEY, before.r!],
      [HOUSEHOLDS_STORAGE_KEY, before.h!],
    ]);
    const store = installMockStorage({ failWritesFor: [FOLLOWUPS_STORAGE_KEY] });
    snapshot.forEach((v, k) => store.set(k, v));

    await expect(restoreBackup(backup, "replace")).rejects.toThrow(StorageWriteError);
    expect(localStorage.getItem(RECORDS_STORAGE_KEY)).toBe(before.r);
    expect(localStorage.getItem(HOUSEHOLDS_STORAGE_KEY)).toBe(before.h);
  });

  test("backup reminder counts only real (non-demo) visits changed since the last backup", () => {
    const mk = (id: string, updated: string, mode: VisitRecord["input_mode"]): VisitRecord => ({
      id,
      created_at: updated,
      updated_at: updated,
      input_mode: mode,
    });
    const records = [
      mk("1", "2026-12-01T00:00:00Z", "microphone"),
      mk("2", "2026-12-07T00:00:00Z", "typed"),
      mk("3", "2026-12-07T00:00:00Z", "simulated"),
    ];
    const now = new Date("2026-12-08T12:00:00Z");
    expect(getBackupStatus(records, null, now)).toMatchObject({ unbackedCount: 2, remind: true });
    const recent = getBackupStatus(records, "2026-12-06T00:00:00Z", now);
    expect(recent).toMatchObject({ unbackedCount: 1, remind: false, daysSinceBackup: 2 });
    const old = getBackupStatus(records, "2026-11-20T00:00:00Z", now);
    expect(old.remind).toBe(true);
    expect(getBackupStatus([records[2]], null, now).remind).toBe(false);
  });

  test("file name uses the local calendar date", () => {
    expect(backupFileName(new Date(2026, 11, 8, 23, 59))).toBe("asha-saathi-backup-2026-12-08.json");
  });

  test("runMigrations stamps the current schema version", () => {
    expect(runMigrations()).toBe(CURRENT_SCHEMA_VERSION);
    expect(localStorage.getItem(SCHEMA_VERSION_KEY)).toBe(String(CURRENT_SCHEMA_VERSION));
  });
});
