/**
 * Unit tests for factual previous-visit comparison (Phase 2).
 */

import { describe, test, expect } from "vitest";
import { compareVisits } from "../compare";
import type { VisitDraft, VisitRecord } from "../types";

const prevRecord: VisitRecord = {
  id: "prev-1",
  created_at: "2026-11-10T10:00:00.000Z",
  updated_at: "2026-11-10T10:00:00.000Z",
  input_mode: "microphone",
  values: {
    woman_name: "Sunita",
    pregnancy_month: 7,
    weight_kg: 52,
    iron_given: true,
    hemoglobin: "not_recorded",
    visit_date: "2026-11-10",
  },
  meta: {
    woman_name: { status: "confirmed" },
    pregnancy_month: { status: "confirmed" },
    weight_kg: { status: "confirmed" },
    iron_given: { status: "confirmed" },
    hemoglobin: { status: "not_recorded" },
    next_visit: { status: "missing" },
    blood_pressure: { status: "missing" },
    visit_date: { status: "confirmed" },
  },
  confirmed: true,
};

const currentDraft: VisitDraft = {
  transcript: "Aaj Sunita ke ghar gayi. Aathva mahina, wajan 54 kilo, Hb 10.5.",
  input_mode: "microphone",
  lang: "hi",
  values: {
    woman_name: "Sunita",
    pregnancy_month: 8,
    weight_kg: 54,
    iron_given: true,
    hemoglobin: 10.5,
    visit_date: "2026-11-28",
  },
  meta: {
    woman_name: { status: "confirmed" },
    pregnancy_month: { status: "confirmed" },
    weight_kg: { status: "confirmed" },
    iron_given: { status: "confirmed" },
    hemoglobin: { status: "confirmed" },
    next_visit: { status: "missing" },
    blood_pressure: { status: "missing" },
    visit_date: { status: "confirmed" },
  },
};

describe("compareVisits", () => {
  test("identifies changed, unchanged, newly recorded, and missing fields", () => {
    const cmp = compareVisits(prevRecord, currentDraft);
    expect(cmp.hasPrevious).toBe(true);
    expect(cmp.previousVisitDate).toBe("2026-11-10");
    expect(cmp.changedCount).toBe(2); // pregnancy_month & weight_kg
    expect(cmp.unchangedCount).toBe(1); // iron_given
    expect(cmp.newlyRecordedCount).toBe(1); // hemoglobin

    const wt = cmp.items.find((i) => i.key === "weight_kg");
    expect(wt?.kind).toBe("changed");
    expect(wt?.previousValue).toBe(52);
    expect(wt?.currentValue).toBe(54);
    expect(wt?.numericDelta).toBe(2);

    const iron = cmp.items.find((i) => i.key === "iron_given");
    expect(iron?.kind).toBe("unchanged");

    const hb = cmp.items.find((i) => i.key === "hemoglobin");
    expect(hb?.kind).toBe("newly_recorded");
  });

  test("handles null previous visit without inventing history", () => {
    const cmp = compareVisits(null, currentDraft);
    expect(cmp.hasPrevious).toBe(false);
    expect(cmp.changedCount).toBe(0);
    expect(cmp.newlyRecordedCount).toBe(4);
  });
});

