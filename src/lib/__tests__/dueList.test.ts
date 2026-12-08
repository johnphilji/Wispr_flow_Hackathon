/**
 * Due list: sources, de-duplication, bucketing and village grouping.
 */

import { describe, expect, test } from "vitest";
import { bucketFor, buildDueList, countByBucket, groupByVillage } from "../dueList";
import type { FollowUpAction, HouseholdProfile, VisitRecord } from "../types";

const TODAY = "2026-12-08";

function hh(id: string, name: string, village?: string): HouseholdProfile {
  return { id, name, normalized_name: name.toLowerCase(), village, created_at: "", updated_at: "" };
}

function rec(id: string, household_id: string, visit_date: string, next_visit?: string): VisitRecord {
  return {
    id,
    household_id,
    created_at: `${visit_date}T10:00:00Z`,
    updated_at: `${visit_date}T10:00:00Z`,
    input_mode: "microphone",
    confirmed: true,
    values: { visit_date, next_visit },
  };
}

function fu(id: string, household_id: string, due_date?: string, extra: Partial<FollowUpAction> = {}): FollowUpAction {
  return {
    id,
    household_id,
    title: `task ${id}`,
    due_date,
    status: "pending",
    created_at: "",
    updated_at: "",
    ...extra,
  };
}

describe("bucketFor", () => {
  test("classifies by local calendar date", () => {
    expect(bucketFor(undefined, TODAY)).toBe("no_date");
    expect(bucketFor("2026-12-07", TODAY)).toBe("overdue");
    expect(bucketFor(TODAY, TODAY)).toBe("today");
    expect(bucketFor("2026-12-14", TODAY)).toBe("week");
    expect(bucketFor("2026-12-15", TODAY)).toBe("later");
  });
});

describe("buildDueList", () => {
  const households = [hh("h1", "Sunita", "Rampur"), hh("h2", "Kamla", "Bhilwara"), hh("h3", "Pooja")];

  test("includes pending follow-ups, ignores completed ones, sorts overdue first", () => {
    const items = buildDueList({
      households,
      records: [],
      followUps: [
        fu("a", "h1", "2026-12-12"),
        fu("b", "h2", "2026-12-01"),
        fu("c", "h3", TODAY, { status: "completed" }),
      ],
      todayIso: TODAY,
    });
    expect(items.map((i) => i.follow_up_id)).toEqual(["b", "a"]);
    expect(items[0].bucket).toBe("overdue");
  });

  test("labels HBNC and next-visit follow-ups by kind", () => {
    const items = buildDueList({
      households,
      records: [],
      followUps: [
        fu("n", "h1", TODAY, { kind: "hbnc", hbnc_day: 3 }),
        fu("v", "h2", TODAY, { fieldRef: "next_visit" }),
      ],
      todayIso: TODAY,
    });
    const byId = Object.fromEntries(items.map((i) => [i.follow_up_id, i]));
    expect(byId.n.kind).toBe("hbnc");
    expect(byId.n.hbnc_day).toBe(3);
    expect(byId.v.kind).toBe("next_visit");
  });

  test("adds an uncovered next-visit date from the latest record, but not a covered one", () => {
    const records = [
      rec("r1", "h1", "2026-11-20", "2026-12-05"), // uncovered → overdue item
      rec("r2", "h2", "2026-11-25", "2026-12-09"), // covered by follow-up below
    ];
    const items = buildDueList({
      households,
      records,
      followUps: [fu("x", "h2", "2026-12-09", { fieldRef: "next_visit", status: "completed" })],
      todayIso: TODAY,
    });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ household_id: "h1", kind: "next_visit", bucket: "overdue" });
  });

  test("uses the newest visit's next date, not an older one", () => {
    const records = [rec("old", "h1", "2026-10-01", "2026-10-30"), rec("new", "h1", "2026-12-01", "2026-12-20")];
    const items = buildDueList({ households, records, followUps: [], todayIso: TODAY });
    expect(items.map((i) => i.due_date)).toEqual(["2026-12-20"]);
    expect(items[0].last_visit_date).toBe("2026-12-01");
  });

  test("flags households not visited for 30+ days with nothing pending", () => {
    const items = buildDueList({
      households,
      records: [rec("r1", "h1", "2026-10-01"), rec("r2", "h2", "2026-12-01")],
      followUps: [],
      todayIso: TODAY,
    });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ household_id: "h1", kind: "no_recent_visit", bucket: "no_date" });
  });

  test("ignores follow-ups whose household no longer exists", () => {
    const items = buildDueList({ households, records: [], followUps: [fu("z", "gone", TODAY)], todayIso: TODAY });
    expect(items).toEqual([]);
  });

  test("counts and groups by village with unknown village last", () => {
    const items = buildDueList({
      households,
      records: [],
      followUps: [fu("a", "h3", TODAY), fu("b", "h1", TODAY), fu("c", "h2", "2026-12-01")],
      todayIso: TODAY,
    });
    expect(countByBucket(items)).toMatchObject({ overdue: 1, today: 2 });
    const groups = groupByVillage(items);
    expect(groups.map((g) => g.village)).toEqual(["Bhilwara", "Rampur", null]);
  });
});
