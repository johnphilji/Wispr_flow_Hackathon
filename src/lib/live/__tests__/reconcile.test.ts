/**
 * Unit tests for Live Register reconcile() engine (src/lib/live/reconcile.ts).
 * Fixed REF date: 2026-11-28 (Saturday).
 */

import { describe, test, expect } from "vitest";
import {
  createInitialLiveState,
  lockField,
  reconcile,
} from "../reconcile";
import type { AsrEvent } from "../types";

const REF = "2026-11-28";

function runTimeline(events: AsrEvent[], refDate = REF) {
  let state = createInitialLiveState(refDate);
  for (const ev of events) {
    state = reconcile(state, ev, refDate);
  }
  return state;
}

describe("reconcile", () => {
  test("1. Full demo narration -> Sunita, month 8, weight 56, iron true, last 2026-11-07, next 2026-11-30, 3 corrections", () => {
    const events: AsrEvent[] = [
      {
        kind: "final",
        text: "Aaj Sunita ke ghar gayi. Teen hafte pehle gayi thi.",
        t: 500,
      },
      {
        kind: "final",
        text: "Saatva mahina chal raha hai, nahi aathva mahina.",
        t: 1500,
      },
      {
        kind: "final",
        text: "Wajan 54 kilo hai, matlab 56 kilo hai. Iron ki goli di hai.",
        t: 2500,
      },
      {
        kind: "final",
        text: "Agli visit kal karni hai, sorry parso karni hai.",
        t: 3500,
      },
    ];

    const state = runTimeline(events, REF);
    expect(state.fields.woman_name.value).toBe("Sunita");
    expect(state.fields.pregnancy_month.value).toBe(8);
    expect(state.fields.weight_kg.value).toBe(56);
    expect(state.fields.iron_given.value).toBe(true);
    expect(state.fields.last_visit_date.value).toBe("2026-11-07");
    expect(state.fields.next_visit.value).toBe("2026-11-30");

    expect(state.corrections).toHaveLength(3);
    expect(state.corrections[0]).toMatchObject({
      field: "pregnancy_month",
      from: 7,
      to: 8,
    });
    expect(state.corrections[1]).toMatchObject({
      field: "weight_kg",
      from: 54,
      to: 56,
    });
    expect(state.corrections[2]).toMatchObject({
      field: "next_visit",
      from: "2026-11-29",
      to: "2026-11-30",
    });
  });

  test("2. Bare-number correction 'wajan chauvan kilo hai nahi chhappan' -> 56", () => {
    const state = runTimeline([
      { kind: "final", text: "wajan chauvan kilo hai nahi chhappan", t: 500 },
    ]);
    expect(state.fields.weight_kg.value).toBe(56);
    expect(state.corrections).toHaveLength(1);
    expect(state.corrections[0]).toMatchObject({
      field: "weight_kg",
      from: 54,
      to: 56,
    });
  });

  test("3. Interim flicker (54 -> 45 -> 54 final) creates zero Corrections", () => {
    const state = runTimeline([
      { kind: "interim", text: "wajan 54 kilo", t: 100 },
      { kind: "interim", text: "wajan 45 kilo", t: 250 },
      { kind: "final", text: "wajan 54 kilo", t: 500 },
    ]);
    expect(state.fields.weight_kg.value).toBe(54);
    expect(state.fields.weight_kg.status).toBe("settled");
    expect(state.corrections).toHaveLength(0);
  });

  test("4. Two same-field mentions with no cue -> needs_check + Ambiguity", () => {
    const state = runTimeline([
      { kind: "final", text: "wajan 52 kilo hai aur wajan 56 kilo hai", t: 500 },
    ]);
    expect(state.fields.weight_kg.status).toBe("needs_check");
    expect(state.ambiguities.length).toBeGreaterThanOrEqual(1);
  });

  test("5. Negation 'iron ki goli nahi di' is NOT a correction", () => {
    const state = runTimeline([
      { kind: "final", text: "iron ki goli nahi di", t: 500 },
    ]);
    expect(state.fields.iron_given.value).toBe(false);
    expect(state.corrections).toHaveLength(0);
  });

  test("6. Manual lock survives later speech", () => {
    let state = createInitialLiveState(REF);
    state = reconcile(state, { kind: "final", text: "wajan 52 kilo", t: 200 }, REF);
    state = lockField(state, "weight_kg", 55, 300);
    state = reconcile(state, { kind: "final", text: "saatva mahina", t: 600 }, REF);

    expect(state.fields.weight_kg.value).toBe(55);
    expect(state.fields.weight_kg.locked).toBe(true);
    expect(state.fields.pregnancy_month.value).toBe(7);
  });

  test("7. Final-only stream gives same field values as interim stream", () => {
    const withInterim = runTimeline([
      { kind: "interim", text: "Sunita ke ghar", t: 100 },
      { kind: "interim", text: "Sunita ke ghar wajan 54", t: 200 },
      { kind: "final", text: "Sunita ke ghar wajan 54 kilo", t: 500 },
    ]);
    const finalOnly = runTimeline([
      { kind: "final", text: "Sunita ke ghar wajan 54 kilo", t: 500 },
    ]);

    expect(finalOnly.fields.woman_name.value).toBe(withInterim.fields.woman_name.value);
    expect(finalOnly.fields.weight_kg.value).toBe(withInterim.fields.weight_kg.value);
  });

  test("8. Duplicate final event is ignored", () => {
    const state = runTimeline([
      { kind: "final", text: "wajan 54 kilo", t: 200 },
      { kind: "final", text: "wajan 54 kilo", t: 400 },
    ]);
    expect(state.finalText).toBe("wajan 54 kilo");
    expect(state.seq).toBe(1);
  });

  test("9. Devanagari narration (मीना, छठा महीना, पचास किलो, अगले हफ्ते -> 2026-12-05)", () => {
    const state = runTimeline(
      [
        {
          kind: "final",
          text: "आज मीना के घर गई। छठा महीना चल रहा है। वजन पचास किलो है। अगले हफ्ते जाना है।",
          t: 500,
        },
      ],
      REF
    );
    expect(state.fields.woman_name.value).toBe("मीना");
    expect(state.fields.pregnancy_month.value).toBe(6);
    expect(state.fields.weight_kg.value).toBe(50);
    expect(state.fields.next_visit.value).toBe("2026-12-05");
  });

  test("10. Two close numeric mentions then bare cue -> Ambiguity, no guess", () => {
    const state = runTimeline([
      { kind: "final", text: "saatva mahina 54 kilo nahi chhappan", t: 500 },
    ]);
    expect(state.ambiguities.length).toBeGreaterThanOrEqual(1);
    expect(state.corrections).toHaveLength(0);
  });

  test("11. Determinism: replaying twice yields identical history & state", () => {
    const events: AsrEvent[] = [
      { kind: "interim", text: "Sunita ke ghar", t: 100 },
      { kind: "final", text: "Sunita ke ghar gayi, saatva mahina", t: 500 },
      { kind: "final", text: "nahi aathva mahina, wajan 54 kilo", t: 1000 },
    ];
    const s1 = runTimeline(events, REF);
    const s2 = runTimeline(events, REF);
    expect(s1).toEqual(s2);
  });

  test("12. REF 2026-11-30 gives next visit 2026-12-02 and last visit 2026-11-09", () => {
    const state = runTimeline(
      [
        {
          kind: "final",
          text: "Teen hafte pehle gayi thi. Agli visit parso karni hai.",
          t: 500,
        },
      ],
      "2026-11-30"
    );
    expect(state.fields.last_visit_date.value).toBe("2026-11-09");
    expect(state.fields.next_visit.value).toBe("2026-12-02");
  });

  test("13. 5,000-character transcript reconciles in under 200 ms", () => {
    const pad = "aaj gaon me sab theek hai aur kaam chal raha hai ".repeat(100);
    const bigText = `${pad} Sunita ke ghar gayi, aathva mahina, wajan 54 kilo.`;
    expect(bigText.length).toBeGreaterThan(4500);

    const t0 = performance.now();
    const state = runTimeline([{ kind: "final", text: bigText, t: 500 }], REF);
    const dt = performance.now() - t0;

    expect(dt).toBeLessThan(200);
    expect(state.fields.woman_name.value).toBe("Sunita");
    expect(state.fields.pregnancy_month.value).toBe(8);
    expect(state.fields.weight_kg.value).toBe(54);
  });
});

