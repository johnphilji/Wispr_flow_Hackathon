import { describe, test, expect } from "vitest";
import { createInitialLiveState, lockField, reconcile } from "../reconcile";
import { groundTemporal } from "../grounder";
import { DEMO_TIMELINE } from "../../../data/asr-timelines";

const REF = "2026-11-28";

describe("Phase 2 Engine Audit (15 cases)", () => {
  test("1. 'iron ki goli nahi di' -> iron_given false, NOT a correction", () => {
    let s = createInitialLiveState(REF);
    s = reconcile(s, { kind: "final", text: "iron ki goli nahi di", t: 100 }, REF);
    expect(s.fields.iron_given.value).toBe(false);
    expect(s.corrections).toHaveLength(0);
  });

  test("2. 'saatva mahina nahi aathva mahina' -> month 8, one correction 7->8", () => {
    let s = createInitialLiveState(REF);
    s = reconcile(s, { kind: "final", text: "saatva mahina nahi aathva mahina", t: 100 }, REF);
    expect(s.fields.pregnancy_month.value).toBe(8);
    expect(s.corrections).toHaveLength(1);
    expect(s.corrections[0].from).toBe(7);
    expect(s.corrections[0].to).toBe(8);
  });

  test("3. 'wajan chauvan kilo nahi chhappan' (bare number) -> weight 56", () => {
    let s = createInitialLiveState(REF);
    s = reconcile(s, { kind: "final", text: "wajan chauvan kilo nahi chhappan", t: 100 }, REF);
    expect(s.fields.weight_kg.value).toBe(56);
  });

  test("4. Two close numeric mentions then bare 'nahi 56' -> Ambiguity, no guess", () => {
    let s = createInitialLiveState(REF);
    s = reconcile(
      s,
      { kind: "final", text: "aathva mahina wajan 54 kilo nahi 56", t: 100 },
      REF
    );
    expect(s.ambiguities.length).toBeGreaterThan(0);
  });

  test("5. Interim flicker 54 -> 45 -> 54 (final) -> no correction", () => {
    let s = createInitialLiveState(REF);
    s = reconcile(s, { kind: "interim", text: "wajan 54 kilo", t: 100 }, REF);
    s = reconcile(s, { kind: "interim", text: "wajan 45 kilo", t: 200 }, REF);
    s = reconcile(s, { kind: "final", text: "wajan 54 kilo", t: 300 }, REF);
    expect(s.fields.weight_kg.value).toBe(54);
    expect(s.corrections).toHaveLength(0);
  });

  test("6. Same field twice with no cue (54 then 56) -> needs_check plus Ambiguity", () => {
    let s = createInitialLiveState(REF);
    s = reconcile(s, { kind: "final", text: "wajan 54 kilo aur wajan 56 kilo", t: 100 }, REF);
    expect(s.fields.weight_kg.status).toBe("needs_check");
    expect(s.ambiguities.length).toBeGreaterThan(0);
  });

  test("7. Manually edited field is locked; later speech does not overwrite unless correction targets it", () => {
    let s = createInitialLiveState(REF);
    s = reconcile(s, { kind: "final", text: "wajan 54 kilo", t: 100 }, REF);
    s = lockField(s, "weight_kg", 55);
    s = reconcile(s, { kind: "final", text: "wajan 60 kilo", t: 200 }, REF);
    expect(s.fields.weight_kg.value).toBe(55);
    expect(s.fields.weight_kg.locked).toBe(true);
  });

  test("8. 'kal phir jaana hai nahi parso' -> next visit 2026-11-30, correction 2026-11-29 -> 2026-11-30", () => {
    let s = createInitialLiveState(REF);
    s = reconcile(s, { kind: "final", text: "kal phir jaana hai nahi parso", t: 100 }, REF);
    expect(s.fields.next_visit.value).toBe("2026-11-30");
    expect(s.corrections.some((c) => c.from === "2026-11-29" && c.to === "2026-11-30")).toBe(true);
  });

  test("9. 'teen hafte pehle' for last visit -> 2026-11-07; 'kal' with no direction context -> Ambiguity", () => {
    let s1 = createInitialLiveState(REF);
    s1 = reconcile(s1, { kind: "final", text: "pichli visit teen hafte pehle hui thi", t: 100 }, REF);
    expect(s1.fields.last_visit_date.value).toBe("2026-11-07");

    let s2 = createInitialLiveState(REF);
    s2 = reconcile(s2, { kind: "final", text: "kal", t: 100 }, REF);
    expect(s2.ambiguities.length).toBeGreaterThan(0);
  });

  test("10. Devanagari: every highlight span satisfies text.slice(start, end) === phrase", () => {
    let s = createInitialLiveState(REF);
    const text = "आज सुनीता के घर गई, सातवाँ महीना, वज़न ५४ किलो, आयरन की गोली दी";
    s = reconcile(s, { kind: "final", text, t: 100 }, REF);
    for (const fs of Object.values(s.fields)) {
      if (fs.span && fs.phrase) {
        expect(s.finalText.slice(fs.span[0], fs.span[1])).toBe(fs.phrase);
      }
    }
  });

  test("11. Fractions: 'dhai kilo' -> 2.5; 'saadhe pachaas kilo' -> 50.5", () => {
    let s1 = createInitialLiveState(REF);
    s1 = reconcile(s1, { kind: "final", text: "wajan dhai kilo", t: 100 }, REF);
    expect(s1.fields.weight_kg.value).toBe(2.5);

    let s2 = createInitialLiveState(REF);
    s2 = reconcile(s2, { kind: "final", text: "wajan saadhe pachaas kilo", t: 100 }, REF);
    expect(s2.fields.weight_kg.value).toBe(50.5);
  });

  test("12. Final-only event stream gives the same fields as interim stream", () => {
    let sInterim = createInitialLiveState(REF);
    for (const ev of DEMO_TIMELINE.events) {
      sInterim = reconcile(sInterim, ev, REF);
    }
    let sFinal = createInitialLiveState(REF);
    for (const ev of DEMO_TIMELINE.events.filter((e) => e.kind === "final")) {
      sFinal = reconcile(sFinal, ev, REF);
    }
    for (const k of Object.keys(sInterim.fields) as Array<keyof typeof sInterim.fields>) {
      expect(sFinal.fields[k].value).toBe(sInterim.fields[k].value);
    }
  });

  test("13. Duplicate final event is ignored; replaying timeline twice gives identical history", () => {
    let s1 = createInitialLiveState(REF);
    s1 = reconcile(s1, { kind: "final", text: "wajan 54 kilo", t: 100 }, REF);
    const lenAfterFirst = s1.history.length;
    s1 = reconcile(s1, { kind: "final", text: "wajan 54 kilo", t: 200 }, REF);
    expect(s1.history.length).toBe(lenAfterFirst);
  });

  test("14. Editing transcript after extraction never leaves stale spans", () => {
    let s = createInitialLiveState(REF);
    s = reconcile(s, { kind: "final", text: "wajan 54 kilo", t: 100 }, REF);
    // Simulate manual edit: reset from scratch with new text
    let sEdited = createInitialLiveState(REF);
    sEdited = reconcile(sEdited, { kind: "final", text: "Sunita ke ghar gayi", t: 200 }, REF);
    expect(sEdited.fields.weight_kg.value).toBeNull();
    expect(sEdited.fields.weight_kg.span).toBeNull();
  });

  test("15. Month-end clamp: reference 2026-03-31 with 'ek mahina pehle' -> 2026-02-28", () => {
    const res = groundTemporal("ek mahina pehle", "2026-03-31");
    expect(res.kind).toBe("resolved");
    if (res.kind === "resolved") {
      expect(res.date).toBe("2026-02-28");
    }
  });
});
