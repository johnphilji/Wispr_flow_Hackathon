/**
 * Unit tests for the pure dialogue state machine (src/lib/dialogue.ts).
 */

import { describe, test, expect } from "vitest";
import { start, handleAnswer, applyCorrectionUtterance } from "../dialogue";
import { extractDraft } from "../extract";
import { DEMO_NARRATIONS } from "../../data/demo-narrations";
import type { VisitDraft } from "../types";

const FIXED_NOW = new Date(2026, 10, 28, 12, 0, 0);

function makeDraft(transcript: string): VisitDraft {
  const { values, meta } = extractDraft(transcript, "hinglish", FIXED_NOW);
  return {
    transcript,
    input_mode: "simulated",
    lang: "hinglish",
    values,
    meta,
  };
}

describe("dialogue state machine", () => {
  test("1. Narration (b) produces exactly one question (hemoglobin)", () => {
    const draft = makeDraft(DEMO_NARRATIONS[1].text);
    const s0 = start(draft);
    expect(s0.state.done).toBe(false);
    expect(s0.state.currentField).toBe("hemoglobin");
    expect(s0.messages[0].text).toBe("Hemoglobin ki reading mili?");

    // Answer "Nahi, check nahi hua" -> asks confirmation
    const s1 = handleAnswer(s0.state, "Nahi, check nahi hua");
    expect(s1.state.pending).toEqual({
      field: "hemoglobin",
      kind: "confirm_not_recorded",
    });
    expect(s1.messages[1].text).toContain("not recorded");

    // Answer "Haan" -> marks hemoglobin not_recorded and ends the chat
    const s2 = handleAnswer(s1.state, "Haan");
    expect(s2.state.draft.values.hemoglobin).toBe("not_recorded");
    expect(s2.state.draft.meta.hemoglobin.status).toBe("not_recorded");
    expect(s2.state.done).toBe(true);
    expect(s2.messages[1].text).toBe(
      "Sab jaankari mil gayi. Ab ek baar check kar lijiye."
    );
  });

  test("2. Narration (c) asks about hemoglobin and next_visit", () => {
    const draft = makeDraft(DEMO_NARRATIONS[2].text);
    const s0 = start(draft);
    expect(s0.state.currentField).toBe("hemoglobin");

    const s1 = handleAnswer(s0.state, "10.2");
    expect(s1.state.draft.values.hemoglobin).toBe(10.2);
    expect(s1.state.currentField).toBe("next_visit");
    expect(s1.messages[1].text).toBe("Agli visit kab karni hai?");

    const s2 = handleAnswer(s1.state, "Agle hafte");
    // The date is read back first and only counts after the worker agrees
    expect(s2.state.draft.values.next_visit).toBeDefined();
    expect(s2.state.draft.meta.next_visit.status).toBe("assumed");
    expect(s2.state.pending).toEqual({ field: "next_visit", kind: "confirm_date" });
    expect(s2.state.done).toBe(false);

    const s3 = handleAnswer(s2.state, "Haan");
    expect(s3.state.draft.meta.next_visit.status).toBe("confirmed");
    expect(s3.state.done).toBe(true);
  });

  test("3. Iron: 'Nahi' means false (not given), not 'not recorded'", () => {
    const draft = makeDraft("Aaj Sunita ke ghar gayi. Saatva mahina chal raha hai. Wajan 54 kilo hai.");
    const s0 = start(draft);
    expect(s0.state.currentField).toBe("iron_given");

    const s1 = handleAnswer(s0.state, "Nahi");
    expect(s1.state.draft.values.iron_given).toBe(false);
    expect(s1.state.draft.meta.iron_given.status).toBe("confirmed");
  });

  test("4. woman_name can NEVER be not recorded (rejects 'pata nahi')", () => {
    const draft = makeDraft("Wajan 54 kilo hai.");
    const s0 = start(draft);
    expect(s0.state.currentField).toBe("woman_name");

    const s1 = handleAnswer(s0.state, "pata nahi");
    expect(s1.state.currentField).toBe("woman_name");
    expect(s1.state.draft.meta.woman_name.status).toBe("missing");

    const s2 = handleAnswer(s1.state, "Radha");
    expect(s2.state.draft.values.woman_name).toBe("Radha");
  });

  test("5. Bulk offer triggers after 2 asked questions when more remain", () => {
    const draft = makeDraft("Aaj Sunita ke ghar gayi.");
    const s0 = start(draft); // asks #1: pregnancy_month
    expect(s0.state.currentField).toBe("pregnancy_month");

    const s1 = handleAnswer(s0.state, "6va mahina"); // asks #2: weight_kg
    expect(s1.state.currentField).toBe("weight_kg");

    const s2 = handleAnswer(s1.state, "52"); // 2 asked, more remain -> bulk offer!
    expect(s2.state.pending?.kind).toBe("bulk_offer");
    expect(s2.messages[1].text).toBe(
      "Baaki bachi jaankari ko 'not recorded' kar dein?"
    );

    const s3 = handleAnswer(s2.state, "Haan");
    expect(s3.state.done).toBe(true);
    expect(s3.state.draft.meta.iron_given.status).toBe("not_recorded");
    expect(s3.state.draft.meta.hemoglobin.status).toBe("not_recorded");
    expect(s3.state.draft.meta.next_visit.status).toBe("not_recorded");
  });

  test("6. Typo check asks 'Ye sahi hai?' and accepts or clears", () => {
    const draft = makeDraft("Aaj Sunita ke ghar gayi. Saatva mahina chal raha hai. Iron ki goli di hai.");
    const s0 = start(draft); // weight_kg
    const s1 = handleAnswer(s0.state, "18");
    expect(s1.state.pending).toEqual({
      field: "weight_kg",
      kind: "confirm_typo",
    });
    expect(s1.messages[1].text).toContain("Ye sahi hai?");

    // Accept typo
    const s2 = handleAnswer(s1.state, "Haan");
    expect(s2.state.draft.values.weight_kg).toBe(18);
    expect(s2.state.draft.meta.weight_kg.status).toBe("confirmed");
  });

  test("7. Gibberish answer re-asks once, then offers chips", () => {
    const draft = makeDraft("Aaj Sunita ke ghar gayi. Saatva mahina chal raha hai.");
    const s0 = start(draft); // weight_kg
    const s1 = handleAnswer(s0.state, "xyzzy");
    expect(s1.state.retryCount).toBe(1);
    expect(s1.messages[1].chips).toBeUndefined();

    const s2 = handleAnswer(s1.state, "blabla");
    expect(s2.state.retryCount).toBe(2);
    expect(s2.messages[1].chips).toBeDefined();
  });

  test("8. Answer giving a different field's value merges that field", () => {
    const draft = makeDraft("Aaj Sunita ke ghar gayi.");
    const s0 = start(draft); // pregnancy_month
    expect(s0.state.currentField).toBe("pregnancy_month");

    // User answers with weight instead of pregnancy_month
    const s1 = handleAnswer(s0.state, "Wajan 55 kilo hai");
    expect(s1.state.draft.values.weight_kg).toBe(55);
    expect(s1.state.currentField).toBe("pregnancy_month");
  });

  test("9. Single-field correction updates ONLY weight and leaves all else identical", () => {
    const draft = makeDraft(DEMO_NARRATIONS[0].text);
    const res = applyCorrectionUtterance(draft, "Weight 56 kilo hai");

    expect(res.updatedFields).toEqual(["weight_kg"]);
    expect(res.reply).toBe("Weight 56 kilo kar diya. Baaki same hai.");
    expect(res.draft.values.weight_kg).toBe(56);
    expect(res.draft.meta.weight_kg.status).toBe("confirmed");
    expect(res.draft.meta.weight_kg.source_phrase).toBe("56 kilo");

    // Every other field stays identical
    expect(res.draft.values.woman_name).toBe(draft.values.woman_name);
    expect(res.draft.values.pregnancy_month).toBe(draft.values.pregnancy_month);
    expect(res.draft.values.iron_given).toBe(draft.values.iron_given);
    expect(res.draft.values.hemoglobin).toBe(draft.values.hemoglobin);
    expect(res.draft.values.next_visit).toBe(draft.values.next_visit);
    expect(res.draft.values.visit_date).toBe(draft.values.visit_date);
  });

  test("10. Multi-field correction updates both fields", () => {
    const draft = makeDraft(DEMO_NARRATIONS[0].text);
    const res = applyCorrectionUtterance(
      draft,
      "Weight 56 kilo hai, Hemoglobin 11.2 hai"
    );
    expect(res.updatedFields).toEqual(["weight_kg", "hemoglobin"]);
    expect(res.draft.values.weight_kg).toBe(56);
    expect(res.draft.values.hemoglobin).toBe(11.2);
    expect(res.draft.meta.weight_kg.status).toBe("confirmed");
    expect(res.draft.meta.hemoglobin.status).toBe("confirmed");
  });

  test("11. Correction to 'not recorded' updates target field", () => {
    const draft = makeDraft(DEMO_NARRATIONS[0].text);
    const res = applyCorrectionUtterance(draft, "Hemoglobin not recorded");
    expect(res.updatedFields).toEqual(["hemoglobin"]);
    expect(res.draft.values.hemoglobin).toBe("not_recorded");
    expect(res.draft.meta.hemoglobin.status).toBe("not_recorded");
  });

  test("12. Unrecognized correction returns field-name chips", () => {
    const draft = makeDraft(DEMO_NARRATIONS[0].text);
    const res = applyCorrectionUtterance(draft, "kuch aur");
    expect(res.updatedFields).toEqual([]);
    expect(res.reply).toBe("Samajh nahi aaya. Kaun sa badalna hai?");
    expect(res.chips?.length).toBeGreaterThan(0);
  });
});

