/** Household Continuity Card data, follow-up closure and the demo reset. */

import { beforeEach, describe, expect, test } from "vitest";
import { installMockStorage } from "./testStorage";
import { buildContinuity, getVisitBefore } from "../continuity";
import { createFollowUp, listFollowUps, updateFollowUpStatus } from "../followups";
import { getHouseholdTimeline, listHouseholds } from "../households";
import { listRecords, saveRecord, StorageWriteError } from "../storage";
import { HOUSEHOLDS_STORAGE_KEY } from "../households";
import { countAddedDemoVisits, resetDemoData, seedDemoDataIfNeeded } from "../demo-seed";
import { createBackup, parseBackup, previewMerge, restoreBackup, serializeBackup } from "../backup";
import { evaluateDraftClosures } from "../live/loopCloser";
import { extractDraft } from "../extract";
import type { FollowUpAction, VisitDraft, VisitRecord } from "../types";

const meta = (over: Partial<VisitRecord["meta"]> = {}): VisitRecord["meta"] => ({
  woman_name: { status: "confirmed" },
  visit_date: { status: "confirmed" },
  pregnancy_month: { status: "missing" },
  weight_kg: { status: "missing" },
  iron_given: { status: "missing" },
  hemoglobin: { status: "missing" },
  blood_pressure: { status: "missing" },
  next_visit: { status: "missing" },
  ...over,
});
const visit = (id: string, day: string, over: Partial<VisitRecord>): VisitRecord =>
  ({
    id, created_at: `${day}T10:00:00.000Z`, input_mode: "microphone", lang: "hi", household_id: "h1",
    raw_narration: "", confirmed: true, meta: meta(), ...over,
    values: { woman_name: "Sunita", visit_date: day, ...(over.values ?? {}) },
  }) as VisitRecord;
const action = (id: string, over: Partial<FollowUpAction>): FollowUpAction => ({
  id, household_id: "h1", visit_id: "v1", title: id, status: "pending",
  created_at: "2026-11-01T10:00:00.000Z", updated_at: "2026-11-01T10:00:00.000Z", ...over,
});

const said = { status: "confirmed" as const };
const v1 = visit("v1", "2026-11-01", {
  meta: meta({ weight_kg: said, iron_given: said, hemoglobin: said }),
  values: { weight_kg: 54, iron_given: true, hemoglobin: 10.5 } as VisitRecord["values"],
});
const v2 = visit("v2", "2026-12-01", {
  values: { weight_kg: 56, iron_given: true, pregnancy_month: 8, hemoglobin: "not_recorded", next_visit: "2026-12-20" } as VisitRecord["values"],
  meta: meta({
    weight_kg: { status: "confirmed", source_phrase: "56 kilo" },
    iron_given: said,
    pregnancy_month: said,
    next_visit: said,
    hemoglobin: { status: "not_recorded" },
  }),
  corrections: [{ id: "c", field: "weight_kg", from: 54, to: 56, phrase: "nahi 56", t: 0 }] as unknown as VisitRecord["corrections"],
});

describe("continuity card data", () => {
  const followUps = [
    action("closed-today", { status: "completed", closed_by_visit_id: "v2" }),
    action("not-done", { status: "not_completed", closed_by_visit_id: "v2" }),
    action("still-open", {}),
    action("new", { visit_id: "v2", created_at: "2026-12-01T10:00:00.000Z" }),
    action("closed-long-ago", { status: "completed", closed_by_visit_id: "v0" }),
  ];
  const c = buildContinuity(v2, v1, followUps);
  const keys = (list: Array<{ key: string }>) => list.map((i) => i.key).sort();
  const ids = (list: FollowUpAction[]) => list.map((f) => f.id);

  test("previous: confirmed values and what was open then", () => {
    expect(c.previous?.values.find((v) => v.key === "weight_kg")?.value).toBe(54);
    expect(ids(c.previous!.openFollowUps)).toEqual(["closed-today", "not-done", "still-open"]);
  });

  test("today: changed, unchanged, new and gaps are separate", () => {
    expect(c.today.changed.find((i) => i.key === "weight_kg")).toMatchObject({
      previous: 54, value: 56, delta: 2, heard: "56 kilo", selfCorrected: true,
    });
    expect(keys(c.today.unchanged)).toContain("iron_given");
    expect(keys(c.today.newlyRecorded)).toEqual(["pregnancy_month"]);
    expect(c.today.gaps.find((g) => g.key === "hemoglobin")).toMatchObject({ reason: "not_recorded", previous: 10.5 });
    expect(c.today.gaps.find((g) => g.key === "blood_pressure")?.reason).toBe("missing");
  });

  test("next: every action appears under one status", () => {
    expect(c.next.nextVisit).toBe("2026-12-20");
    expect(ids(c.next.created)).toEqual(["new"]);
    expect(ids(c.next.stillOpen)).toEqual(["still-open"]);
    expect(ids(c.next.completed)).toEqual(["closed-today"]);
    expect(ids(c.next.notCompleted)).toEqual(["not-done"]);
  });

  test("a first visit has no previous column and changes nothing", () => {
    const first = buildContinuity(v1, null, []);
    expect(first.previous).toBeNull();
    expect(first.today.changed).toEqual([]);
  });

  test("an old record is compared with the visit before it, not a later one", () => {
    const v3 = visit("v3", "2026-12-10", {});
    expect(getVisitBefore([v3, v2, v1], v2)?.id).toBe("v1");
    expect(getVisitBefore([v3, v2, v1], v1)).toBeNull();
  });
});

describe("follow-up closure from the whole visit", () => {
  const items = [{ id: "f", source: "followup" as const, title: "Wajan check", fieldRef: "weight_kg" as const }];
  const draft = (text: string): VisitDraft => ({
    transcript: text, input_mode: "typed", lang: "hi", ...extractDraft(text, "hi"),
  });
  const closes = (text: string) =>
    evaluateDraftClosures(items as Parameters<typeof evaluateDraftClosures>[0], draft(text))[0].tentativeClosed;

  test("a recorded value offers to close it; nothing said or not known does not", () => {
    expect(closes("wajan 54 kilo hai")).toBe(true);
    expect(closes("iron ki goli di hai")).toBe(false);
    expect(closes("wajan nahi pata")).toBe(false);
  });
});

describe("demo reset and restore preview", () => {
  beforeEach(() => {
    installMockStorage();
    seedDemoDataIfNeeded();
  });
  const newVisit = (householdId: string): VisitDraft => ({
    transcript: "wajan 54 kilo", input_mode: "typed", lang: "hi", household_id: householdId, ...extractDraft("wajan 54 kilo", "hi"),
  });

  test("the demo has an earlier visit to compare with, labelled simulated", () => {
    const timeline = getHouseholdTimeline("demo-hh-1");
    expect(getVisitBefore(timeline, timeline[0])?.values?.weight_kg).toBe(54);
    expect(listRecords().every((r) => r.input_mode === "simulated")).toBe(true);
  });

  test("reset restores only the demo households", () => {
    const { demo, own } = {
      demo: saveRecord({ ...newVisit("demo-hh-1"), confirmed: true } as never),
      own: saveRecord({ ...newVisit("my-house"), confirmed: true } as never),
    };
    updateFollowUpStatus("demo-fu-1", "completed", demo.id);
    const mine = createFollowUp({ household_id: "my-house", visit_id: own.id, title: "Mera kaam" });
    expect(countAddedDemoVisits()).toBe(1);

    resetDemoData();

    const recordIds = listRecords().map((r) => r.id);
    expect(recordIds).toContain(own.id);
    expect(recordIds).not.toContain(demo.id);
    expect(listFollowUps().find((f) => f.id === "demo-fu-1")?.status).toBe("pending");
    expect(listFollowUps().some((f) => f.id === mine.id)).toBe(true);
    expect(listHouseholds()).toHaveLength(3);
  });

  test("a failed reset leaves everything as it was", async () => {
    const before = serializeBackup(createBackup(new Date(0)));
    const real = localStorage.setItem;
    let failed = false;
    localStorage.setItem = (k, v) => {
      // Fail once, after the first store was already written.
      if (k !== HOUSEHOLDS_STORAGE_KEY && !failed) {
        failed = true;
        throw new Error("QuotaExceededError");
      }
      real(k, v);
    };
    await expect(resetDemoData()).rejects.toThrow(StorageWriteError);
    localStorage.setItem = real;
    expect(serializeBackup(createBackup(new Date(0)))).toBe(before);
  });

  test("the merge preview writes nothing and matches what merge then does", async () => {
    const file = parseBackup(serializeBackup(createBackup()));
    if (!file.ok) throw new Error("backup should parse");
    expect(previewMerge(file.backup)).toEqual({ added: 0, updated: 0 });

    installMockStorage();
    const effect = previewMerge(file.backup);
    expect(listRecords()).toEqual([]);
    const done = await restoreBackup(file.backup, "merge");
    expect(effect.added).toBe(done.records.added + done.households.added + done.followups.added);
  });
});
