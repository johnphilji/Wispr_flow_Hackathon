/**
 * Unit tests for follow-up tracking and speech date ambiguity (Phase 3).
 */

import { describe, test, expect } from "vitest";
import {
  createFollowUp,
  getPendingFollowUps,
  listFollowUps,
  parseFollowUpFromSpeech,
  updateFollowUpStatus,
} from "../followups";
import { addDaysISO, todayISO } from "../dates";

const FIXED_NOW = new Date(2026, 10, 28, 12, 0, 0);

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

describe("followups", () => {
  test("creates follow-ups and transitions pending -> completed / not_completed", () => {
    installMockStorage();
    const f1 = createFollowUp({
      household_id: "h-1",
      title: "Hemoglobin check",
      due_date: "2026-12-05",
    });
    const f2 = createFollowUp({
      household_id: "h-1",
      title: "Iron tablets refill",
      due_date: "2026-12-10",
    });

    expect(getPendingFollowUps("h-1")).toHaveLength(2);

    updateFollowUpStatus(f1.id, "completed");
    expect(getPendingFollowUps("h-1").map((f) => f.id)).toEqual([f2.id]);

    updateFollowUpStatus(f2.id, "not_completed", "Family was away");
    expect(getPendingFollowUps("h-1")).toHaveLength(0);
    expect(listFollowUps("h-1")).toHaveLength(2);
  });

  test("parseFollowUpFromSpeech resolves unambiguous dates", () => {
    const base = todayISO(FIXED_NOW);
    const r1 = parseFollowUpFromSpeech("Agle hafte Hb check karwana hai", FIXED_NOW);
    expect(r1.date_ambiguous).toBe(false);
    expect(r1.due_date).toBe(addDaysISO(base, 7));

    const r2 = parseFollowUpFromSpeech("3 din baad wajan lena hai", FIXED_NOW);
    expect(r2.date_ambiguous).toBe(false);
    expect(r2.due_date).toBe(addDaysISO(base, 3));
  });

  test("parseFollowUpFromSpeech flags ambiguous dates without guessing", () => {
    const r = parseFollowUpFromSpeech("Agle mahine checkup karna hai", FIXED_NOW);
    expect(r.date_ambiguous).toBe(true);
    expect(r.due_date).toBeUndefined();
    expect(r.clarification_question).toBeDefined();
  });
});

