/**
 * Unit tests for rule-based extraction (src/lib/extract.ts)
 * and Hindi number parsing (src/lib/hindiNumbers.ts).
 */

import { describe, test, expect } from "vitest";
import { extractDraft } from "../extract";
import { parseHindiNumber } from "../hindiNumbers";
import { addDaysISO, todayISO } from "../dates";
import { DEMO_NARRATIONS } from "../../data/demo-narrations";

const FIXED_NOW = new Date(2026, 10, 28, 12, 0, 0); // 28 Nov 2026 local

describe("hindiNumbers", () => {
  test("parses Roman and Devanagari Hindi number words 1-100", () => {
    expect(parseHindiNumber("chauvan")).toBe(54);
    expect(parseHindiNumber("चौवन")).toBe(54);
    expect(parseHindiNumber("chhappan")).toBe(56);
    expect(parseHindiNumber("छप्पन")).toBe(56);
    expect(parseHindiNumber("adtalis")).toBe(48);
    expect(parseHindiNumber("अड़तालीस")).toBe(48);
    expect(parseHindiNumber("pachaas")).toBe(50);
    expect(parseHindiNumber("पचास")).toBe(50);
    expect(parseHindiNumber("baasath")).toBe(62);
    expect(parseHindiNumber("बासठ")).toBe(62);
  });

  test("parses Devanagari and decimal digits", () => {
    expect(parseHindiNumber("५४")).toBe(54);
    expect(parseHindiNumber("१०.५")).toBe(10.5);
    expect(parseHindiNumber("48.2")).toBe(48.2);
  });
});

describe("extractDraft", () => {
  test("1. Demo narration (a) complete", () => {
    const { values, meta } = extractDraft(DEMO_NARRATIONS[0].text, "hi", FIXED_NOW);
    expect(values.woman_name).toBe("Sunita");
    expect(meta.woman_name.source_phrase).toBe("Sunita ke ghar");
    expect(values.pregnancy_month).toBe(7);
    expect(meta.pregnancy_month.status).toBe("extracted");
    expect(values.weight_kg).toBe(54);
    expect(values.hemoglobin).toBe(10.5);
    expect(values.iron_given).toBe(true);
    expect(values.next_visit).toBe(addDaysISO(todayISO(FIXED_NOW), 7));
    expect(meta.next_visit.status).toBe("assumed");
    expect(values.visit_date).toBe(todayISO(FIXED_NOW));
    expect(meta.visit_date.status).toBe("assumed");
  });

  test("2. Demo narration (b) incomplete", () => {
    const { values, meta } = extractDraft(DEMO_NARRATIONS[1].text, "hi", FIXED_NOW);
    expect(values.woman_name).toBe("Sunita");
    expect(values.pregnancy_month).toBe(7);
    expect(values.weight_kg).toBe(54);
    expect(values.iron_given).toBe(true);
    expect(values.next_visit).toBe(addDaysISO(todayISO(FIXED_NOW), 7));
    expect(meta.next_visit.status).toBe("assumed");
    expect(values.hemoglobin).toBeUndefined();
    expect(meta.hemoglobin.status).toBe("missing");
  });

  test("3. Demo narration (c) Devanagari", () => {
    const { values, meta } = extractDraft(DEMO_NARRATIONS[2].text, "hi", FIXED_NOW);
    expect(values.woman_name).toBe("मीना");
    expect(values.pregnancy_month).toBe(5);
    expect(values.weight_kg).toBe(48);
    expect(values.iron_given).toBe(true);
    expect(values.next_visit).toBeUndefined();
    expect(meta.next_visit.status).toBe("missing");
    expect(values.hemoglobin).toBeUndefined();
    expect(meta.hemoglobin.status).toBe("missing");
  });

  test("4. Extracts weight from Hindi number words (Roman & Devanagari)", () => {
    const r1 = extractDraft("Wajan chauvan kilo hai.", "hi", FIXED_NOW);
    expect(r1.values.weight_kg).toBe(54);
    expect(r1.meta.weight_kg.status).toBe("extracted");

    const r2 = extractDraft("वज़न अड़तालीस किलो है।", "hi", FIXED_NOW);
    expect(r2.values.weight_kg).toBe(48);
  });

  test("5. Negated iron statement yields false", () => {
    const { values, meta } = extractDraft("Iron ki goli nahi di hai.", "hi", FIXED_NOW);
    expect(values.iron_given).toBe(false);
    expect(meta.iron_given.status).toBe("extracted");
    expect(meta.iron_given.source_phrase).toBe("Iron ki goli nahi di hai");
  });

  test("6. Negated Devanagari iron statement yields false", () => {
    const { values } = extractDraft("आयरन की गोली नहीं दी।", "hi", FIXED_NOW);
    expect(values.iron_given).toBe(false);
  });

  test("7. No name present leaves woman_name missing", () => {
    const { values, meta } = extractDraft("Aaj ghar gayi thi, wajan 52 kg hai.", "hi", FIXED_NOW);
    expect(values.woman_name).toBeUndefined();
    expect(meta.woman_name.status).toBe("missing");
  });

  test("8. Typo check: weight under 25 or over 150 gets needs_check", () => {
    const low = extractDraft("Weight 18 kg hai.", "hi", FIXED_NOW);
    expect(low.values.weight_kg).toBe(18);
    expect(low.meta.weight_kg.status).toBe("needs_check");

    const high = extractDraft("Wajan 165 kilo hai.", "hi", FIXED_NOW);
    expect(high.values.weight_kg).toBe(165);
    expect(high.meta.weight_kg.status).toBe("needs_check");
  });

  test("9. Typo check: pregnancy month outside 1-9 gets needs_check", () => {
    const { values, meta } = extractDraft("11 mahina chal raha hai.", "hi", FIXED_NOW);
    expect(values.pregnancy_month).toBe(11);
    expect(meta.pregnancy_month.status).toBe("needs_check");
  });

  test("10. Explicit Hb not checked sets not_recorded", () => {
    const { values, meta } = extractDraft("Hemoglobin check nahi hua.", "hi", FIXED_NOW);
    expect(values.hemoglobin).toBe("not_recorded");
    expect(meta.hemoglobin.status).toBe("not_recorded");
    expect(meta.hemoglobin.source_phrase).toBe("Hemoglobin check nahi hua");
  });

  test("11. Two numbers in one sentence and mixed scripts", () => {
    const { values } = extractDraft("7th month chal raha hai, वजन ५४.५ किलो और BP 120/80 है।", "hi", FIXED_NOW);
    expect(values.pregnancy_month).toBe(7);
    expect(values.weight_kg).toBe(54.5);
    expect(values.blood_pressure).toBe("120/80");
  });

  test("12. Next visit kal, parso, and N din baad", () => {
    const base = todayISO(FIXED_NOW);
    expect(extractDraft("Kal phir aana hai.", "hi", FIXED_NOW).values.next_visit).toBe(addDaysISO(base, 1));
    expect(extractDraft("Parso jaana hai.", "hi", FIXED_NOW).values.next_visit).toBe(addDaysISO(base, 2));
    expect(extractDraft("5 din baad jaana hai.", "hi", FIXED_NOW).values.next_visit).toBe(addDaysISO(base, 5));
  });

  test("13. Self-correction in speech picks corrected value", () => {
    const r = extractDraft(
      "Saatva mahina nahi, aathva mahina. Wajan 52 kilo nahi, 54 kilo hai.",
      "hi",
      FIXED_NOW
    );
    expect(r.values.pregnancy_month).toBe(8);
    expect(r.meta.pregnancy_month.source_phrase).toBe("aathva mahina");
    expect(r.values.weight_kg).toBe(54);
    expect(r.meta.weight_kg.source_phrase).toBe("54 kilo");
  });
});

