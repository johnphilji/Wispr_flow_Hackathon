/** Members, programme records, referrals, meetings and the diary, against the real SQL files. */

import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { installMockStorage } from "./testStorage";
import { listActivities, recordActivity } from "../activities";
import { createCommunityEvent, listCommunityEvents } from "../community";
import { afterExternalChange, closeLocalStoreForTests, companionSaved, getDb, initLocalStore, transact } from "../db/localStore";
import { createFollowUp, isValidFollowUp } from "../followups";
import { findOrCreateHousehold, isValidHousehold, listHouseholds } from "../households";
import { newId } from "../ids";
import { createMember, deleteMember, getMember, listMembers, updateMember } from "../members";
import { createReferral, listReferrals, updateReferralStatus } from "../referrals";
import { isValidRecord } from "../storage";
import { clearBackoff, readCounts, resolveConflict, runSync } from "../sync/engine";
import { createWorkEntry, listWorkEntries } from "../worklog";
import { createCloud, WORKER_A, WORKER_B } from "@/test/pgRemote";

type Cloud = Awaited<ReturnType<typeof createCloud>>;
let cloud: Cloud;
const TABLES = ["household_members", "companion_activities", "referrals", "community_events", "worklog_entries"];

const open = () => initLocalStore({ household: isValidHousehold, visit: isValidRecord, followup: isValidFollowUp });
const restart = async () => {
  await closeLocalStoreForTests();
  await open();
};
/** The same worker's other phone: nothing on it yet. */
const newPhone = async () => {
  await closeLocalStoreForTests();
  await Dexie.delete("asha-saathi");
  await open();
};
async function sync(remote: Parameters<typeof runSync>[1]) {
  const outcome = await runSync(getDb()!, remote);
  await afterExternalChange();
  return outcome;
}
const home = (name = "Sunita Sharma", isDemo = false) => transact(() => findOrCreateHousehold(name, { isDemo }).id);
const activity = (household_id: string, more: Partial<Parameters<typeof recordActivity>[0]> = {}) =>
  recordActivity({ module: "immunisation", subtype: "child_checkup", household_id, occurred_at: "2026-12-13", input_mode: "typed", fields: { weight_kg: 6.5 }, confirmed: true, ...more });
const referral = (household_id: string, more = {}) =>
  createReferral({ household_id, person_name: "Sunita", module: "maternal", reason: "BP", referral_date: "2026-12-13", facility: "PHC", referring_worker: "Asha", urgency: "routine", ...more } as Parameters<typeof createReferral>[0]);

async function everything() {
  const id = await home();
  const member = createMember({ household_id: id, name: "Ravi", age: 4, sex: "M" });
  activity(id);
  referral(id);
  createCommunityEvent({ kind: "vhsnd", title: "VHSND", date: "2026-12-13", location: "Rampur" });
  createWorkEntry({ kind: "diary", date: "2026-12-13", title: "Ghar ghar" });
  await companionSaved();
  return { id, member: member.id };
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
  await Dexie.delete("asha-saathi");
});

describe("offline first, then everything once", () => {
  test("saved offline, app closed, lost reply: one copy of each, and a new phone gets all of it", async () => {
    const { remote, net } = cloud.remoteFor(WORKER_A);
    net.offline = true;
    const ids = await everything();
    expect(await sync(remote)).toBe("network");
    await restart();
    expect((await readCounts(getDb()!)).pending).toBe(6);

    net.offline = false;
    net.loseReplies = 1;
    await clearBackoff(getDb()!);
    await sync(remote);
    await clearBackoff(getDb()!);
    expect(await sync(remote)).toBe("ok");
    expect(await readCounts(getDb()!)).toMatchObject({ pending: 0, failed: 0 });
    for (const t of TABLES) expect(await cloud.count(`public.${t}`), t).toBe(1);

    await newPhone();
    expect(listMembers()).toHaveLength(0);
    expect(await sync(remote)).toBe("ok");
    expect(getMember(ids.member)).toMatchObject({ name: "Ravi", age: 4 });
    expect([listHouseholds(), listActivities(), listReferrals(), listCommunityEvents(), listWorkEntries()].map((l) => l.length)).toEqual([1, 1, 1, 1, 1]);
    expect((await readCounts(getDb()!)).pending).toBe(0); // what arrived is not sent back
  });

  test("edits and deletes reach the other phone", async () => {
    const { remote } = cloud.remoteFor(WORKER_A);
    const { member } = await everything();
    const ref = listReferrals()[0].id;
    await sync(remote);
    updateMember(member, { name: "Ravi Kumar" });
    updateReferralStatus(ref, "attended");
    await companionSaved();
    await sync(remote);
    expect((await cloud.pg.query("select status from public.referrals")).rows).toEqual([{ status: "attended" }]);
    deleteMember(member);
    await companionSaved();
    expect(listMembers()).toHaveLength(0);
    expect(await sync(remote)).toBe("ok");
    await newPhone();
    await sync(remote);
    expect(listMembers()).toHaveLength(0);
    expect(listReferrals()[0].status).toBe("attended");
  });

  test("never-sent records simply go when deleted", async () => {
    const id = await home();
    const m = createMember({ household_id: id, name: "Galti" });
    deleteMember(m.id);
    await companionSaved();
    await sync(cloud.remoteFor(WORKER_A).remote);
    expect(await cloud.count("public.household_members")).toBe(0);
  });

  test("two edits in a row before any sync are not a conflict", async () => {
    const { remote } = cloud.remoteFor(WORKER_A);
    const { member } = await everything();
    await sync(remote);
    updateMember(member, { age: 5 });
    updateMember(member, { age: 6 });
    await companionSaved();
    await sync(remote);
    updateMember(member, { age: 7 });
    await companionSaved();
    expect(await sync(remote)).toBe("ok");
    expect((await readCounts(getDb()!)).conflicts).toHaveLength(0);
    expect((await cloud.pg.query<{ a: string }>("select data ->> 'age' as a from public.household_members")).rows[0].a).toBe("7");
  });

  test.each(["mine", "theirs"] as const)("the same member changed on two phones: asks, then keeps %s", async (keep) => {
    const { remote } = cloud.remoteFor(WORKER_A);
    const { member } = await everything();
    await sync(remote);
    const data = { ...getMember(member)!, name: "Other phone" };
    await remote.push([{ entity_type: "member", entity_id: member, operation: "upsert", idempotency_key: newId(), base_version: 1, data }]);
    updateMember(member, { name: "This phone" });
    await companionSaved();
    await sync(remote);
    const [conflict] = (await readCounts(getDb()!)).conflicts;
    expect(conflict).toMatchObject({ entity_type: "member", entity_id: member });
    expect(getMember(member)?.name).toBe("This phone");
    await resolveConflict(getDb()!, conflict, keep);
    await afterExternalChange();
    await sync(remote);
    const name = keep === "mine" ? "This phone" : "Other phone";
    expect(getMember(member)?.name).toBe(name);
    expect((await cloud.pg.query<{ n: string }>("select data ->> 'name' as n from public.household_members")).rows[0].n).toBe(name);
  });
});

describe("what never leaves the phone", () => {
  test("sample households, replayed and unconfirmed records, card photos", async () => {
    const demo = await home("Demo", true);
    const real = await home("Asli");
    createMember({ household_id: demo, name: "Demo member" });
    activity(demo);
    activity(real, { input_mode: "simulated" });
    expect(() => activity(real, { confirmed: false })).toThrow();
    createWorkEntry({ kind: "diary", date: "2026-12-13", title: "Demo ghar", household_id: demo });
    await companionSaved();
    await getDb()!.idScans.put({ member_id: "x", image: "PHOTO", captured_at: "2026-12-13" });
    const sent: string[] = [];
    const { remote } = cloud.remoteFor(WORKER_A);
    const push = remote.push;
    remote.push = (c) => (sent.push(JSON.stringify(c)), push(c));
    expect(await sync(remote)).toBe("ok");
    for (const t of TABLES) expect(await cloud.count(`public.${t}`), t).toBe(0);
    expect(sent.join()).not.toContain("PHOTO");
    expect((await readCounts(getDb()!)).failed).toBe(0);
  });
});

describe("who can see what", () => {
  const ids = async () => {
    const { remote } = cloud.remoteFor(WORKER_A);
    const { id } = await everything();
    activity(id, { module: "adolescent_social", notes: "PRIVATE" });
    await companionSaved();
    expect(await sync(remote)).toBe("ok");
    return id;
  };
  test("another worker sees nothing; the public role is refused outright; nobody can delete", async () => {
    await ids();
    for (const t of TABLES) {
      expect(await cloud.as(WORKER_B, `select id from public.${t}`), t).toHaveLength(0);
      await expect(cloud.as("anon", `select id from public.${t}`), t).rejects.toThrow(/permission denied/);
      await expect(cloud.as(WORKER_A, `delete from public.${t}`), t).rejects.toThrow(/permission denied/);
      await expect(cloud.as(WORKER_A, `truncate public.${t}`), t).rejects.toThrow(/permission denied/);
    }
    await expect(cloud.as("anon", "select public.sync_pull_all()")).rejects.toThrow(/permission denied/);
  });
  test("a second worker given the household gets its records, but not private ones, the diary or meetings", async () => {
    const id = await ids();
    await cloud.pg.query("insert into public.worker_assignments (worker_id, household_id) values ($1, $2)", [WORKER_B, id]);
    await newPhone();
    expect(await sync(cloud.remoteFor(WORKER_B).remote)).toBe("ok");
    expect(listMembers().map((m) => m.name)).toEqual(["Ravi"]);
    expect(listActivities()).toHaveLength(1);
    expect(listWorkEntries()).toHaveLength(0);
    expect(listCommunityEvents()).toHaveLength(0);
    const history = JSON.stringify(await cloud.as(WORKER_B, "select * from public.audit_logs"));
    expect(history).toContain("Ravi");
    expect(history).not.toMatch(/PRIVATE|Ghar ghar/);
    expect(JSON.stringify(await cloud.as(WORKER_A, "select * from public.audit_logs"))).toMatch(/PRIVATE/);
  });
});

describe("upgrading", () => {
  test("a cloud without the new SQL file: visits still sync, the rest waits and then goes", async () => {
    const { remote, net } = cloud.remoteFor(WORKER_A);
    net.oldCloud = true;
    await everything();
    expect(await sync(remote)).toBe("ok");
    expect(await cloud.count("public.households")).toBe(1);
    expect(await readCounts(getDb()!)).toMatchObject({ pending: 5, failed: 0, cloudOutdated: true });
    net.oldCloud = false;
    await clearBackoff(getDb()!);
    expect(await sync(remote)).toBe("ok");
    expect(await readCounts(getDb()!)).toMatchObject({ pending: 0, failed: 0, cloudOutdated: false });
    for (const t of TABLES) expect(await cloud.count(`public.${t}`), t).toBe(1);
  });

  test("a phone with the earlier database keeps its records and sends them", async () => {
    await closeLocalStoreForTests();
    await Dexie.delete("asha-saathi");
    const id = newId();
    const m = { id: newId(), household_id: id, name: "Purani", created_at: "2026-12-01", updated_at: "2026-12-01" };
    const old = new Dexie("asha-saathi");
    old.version(3).stores({
      households: "id, sync_status", visits: "id, household_id, sync_status", followups: "id, household_id, sync_status",
      outbox: "++seq, status, [entity_type+entity_id]", conflicts: "++id, [entity_type+entity_id]", meta: "key", quarantine: "++id",
      members: "id, sync_status", activities: "id, sync_status", referrals: "id, sync_status", community: "id, sync_status", worklog: "id, sync_status", idScans: "member_id",
    });
    await old.open();
    await old.table("households").put({ id, household_id: id, worker_id: null, data: { id, name: "Ghar", created_at: "2026-12-01", updated_at: "2026-12-01" }, rev: 1, version: 0, sync_status: "pending", updated_at: "", deleted_at: null });
    await old.table("members").put({ id: m.id, data: m, sync_status: "pending", updated_at: "2026-12-01" });
    old.close();
    await open();
    expect(listMembers().map((x) => x.name)).toEqual(["Purani"]);
    expect(await sync(cloud.remoteFor(WORKER_A).remote)).toBe("ok");
    expect(await cloud.count("public.household_members")).toBe(1);
  });
});

test("follow-ups and visits still travel with their household", async () => {
  const id = await home();
  await transact(() => createFollowUp({ household_id: id, title: "Agli visit" }));
  expect(await sync(cloud.remoteFor(WORKER_A).remote)).toBe("ok");
  expect(await cloud.count("public.followups")).toBe(1);
});
