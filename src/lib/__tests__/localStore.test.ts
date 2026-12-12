/** IndexedDB store: migration, atomic saves, restart, two tabs, quota failures, demo isolation. */

import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { installMockStorage } from "./testStorage";
import {
  closeLocalStoreForTests,
  getDb,
  initLocalStore,
  LEGACY_KEYS,
  readAll,
  StorageWriteError,
  subscribeWriteFailures,
  transact,
  wipeLocalData,
} from "../db/localStore";
import { AshaDatabase } from "../db/schema";
import { deleteRecord, isValidRecord, listRecords, saveRecord, updateRecord } from "../storage";
import { findOrCreateHousehold, isValidHousehold, listHouseholds } from "../households";
import { createFollowUp, isValidFollowUp, listFollowUps } from "../followups";
import { resetDemoData, seedDemoDataIfNeeded } from "../demo-seed";
import { isUuid, newId, stableId } from "../ids";
import type { VisitRecord } from "../types";

const validators = { household: isValidHousehold, visit: isValidRecord, followup: isValidFollowUp };
const open = () => initLocalStore(validators);
async function restart() {
  await closeLocalStoreForTests();
  return open();
}

const visit = (over: Partial<VisitRecord> = {}): VisitRecord => ({
  id: newId(),
  created_at: "2026-12-01T10:00:00.000Z",
  updated_at: "2026-12-01T10:00:00.000Z",
  input_mode: "typed",
  ...over,
});

beforeEach(() => {
  installMockStorage();
});
afterEach(async () => {
  vi.restoreAllMocks();
  await closeLocalStoreForTests();
  await new AshaDatabase().delete();
});

describe("ids", () => {
  test("new ids are UUIDs even without crypto.randomUUID (plain http on a phone)", () => {
    expect(isUuid(newId())).toBe(true);
    vi.stubGlobal("crypto", { getRandomValues: (b: Uint8Array) => b.fill(7) });
    expect(isUuid(newId())).toBe(true);
    vi.unstubAllGlobals();
  });

  test("old ids map to one fixed UUID each; UUIDs and demo ids are left alone", () => {
    expect(isUuid(stableId("rec-abc-1"))).toBe(true);
    expect(stableId("rec-abc-1")).toBe(stableId("rec-abc-1"));
    const many = new Set(Array.from({ length: 2000 }, (_, i) => stableId(`rec-m1-${i}`)));
    expect(many.size).toBe(2000);
    const uuid = newId();
    expect(stableId(uuid)).toBe(uuid);
    expect(stableId("demo-hh-1")).toBe("demo-hh-1");
  });
});

describe("migration from localStorage", () => {
  function seedLegacy() {
    const home = {
      id: "rec-home-1",
      name: "Asha Patil",
      normalized_name: "asha patil",
      created_at: "2026-11-01T00:00:00Z",
      updated_at: "2026-11-01T00:00:00Z",
    };
    localStorage.setItem(LEGACY_KEYS.household, JSON.stringify([home]));
    localStorage.setItem(
      LEGACY_KEYS.visit,
      JSON.stringify([visit({ id: "rec-visit-1", household_id: "rec-home-1" }), { id: 5, odd: true }])
    );
    localStorage.setItem(
      LEGACY_KEYS.followup,
      JSON.stringify([
        {
          id: "rec-fu-1",
          household_id: "rec-home-1",
          visit_id: "rec-visit-1",
          title: "Vajan dekhna",
          status: "pending",
          created_at: "2026-11-01T00:00:00Z",
          updated_at: "2026-11-01T00:00:00Z",
        },
      ])
    );
  }

  test("moves everything, keeps links, queues it for upload and preserves broken items", async () => {
    seedLegacy();
    expect(await open()).toBe("ready");
    const [home] = listHouseholds();
    const [rec] = listRecords();
    const [fu] = listFollowUps();
    expect(isUuid(home.id) && isUuid(rec.id) && isUuid(fu.id)).toBe(true);
    expect(rec.household_id).toBe(home.id);
    expect(fu).toMatchObject({ household_id: home.id, visit_id: rec.id });

    const db = getDb()!;
    expect((await db.outbox.orderBy("seq").toArray()).map((e) => e.entity_type)).toEqual([
      "household",
      "visit",
      "followup",
    ]);
    const [bad] = await db.quarantine.toArray();
    expect(bad.raw).toContain('"odd":true');
  });

  test("running again adds nothing; the old copy goes only on the second start", async () => {
    seedLegacy();
    await open();
    expect(localStorage.getItem(LEGACY_KEYS.visit)).not.toBeNull();
    const before = await getDb()!.outbox.count();

    await restart();
    expect(listRecords()).toHaveLength(1);
    expect(await getDb()!.outbox.count()).toBe(before);
    expect(localStorage.getItem(LEGACY_KEYS.visit)).toBeNull();
    await restart();
    expect(listRecords()).toHaveLength(1);
  });

  test("the old copy is kept if a migrated record is missing from the new store", async () => {
    seedLegacy();
    await open();
    await getDb()!.visits.clear();
    await restart();
    expect(localStorage.getItem(LEGACY_KEYS.visit)).not.toBeNull();
  });

  test("an unreadable list is kept in quarantine, and the rest still migrates", async () => {
    seedLegacy();
    localStorage.setItem(LEGACY_KEYS.followup, "{broken");
    await open();
    expect(listRecords()).toHaveLength(1);
    expect((await getDb()!.quarantine.toArray()).some((q) => q.raw === "{broken")).toBe(true);
  });

  test("without IndexedDB the app keeps using localStorage; after migrating it reports an error", async () => {
    const idb = globalThis.indexedDB;
    vi.stubGlobal("indexedDB", undefined);
    seedLegacy();
    expect(await open()).toBe("legacy");
    expect(listRecords()).toHaveLength(1);
    await closeLocalStoreForTests();
    vi.stubGlobal("indexedDB", idb);
    await open();
    await closeLocalStoreForTests();

    vi.stubGlobal("indexedDB", undefined);
    await expect(open()).rejects.toThrow(); // never an empty register
    vi.unstubAllGlobals();
    globalThis.indexedDB = idb;
  });
});

describe("saving", () => {
  beforeEach(async () => {
    localStorage.setItem("asha.demo_seeded.v1", "1");
    await open();
  });

  test("a saved visit and its outbox entries survive a restart", async () => {
    const id = await transact(() => {
      const home = findOrCreateHousehold("Asha Patil");
      const rec = saveRecord(visit({ household_id: home.id }));
      createFollowUp({ household_id: home.id, visit_id: rec.id, title: "Agli visit" });
      return rec.id;
    });
    await restart();
    expect(listRecords().map((r) => r.id)).toEqual([id]);
    expect(listFollowUps()[0].visit_id).toBe(id);
    expect(await getDb()!.outbox.count()).toBe(3);
  });

  test("nothing is half saved when the code or the disk fails", async () => {
    await expect(
      transact(() => {
        saveRecord(visit());
        throw new Error("bug");
      })
    ).rejects.toThrow("bug");
    expect(listRecords()).toEqual([]);

    const spy = vi.spyOn(getDb()!.outbox, "add").mockImplementation((() => {
      throw new DOMException("full", "QuotaExceededError");
    }) as never);
    const save = transact(() => {
      const home = findOrCreateHousehold("Asha Patil");
      saveRecord(visit({ household_id: home.id }));
    });
    await expect(save).rejects.toThrow(StorageWriteError);
    spy.mockRestore();
    expect(listRecords()).toEqual([]);
    expect(listHouseholds()).toEqual([]);
    await restart();
    expect(listRecords()).toEqual([]);
  });

  test("a write nobody awaited still reports its failure", async () => {
    const failed = vi.fn();
    const stop = subscribeWriteFailures(failed);
    vi.spyOn(getDb()!.households, "put").mockImplementation((() => {
      throw new DOMException("full", "QuotaExceededError");
    }) as never);
    findOrCreateHousehold("Asha Patil");
    await transact(() => null).catch(() => {});
    await new Promise((r) => setTimeout(r, 5));
    stop();
    expect(failed).toHaveBeenCalled();
    expect(listHouseholds()).toEqual([]);
  });

  test("edits before the first upload stay one outbox entry; a sent entry is never replaced", async () => {
    const home = await transact(() => findOrCreateHousehold("Asha Patil"));
    const rec = await transact(() => saveRecord(visit({ household_id: home.id })));
    await transact(() => updateRecord(rec.id, { notes: "one" }));
    const db = getDb()!;
    let entries = await db.entriesFor("visit", rec.id);
    expect(entries).toHaveLength(1);
    expect((entries[0].payload as VisitRecord).notes).toBe("one");

    await db.outbox.update(entries[0].seq!, { status: "sent" });
    await transact(() => updateRecord(rec.id, { notes: "two" }));
    entries = await db.entriesFor("visit", rec.id);
    expect(entries.map((e) => (e.payload as VisitRecord).notes)).toEqual(["one", "two"]);
  });

  test("deleting: never uploaded simply goes, maybe uploaded leaves a tombstone", async () => {
    const home = await transact(() => findOrCreateHousehold("Asha Patil"));
    const a = await transact(() => saveRecord(visit({ household_id: home.id })));
    const b = await transact(() => saveRecord(visit({ household_id: home.id })));
    const db = getDb()!;
    await db.visits.update(b.id, { version: 3 });
    await transact(() => deleteRecord(a.id));
    await transact(() => deleteRecord(b.id));
    expect(listRecords()).toEqual([]);
    expect(await db.visits.get(a.id)).toBeUndefined();
    expect((await db.visits.get(b.id))!.deleted_at).not.toBeNull();
    expect((await db.entriesFor("visit", b.id))[0].operation).toBe("delete");
  });

  test("a change made in another tab is never overwritten unseen", async () => {
    const home = await transact(() => findOrCreateHousehold("Asha Patil"));
    const rec = await transact(() => saveRecord(visit({ household_id: home.id })));
    const otherTab = new AshaDatabase();
    const row = (await otherTab.visits.get(rec.id))!;
    await otherTab.visits.put({ ...row, rev: row.rev + 1, data: { ...row.data, notes: "other tab" } });
    otherTab.close();

    await expect(transact(() => updateRecord(rec.id, { notes: "this tab" }))).rejects.toThrow(
      StorageWriteError
    );
    expect(listRecords()[0].notes).toBe("other tab");
  });

  test("delete-all clears the outbox too", async () => {
    await transact(() => {
      const home = findOrCreateHousehold("Asha Patil");
      saveRecord(visit({ household_id: home.id }));
    });
    await wipeLocalData();
    expect(readAll("visit", isValidRecord)).toEqual([]);
    expect(await getDb()!.outbox.count()).toBe(0);
    await restart();
    expect(listRecords()).toEqual([]);
  });
});

test("demo households and simulated narrations never enter the outbox", async () => {
  await open();
  seedDemoDataIfNeeded();
  await transact(() => null);
  await resetDemoData();
  await transact(() => {
    saveRecord(visit({ household_id: "demo-hh-1" })); // typed, but on a demo household
    const replay = findOrCreateHousehold("Replay Wali", { isDemo: true });
    saveRecord(visit({ household_id: replay.id, input_mode: "simulated" }));
  });
  expect(listHouseholds().length).toBeGreaterThanOrEqual(4);
  expect(await getDb()!.outbox.count()).toBe(0);
  await restart();
  expect(await getDb()!.outbox.count()).toBe(0);
});
