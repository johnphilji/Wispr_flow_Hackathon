import { describe, test, expect } from "vitest";
import { createInitialLiveState, reconcile } from "../reconcile";
import { deriveOpenLoopItems, evaluateLoopClosures } from "../loopCloser";
import { createFollowUp, listFollowUps, updateFollowUpStatus } from "../../followups";
import type { FollowUpAction, VisitRecord } from "../../types";

const REF = "2026-11-28";

describe("Phase 5 Loop-Closing Moment", () => {
  test("1. An open item closes tentatively on a settled value with source words", () => {
    const fu: FollowUpAction = {
      id: "fu-1",
      household_id: "hh-1",
      title: "Check hemoglobin",
      fieldRef: "hemoglobin",
      status: "pending",
      created_at: "2026-11-20T00:00:00Z",
      updated_at: "2026-11-20T00:00:00Z",
    };
    const items = deriveOpenLoopItems([fu], null);
    let state = createInitialLiveState(REF);
    state = reconcile(state, { kind: "final", text: "hemoglobin 11.2 hai", t: 100 }, REF);

    const res = evaluateLoopClosures(items, state);
    expect(res.items[0].tentativeClosed).toBe(true);
    expect(res.items[0].matchedValue).toBe(11.2);
    expect(res.items[0].matchedPhrase).toBeTruthy();
    expect(res.remainingText).toBeNull();
  });

  test("2. Tentative ASR flicker does NOT close an open item", () => {
    const fu: FollowUpAction = {
      id: "fu-2",
      household_id: "hh-1",
      title: "Check hemoglobin",
      fieldRef: "hemoglobin",
      status: "pending",
      created_at: "2026-11-20T00:00:00Z",
      updated_at: "2026-11-20T00:00:00Z",
    };
    const items = deriveOpenLoopItems([fu], null);
    let state = createInitialLiveState(REF);
    state = reconcile(state, { kind: "interim", text: "hemoglobin 10.5", t: 100 }, REF);

    const res = evaluateLoopClosures(items, state);
    expect(res.items[0].tentativeClosed).toBe(false);
    expect(res.remainingText).toContain("Ek baat baaki:");
  });

  test("3. A spoken correction updates the closure value and source phrase", () => {
    const fu: FollowUpAction = {
      id: "fu-3",
      household_id: "hh-1",
      title: "Weight check",
      fieldRef: "weight_kg",
      status: "pending",
      created_at: "2026-11-20T00:00:00Z",
      updated_at: "2026-11-20T00:00:00Z",
    };
    const items = deriveOpenLoopItems([fu], null);
    let state = createInitialLiveState(REF);
    state = reconcile(
      state,
      { kind: "final", text: "wajan 54 kilo nahi 56 kilo", t: 100 },
      REF
    );

    const res = evaluateLoopClosures(items, state);
    expect(res.items[0].tentativeClosed).toBe(true);
    expect(res.items[0].matchedValue).toBe(56);
    expect(res.items[0].matchedPhrase).toContain("56");
  });

  test("4. Unresolved items carry forward without duplicates", () => {
    const storage: Record<string, string> = {};
    const origWindow = globalThis.window;
    Object.defineProperty(globalThis, "localStorage", {
      value: {
        getItem: (k: string) => storage[k] ?? null,
        setItem: (k: string, v: string) => {
          storage[k] = v;
        },
        removeItem: (k: string) => {
          delete storage[k];
        },
      },
      configurable: true,
    });
    if (!origWindow) {
      Object.defineProperty(globalThis, "window", { value: globalThis, configurable: true });
    }

    const first = createFollowUp({
      household_id: "hh-dup",
      title: "Next scheduled visit",
      fieldRef: "next_visit",
      due_date: "2026-12-05",
    });
    const second = createFollowUp({
      household_id: "hh-dup",
      title: "Next scheduled visit",
      fieldRef: "next_visit",
      due_date: "2026-12-05",
    });
    expect(second.id).toBe(first.id);
    expect(listFollowUps("hh-dup")).toHaveLength(1);
  });

  test("5. Confirmation is required before closing (evaluating does not mutate storage)", () => {
    const fu: FollowUpAction = {
      id: "fu-confirm",
      household_id: "hh-c",
      title: "Iron tablets",
      fieldRef: "iron_given",
      status: "pending",
      created_at: "2026-11-20T00:00:00Z",
      updated_at: "2026-11-20T00:00:00Z",
    };
    const items = deriveOpenLoopItems([fu], null);
    let state = createInitialLiveState(REF);
    state = reconcile(state, { kind: "final", text: "iron ki goli di hai", t: 100 }, REF);

    const res = evaluateLoopClosures(items, state);
    expect(res.items[0].tentativeClosed).toBe(true);
    // Original followUp status remains pending until explicit confirmation
    expect(fu.status).toBe("pending");

    // Only after explicit confirmation via updateFollowUpStatus does it close with visit link
    const created = createFollowUp({
      household_id: "hh-c2",
      title: "Iron tablets",
      fieldRef: "iron_given",
    });
    const closed = updateFollowUpStatus(created.id, "completed", undefined, "visit-99");
    expect(closed?.status).toBe("completed");
    expect(closed?.closed_by_visit_id).toBe("visit-99");
  });

  test("6. Old follow-ups without fieldRef still render and not_recorded fields from previous visit appear", () => {
    const legacyFu: FollowUpAction = {
      id: "fu-legacy",
      household_id: "hh-old",
      title: "Ask about tetanus shot",
      status: "pending",
      created_at: "2026-11-10T00:00:00Z",
      updated_at: "2026-11-10T00:00:00Z",
    };
    const prevVisit: VisitRecord = {
      id: "v-prev",
      created_at: "2026-11-10T00:00:00Z",
      updated_at: "2026-11-10T00:00:00Z",
      input_mode: "typed",
      meta: {
        hemoglobin: { status: "not_recorded" },
      },
    };

    const items = deriveOpenLoopItems([legacyFu], prevVisit);
    expect(items.some((i) => i.id === "fu-legacy" && i.fieldRef === undefined)).toBe(true);
    expect(items.some((i) => i.id === "not-rec-hemoglobin" && i.fieldRef === "hemoglobin")).toBe(
      true
    );

    const state = createInitialLiveState(REF);
    const res = evaluateLoopClosures(items, state);
    expect(res.remainingText).toContain("Ask about tetanus shot");
    expect(res.remainingText).toContain("Hemoglobin: not recorded");
  });
});

