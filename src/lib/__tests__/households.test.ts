/**
 * Unit tests for Household profiles & visit timelines (Phase 1).
 */

import { describe, test, expect } from "vitest";
import {
  findOrCreateHousehold,
  getHousehold,
  getHouseholdTimeline,
  getPreviousConfirmedVisit,
  listHouseholds,
  HOUSEHOLDS_STORAGE_KEY,
} from "../households";
import { saveRecord, RECORDS_STORAGE_KEY } from "../storage";
import type { VisitDraft, VisitRecord } from "../types";

function installMockStorage() {
  const store = new Map<string, string>();
  const mock = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
  };
  Object.defineProperty(globalThis, "window", {
    value: { localStorage: mock },
    configurable: true,
  });
  Object.defineProperty(globalThis, "localStorage", {
    value: mock,
    configurable: true,
  });
  return store;
}

const baseDraft: VisitDraft = {
  transcript: "Aaj Sunita ke ghar gayi.",
  input_mode: "microphone",
  lang: "hi",
  values: {
    woman_name: "Sunita",
    pregnancy_month: 7,
    weight_kg: 54,
    visit_date: "2026-11-20",
  },
  meta: {
    woman_name: { status: "confirmed" },
    pregnancy_month: { status: "confirmed" },
    weight_kg: { status: "confirmed" },
    iron_given: { status: "missing" },
    hemoglobin: { status: "missing" },
    next_visit: { status: "missing" },
    blood_pressure: { status: "missing" },
    visit_date: { status: "confirmed" },
  },
};

describe("households", () => {
  test("creates household profile and builds chronological visit timeline", () => {
    installMockStorage();
    const profile = findOrCreateHousehold("Sunita", { village: "Rampur", isDemo: false });
    expect(profile.name).toBe("Sunita");
    expect(profile.is_demo).toBe(false);

    const v1 = saveRecord({
      id: "v1",
      created_at: "2026-11-10T10:00:00.000Z",
      updated_at: "2026-11-10T10:00:00.000Z",
      input_mode: "microphone",
      household_id: profile.id,
      values: { ...baseDraft.values, pregnancy_month: 6, visit_date: "2026-11-10" },
      meta: baseDraft.meta,
      confirmed: true,
    });

    const v2 = saveRecord({
      id: "v2",
      created_at: "2026-11-25T10:00:00.000Z",
      updated_at: "2026-11-25T10:00:00.000Z",
      input_mode: "microphone",
      household_id: profile.id,
      values: { ...baseDraft.values, pregnancy_month: 7, visit_date: "2026-11-25" },
      meta: baseDraft.meta,
      confirmed: true,
    });

    const timeline = getHouseholdTimeline(profile.id);
    expect(timeline.map((r) => r.id)).toEqual([v2.id, v1.id]);
    expect(getPreviousConfirmedVisit(profile.id, v2.id)?.id).toBe(v1.id);
    expect(getPreviousConfirmedVisit(profile.id)?.id).toBe(v2.id);
  });

  test("backward compatibility: backfills profiles from legacy VisitRecords", () => {
    const store = installMockStorage();
    const legacyRecord: VisitRecord = {
      id: "legacy-1",
      created_at: "2026-11-01T10:00:00.000Z",
      updated_at: "2026-11-01T10:00:00.000Z",
      input_mode: "simulated",
      values: { woman_name: "Meena", visit_date: "2026-11-01" },
      meta: baseDraft.meta,
      confirmed: true,
    };
    store.set(RECORDS_STORAGE_KEY, JSON.stringify([legacyRecord]));

    const households = listHouseholds();
    expect(households).toHaveLength(1);
    expect(households[0].name).toBe("Meena");
    expect(households[0].is_demo).toBe(true);
    expect(getHousehold(households[0].id)?.name).toBe("Meena");
  });

  test("handles corrupted household storage safely", () => {
    const store = installMockStorage();
    store.set(HOUSEHOLDS_STORAGE_KEY, "{broken json");
    expect(listHouseholds()).toEqual([]);
  });
});

