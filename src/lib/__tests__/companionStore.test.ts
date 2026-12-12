// @vitest-environment jsdom
/** Activities and other companion records must survive saves that overlap with theirs. */
import "fake-indexeddb/auto";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { listActivities, recordActivity } from "../activities";
import { closeLocalStoreForTests, companionSaved, getDb, reloadMirror, transact } from "../db/localStore";
import { createHousehold } from "../households";
import { openLocalData } from "../localData";

const record = (household: string, note: string) =>
  recordActivity({
    module: "immunisation", subtype: "child_checkup", household_id: household, occurred_at: "2026-12-12",
    input_mode: "typed", fields: { weight_kg: 6.5 }, notes: note, confirmed: true,
  });

beforeEach(async () => {
  await closeLocalStoreForTests();
  localStorage.clear();
  indexedDB.deleteDatabase("asha-saathi");
  await openLocalData();
});
afterEach(() => vi.restoreAllMocks());

test("an activity saved while another save is finishing is never dropped", async () => {
  const home = await transact(() => createHousehold("Test Ghar"));
  const other = transact(() => createHousehold("Another Ghar"));
  // The other save is already reading the tables back when this one is made.
  while ((await Promise.race([other, Promise.resolve(null)])) === null && listActivities().length === 0) {
    await Promise.resolve();
    record(home.id, "first");
  }
  await other;
  record(home.id, "second");
  await companionSaved();
  await reloadMirror();
  expect(listActivities().map((a) => a.notes).sort()).toEqual(["first", "second"]);
});

test("a write never removes rows this tab does not know about", async () => {
  const home = await transact(() => createHousehold("Test Ghar"));
  record(home.id, "mine");
  await companionSaved();
  const row = (await getDb()!.activities.toArray())[0];
  await getDb()!.activities.put({ ...row, id: "other-tab", data: { ...row.data, id: "other-tab", notes: "theirs" } });
  record(home.id, "mine too");
  await companionSaved();
  expect(listActivities().map((a) => a.notes).sort()).toEqual(["mine", "mine too", "theirs"]);
});

test("a failed write is reported to whoever is saving", async () => {
  const home = await transact(() => createHousehold("Test Ghar"));
  vi.spyOn(getDb()!.activities, "bulkPut").mockRejectedValue(new Error("full"));
  record(home.id, "lost");
  await expect(companionSaved()).rejects.toThrow();
  expect(listActivities()).toEqual([]);
});
