/** Sync engine against the real SQL migration: offline, lost replies, restarts, conflicts, access. */

import { readFileSync } from "fs";
import "fake-indexeddb/auto";
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { installMockStorage } from "./testStorage";
import {
  afterExternalChange,
  closeLocalStoreForTests,
  getDb,
  initLocalStore,
  syncStatusOf,
  transact,
} from "../db/localStore";
import { AshaDatabase } from "../db/schema";
import { deleteRecord, isValidRecord, listRecords, saveRecord, updateRecord } from "../storage";
import { findOrCreateHousehold, isValidHousehold, listHouseholds } from "../households";
import { createFollowUp, isValidFollowUp, listFollowUps } from "../followups";
import {
  BACKOFF_MAX_MS,
  backoffMs,
  claimDevice,
  clearBackoff,
  readCounts,
  resolveConflict,
  runSync,
  sameData,
} from "../sync/engine";
import { newId } from "../ids";
import { createCloud, WORKER_A, WORKER_B } from "@/test/pgRemote";
import type { VisitRecord } from "../types";

type Cloud = Awaited<ReturnType<typeof createCloud>>;
let cloud: Cloud;

const open = () =>
  initLocalStore({ household: isValidHousehold, visit: isValidRecord, followup: isValidFollowUp });

const newVisit = (household_id: string, notes = ""): VisitRecord => ({
  id: newId(),
  created_at: "2026-12-12T10:00:00.000Z",
  updated_at: "2026-12-12T10:00:00.000Z",
  input_mode: "typed",
  household_id,
  notes,
});
/** Saves a household, a visit and a follow-up, as the visit screen does. */
const saveVisitFor = (name: string) =>
  transact(() => {
    const home = findOrCreateHousehold(name, { isDemo: false });
    const rec = saveRecord(newVisit(home.id));
    createFollowUp({ household_id: home.id, visit_id: rec.id, title: "Agli visit" });
    return { home: home.id, visit: rec.id };
  });
async function sync(remote: Parameters<typeof runSync>[1]) {
  const outcome = await runSync(getDb()!, remote);
  await afterExternalChange();
  return outcome;
}
/** Another device of the same worker changes a record directly in the cloud. */
async function otherDevice(id: string, notes: string) {
  const [row] = await cloud.as<{ version: number; data: VisitRecord }>(
    WORKER_A,
    "select version, data from public.visits where id = $1",
    [id]
  );
  await cloud.remoteFor(WORKER_A).remote.push([
    {
      entity_type: "visit",
      entity_id: id,
      operation: "upsert",
      idempotency_key: newId(),
      base_version: row.version,
      data: { ...row.data, notes },
    },
  ]);
}

beforeAll(async () => {
  cloud = await createCloud();
}, 60_000);
beforeEach(async () => {
  installMockStorage();
  localStorage.setItem("asha.demo_seeded.v1", "1");
  await cloud.pg.exec(
    "truncate public.audit_logs, public.sync_events, public.followups, public.visits, public.worker_assignments, public.households, public.community_events, public.worklog_entries cascade"
  );
  await open();
});
afterEach(async () => {
  await closeLocalStoreForTests();
  await new AshaDatabase().delete();
});

describe("delivery", () => {
  test("offline keeps everything pending; reconnecting delivers each record once", async () => {
    const { remote, net } = cloud.remoteFor(WORKER_A);
    net.offline = true;
    const ids = await saveVisitFor("Asha Patil");
    expect(await sync(remote)).toBe("network");
    expect((await readCounts(getDb()!)).pending).toBe(3);
    expect(syncStatusOf("visit", ids.visit)).toBe("pending");
    expect(await cloud.count("public.visits")).toBe(0);

    net.offline = false;
    await clearBackoff(getDb()!);
    expect(await sync(remote)).toBe("ok");
    expect((await readCounts(getDb()!)).pending).toBe(0);
    expect(syncStatusOf("visit", ids.visit)).toBe("synced");
    expect([
      await cloud.count("public.households"),
      await cloud.count("public.visits"),
      await cloud.count("public.followups"),
    ]).toEqual([1, 1, 1]);
  });

  test("the reply is lost and the app closes: the retry creates no duplicate and loses no edit", async () => {
    const { remote, net } = cloud.remoteFor(WORKER_A);
    const ids = await saveVisitFor("Asha Patil");
    net.loseReplies = 1;
    expect(await sync(remote)).toBe("network");
    expect(await cloud.count("public.visits")).toBe(1); // applied, but unknown to the phone
    expect((await readCounts(getDb()!)).pending).toBe(3);

    await closeLocalStoreForTests(); // app killed
    await open();
    await transact(() => updateRecord(ids.visit, { notes: "edited later" }));
    await clearBackoff(getDb()!);
    expect(await sync(remote)).toBe("ok");
    expect(await cloud.count("public.visits")).toBe(1);
    const [row] = await cloud.as<{ version: number; data: VisitRecord }>(
      WORKER_A,
      "select version, data from public.visits"
    );
    expect(row.version).toBe(2);
    expect(row.data.notes).toBe("edited later");
    expect((await readCounts(getDb()!)).pending).toBe(0);
    expect(await cloud.count("public.audit_logs")).toBe(4);
  });

  test("waits between retries, and an expired login keeps the queue untouched", async () => {
    const { remote, net } = cloud.remoteFor(WORKER_A);
    net.offline = true;
    await saveVisitFor("Asha Patil");
    await sync(remote);
    net.offline = false;
    await sync(remote);
    expect(await cloud.count("public.visits")).toBe(0); // backoff not over yet

    await clearBackoff(getDb()!);
    net.sessionExpired = true;
    expect(await sync(remote)).toBe("auth");
    expect((await readCounts(getDb()!)).pending).toBe(3);
    net.sessionExpired = false; // signed in again
    expect(await sync(remote)).toBe("ok");
    expect(await cloud.count("public.visits")).toBe(1);

    expect(backoffMs(1, 1)).toBe(5000);
    expect(backoffMs(3, 1)).toBe(20_000);
    expect(backoffMs(50, 1)).toBe(BACKOFF_MAX_MS);
  });

  test("a change the cloud refuses stays on the phone as failed and can be sent again", async () => {
    const { remote } = cloud.remoteFor(WORKER_A);
    const { home } = await saveVisitFor("Asha Patil");
    const bad = await transact(() => saveRecord({ ...newVisit(home), id: "not-a-uuid" }));
    expect(await sync(remote)).toBe("ok");
    expect(syncStatusOf("visit", bad.id)).toBe("failed");
    expect(listRecords()).toHaveLength(2);
    expect(await cloud.count("public.visits")).toBe(1);
    await clearBackoff(getDb()!, true);
    expect((await readCounts(getDb()!)).pending).toBe(1);
  });

  test("more than one batch arrives complete", async () => {
    const { remote } = cloud.remoteFor(WORKER_A);
    const { home } = await saveVisitFor("Asha Patil");
    await transact(() => {
      for (let i = 0; i < 60; i++) saveRecord(newVisit(home, `n${i}`));
    });
    expect(await sync(remote)).toBe("ok");
    expect(await cloud.count("public.visits")).toBe(61);
  });
});

describe("two devices", () => {
  test("a new phone receives the worker's register, across pages", async () => {
    const { remote } = cloud.remoteFor(WORKER_A);
    await saveVisitFor("Asha Patil");
    await saveVisitFor("Meena Rao");
    await sync(remote);
    await closeLocalStoreForTests();
    await new AshaDatabase().delete();

    await open();
    expect(listRecords()).toEqual([]);
    expect(await sync(remote)).toBe("ok");
    expect(listHouseholds().map((h) => h.name).sort()).toEqual(["Asha Patil", "Meena Rao"]);
    expect(listRecords()).toHaveLength(2);
    expect(listFollowUps()).toHaveLength(2);
    expect((await readCounts(getDb()!)).pending).toBe(0);
  });

  test("a change from elsewhere arrives when there is nothing unsent here", async () => {
    const { remote } = cloud.remoteFor(WORKER_A);
    const { visit } = await saveVisitFor("Asha Patil");
    await sync(remote);
    await otherDevice(visit, "from tablet");
    await sync(remote);
    expect(listRecords()[0].notes).toBe("from tablet");
  });

  for (const keep of ["mine", "theirs"] as const) {
    test(`both changed the same visit: nothing is overwritten until the worker keeps ${keep}`, async () => {
      const { remote } = cloud.remoteFor(WORKER_A);
      const { visit } = await saveVisitFor("Asha Patil");
      await sync(remote);
      await otherDevice(visit, "from tablet");
      await transact(() => updateRecord(visit, { notes: "from phone" }));
      await sync(remote);

      const [conflict] = (await readCounts(getDb()!)).conflicts;
      expect((conflict.local as VisitRecord).notes).toBe("from phone");
      expect((conflict.server as VisitRecord).notes).toBe("from tablet");
      expect(listRecords()[0].notes).toBe("from phone");
      expect(syncStatusOf("visit", visit)).toBe("conflict");
      await sync(remote); // still unresolved: nothing is sent
      const notesInCloud = async () =>
        (await cloud.as<{ n: string }>(WORKER_A, "select data->>'notes' as n from public.visits"))[0].n;
      expect(await notesInCloud()).toBe("from tablet");

      await resolveConflict(getDb()!, conflict, keep);
      await sync(remote);
      const expected = keep === "mine" ? "from phone" : "from tablet";
      expect(await notesInCloud()).toBe(expected);
      expect(listRecords()[0].notes).toBe(expected);
      expect(syncStatusOf("visit", visit)).toBe("synced");
      expect((await readCounts(getDb()!)).conflicts).toEqual([]);
      const [kept] = await getDb()!.conflicts.toArray();
      expect(kept).toMatchObject({ resolution: keep });
      expect((kept.local as VisitRecord).notes).toBe("from phone");
    });
  }

  test("deleted here, changed there: asks instead of deleting", async () => {
    const { remote } = cloud.remoteFor(WORKER_A);
    const { visit } = await saveVisitFor("Asha Patil");
    await sync(remote);
    await otherDevice(visit, "important");
    await transact(() => deleteRecord(visit));
    await sync(remote);
    const [conflict] = (await readCounts(getDb()!)).conflicts;
    expect(conflict.local).toBeNull();
    await resolveConflict(getDb()!, conflict, "theirs");
    await afterExternalChange();
    expect(listRecords()[0].notes).toBe("important");
  });

  test("an ordinary delete becomes a tombstone that reaches other phones", async () => {
    const { remote } = cloud.remoteFor(WORKER_A);
    const { visit } = await saveVisitFor("Asha Patil");
    await sync(remote);
    await transact(() => deleteRecord(visit));
    await sync(remote);
    expect((await readCounts(getDb()!)).pending).toBe(0);
    const [row] = await cloud.as<{ d: string | null }>(WORKER_A, "select deleted_at as d from public.visits");
    expect(row.d).not.toBeNull();
    await sync(remote);
    expect(listRecords()).toEqual([]);
  });
});

describe("access", () => {
  test("another worker and anonymous callers see and change nothing", async () => {
    const { remote } = cloud.remoteFor(WORKER_A);
    const ids = await saveVisitFor("Asha Patil");
    await sync(remote);

    for (const table of ["households", "visits", "followups", "audit_logs", "sync_events", "worker_assignments"]) {
      expect(await cloud.as(WORKER_B, `select * from public.${table}`)).toEqual([]);
      await expect(cloud.as("anon", `select * from public.${table}`)).rejects.toThrow(/permission denied/);
    }
    await expect(cloud.as("anon", "select public.sync_pull(0)")).rejects.toThrow(/permission denied/);
    await expect(cloud.as("anon", "select public.sync_push('[]')")).rejects.toThrow(/permission denied/);

    // B knows the ids and tries to write into A's household.
    const b = cloud.remoteFor(WORKER_B).remote;
    const visit = newVisit(ids.home);
    const change = { operation: "upsert" as const, base_version: 1 };
    const results = await b.push([
      { ...change, entity_type: "visit", entity_id: visit.id, idempotency_key: newId(), data: { ...visit, confirmed: true } },
      { ...change, entity_type: "visit", entity_id: ids.visit, idempotency_key: newId(), data: { ...visit, id: ids.visit, confirmed: true } },
      { ...change, entity_type: "household", entity_id: ids.home, idempotency_key: newId(), data: { ...listHouseholds()[0], name: "Hacked" } },
    ]);
    expect(results.map((r) => r.status)).toEqual(["rejected", "rejected", "rejected"]);
    expect(await cloud.as(WORKER_B, "update public.households set data = data returning id")).toEqual([]);
  });

  test("workers cannot hard delete, assign themselves, or forge history", async () => {
    const { remote } = cloud.remoteFor(WORKER_A);
    const ids = await saveVisitFor("Asha Patil");
    await sync(remote);
    await expect(cloud.as(WORKER_A, "delete from public.visits")).rejects.toThrow(/permission denied/);
    await expect(cloud.as(WORKER_A, "delete from public.audit_logs")).rejects.toThrow(/permission denied/);
    await expect(
      cloud.as(WORKER_B, "insert into public.worker_assignments (worker_id, household_id) values ($1, $2)", [
        WORKER_B,
        ids.home,
      ])
    ).rejects.toThrow(/permission denied/);
    await expect(
      cloud.as(WORKER_B, "insert into public.households (id, created_by, data, change_seq) values ($1, $2, $3, 0)", [
        newId(),
        WORKER_A,
        "{}",
      ])
    ).rejects.toThrow();
  });

  test("the server refuses demo, simulated and unconfirmed data even if a client sends it", async () => {
    const { remote } = cloud.remoteFor(WORKER_A);
    const { home } = await saveVisitFor("Asha Patil");
    await sync(remote);
    const push = async (data: object) => {
      const d = data as VisitRecord;
      const [r] = await remote.push([
        { entity_type: "visit", entity_id: d.id, operation: "upsert", idempotency_key: newId(), base_version: 0, data: d },
      ]);
      return r.status;
    };
    expect(await push({ ...newVisit(home), confirmed: true, input_mode: "simulated" })).toBe("rejected");
    expect(await push({ ...newVisit(home), confirmed: false })).toBe("rejected");
    expect(await push({ ...newVisit(home), confirmed: true })).toBe("applied");
  });

  test("an administrator assigns a household: the second worker receives all of it", async () => {
    const ids = await saveVisitFor("Asha Patil");
    await sync(cloud.remoteFor(WORKER_A).remote);
    const b = cloud.remoteFor(WORKER_B).remote;
    await cloud.pg.query(
      "select setval('private.change_seq', (select last_value + 100 from private.change_seq))"
    );
    const cursor = Number(
      (await cloud.pg.query<{ n: number }>("select last_value as n from private.change_seq")).rows[0].n
    );
    expect((await b.pull(0)).changes).toEqual([]);
    await cloud.pg.query(
      "insert into public.worker_assignments (worker_id, household_id) values ($1, $2)",
      [WORKER_B, ids.home]
    );
    expect((await b.pull(cursor)).changes).toHaveLength(3);
  });

  test("a phone holding one worker's data refuses another worker", async () => {
    expect(await claimDevice(getDb()!, WORKER_A)).toBe(true);
    expect(await claimDevice(getDb()!, WORKER_A)).toBe(true);
    expect(await claimDevice(getDb()!, WORKER_B)).toBe(false);
  });
});

test("sameData ignores key order and undefined, not values", () => {
  expect(sameData({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1, x: undefined })).toBe(true);
  expect(sameData({ a: 1 }, { a: 2 })).toBe(false);
  expect(sameData([1], [1, 2])).toBe(false);
  expect(sameData(null, {})).toBe(false);
});

test("the synthetic seed file runs, twice, and is marked as synthetic", async () => {
  const seed = readFileSync("supabase/seed.sql", "utf8");
  await cloud.pg.exec(seed);
  await cloud.pg.exec(seed);
  expect(await cloud.count("public.households")).toBe(1);
  expect(await cloud.count("public.visits")).toBe(1);
  const [row] = (await cloud.pg.query<{ name: string }>("select data->>'name' as name from public.households")).rows;
  expect(row.name).toContain("synthetic");
});
