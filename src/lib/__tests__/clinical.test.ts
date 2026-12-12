/** Referral limits, danger signs, pregnancy dates and the phrases that feed them. */

import { describe, expect, test } from "vitest";
import { handleAnswer, start } from "../dialogue";
import { extractDraft } from "../extract";
import { liveStateToVisitDraft } from "../live/bridge";
import { createInitialLiveState, reconcile } from "../live/reconcile";
import type { UniversalActivity, ReferralRecord, VisitRecord } from "../types";
import { eddFromLmp, monthFromWeeks, readPregnancyDetails } from "../clinical/pregnancy";
import { householdPriorities, RULES, screenForm, screenPregnancy, screenVisit, topLevel } from "../clinical/referralRules";
import { findSigns, presentSigns } from "../clinical/signs";
import { safetyCopy, reasonText } from "../clinical/copy";

const TODAY = "2026-12-12";
const DEMO =
  "Sunita Devi, 32 weeks, weight 56 kg, sorry weight 54 kg, blood pressure 148 by 96, hemoglobin 6.8, complains of blurred vision and headache.";
const live = (...texts: string[]) =>
  texts.reduce((s, text, i) => reconcile(s, { kind: "final", text, t: i }, TODAY), createInitialLiveState(TODAY));
const value = (text: string, field: "blood_pressure" | "hemoglobin" | "weight_kg" | "iron_given" | "pregnancy_month") => {
  const fromLive = live(text).fields[field].value;
  // Both readers must agree: one feeds the live screen, the other typed answers.
  expect(extractDraft(text, "hi").values[field] ?? null).toBe(fromLive);
  return fromLive;
};

describe("readings as they are spoken", () => {
  test.each([
    ["BP ek sau chaalis by nabbe", "140/90"],
    ["bp 140 upon 90", "140/90"],
    ["140 over 90", "140/90"],
    ["BP 120 par 80", "120/80"],
    ["BP 120 80", "120/80"],
    ["बीपी एक सौ चालीस बटा नब्बे", "140/90"],
    ["bp one forty eight by ninety six", "148/96"],
    ["blood pressure one hundred forty over ninety", "140/90"],
    ["रक्तदाब 130/85", "130/85"],
  ])("%s", (text, bp) => expect(value(text, "blood_pressure")).toBe(bp));

  test.each([
    ["hemoglobin nine point two", 9.2],
    ["hemoglobin saat point do", 7.2],
    ["Hb seven point two", 7.2],
  ])("%s", (text, hb) => expect(value(text, "hemoglobin")).toBe(hb));

  test("two numbers that are not a blood pressure", () => {
    expect(value("ghar number 120 par 80 log", "blood_pressure")).toBeNull();
    expect(value("12/08/2026 ko aana", "blood_pressure")).toBeNull();
  });
  test("taking the tablets counts, refusing them does too", () => {
    expect(value("taking iron tablets regularly", "iron_given")).toBe(true);
    expect(value("iron ki goli le rahi hai", "iron_given")).toBe(true);
    expect(value("iron nahi le rahi hai", "iron_given")).toBe(false);
  });
  test("weeks give the month; '2 hafte baad' does not", () => {
    expect(value("32 weeks", "pregnancy_month")).toBe(8);
    expect(value("2 hafte baad aaungi", "pregnancy_month")).toBeNull();
    expect([12, 13, 28, 36, 40].map(monthFromWeeks)).toEqual([3, 3, 7, 9, 9]);
  });
  test("one sentence with everything in it", () => {
    const s = live("Weight 54 kg, blood pressure 130 by 85, hemoglobin nine point two, taking iron tablets regularly");
    expect([s.fields.weight_kg.value, s.fields.blood_pressure.value, s.fields.hemoglobin.value, s.fields.iron_given.value]).toEqual([54, "130/85", 9.2, true]);
    expect(s.ambiguities).toEqual([]);
  });
  test("'change BP to' corrects and keeps the old value", () => {
    const s = live("BP 130 by 80.", "Change BP to 120 by 80");
    expect(s.fields.blood_pressure.value).toBe("120/80");
    expect(s.corrections).toMatchObject([{ field: "blood_pressure", from: "130/80", to: "120/80" }]);
  });
  test("a half-spoken BP is not shown as a reading", () => {
    const s = reconcile(createInitialLiveState(TODAY), { kind: "interim", text: "BP 148", t: 0 }, TODAY);
    expect(s.fields.blood_pressure.value).toBeNull();
  });
});

describe("slips of the tongue", () => {
  test.each(["BP 400", "Hemoglobin 45", "BP 80 by 120"])("%s is asked about, never used", (text) => {
    const d = liveStateToVisitDraft(live(text), "typed", "hi");
    const field = text.startsWith("BP") ? "blood_pressure" : "hemoglobin";
    expect(d.meta[field].status).toBe("needs_check");
    expect(screenVisit(d.values, d.meta, text, TODAY)).toEqual([]);
  });
  test("'Hemoglobin 45' offers 4.5 and takes it only when chosen", () => {
    const first = start(liveStateToVisitDraft(live("Sunita ke ghar gayi, hemoglobin 45"), "typed", "en"));
    const asked = first.messages[first.messages.length - 1];
    expect(asked.text).toContain("Did you mean 4.5?");
    expect(asked.chips?.[0].value).toBe("4.5");
    expect(handleAnswer(first.state, "4.5").state.draft.values.hemoglobin).toBe(4.5);
  });
  test("an odd BP is asked again, in words too", () => {
    const first = start(liveStateToVisitDraft(live("Sunita ke ghar gayi, BP 400"), "typed", "en"));
    expect(first.state.currentField).toBe("blood_pressure");
    const next = handleAnswer(first.state, "140 by 90").state.draft;
    expect(next.values.blood_pressure).toBe("140/90");
    expect(next.meta.blood_pressure.status).toBe("confirmed");
  });
});

describe("danger signs", () => {
  const present = (text: string) => presentSigns(text).map((s) => s.id).sort();
  test.each([
    ["complains of blurred vision and headache", ["blurred_vision", "headache"]],
    ["sir dard aur chakkar aa rahe hain", ["dizziness", "headache"]],
    ["haath aur chehre par soojan hai", ["swelling"]],
    ["बच्चा हिल नहीं रहा, सिर दर्द है", ["headache", "no_movement"]],
    ["धुंधला दिखाई दे रहा है", ["blurred_vision"]],
    ["khoon aa raha hai", ["bleeding"]],
    ["pehle se sir dard hai", ["headache"]],
    ["bukhar nahi utar raha", ["fever"]],
    ["sir dard hai, chakkar nahi", ["headache"]],
  ])("%s", (text, ids) => expect(present(text)).toEqual(ids));

  test.each([
    "chakkar nahi hai",
    "koi soojan nahi hai",
    "khoon nahi aa raha",
    "no bleeding or swelling",
    "सिर में दर्द नहीं है",
    "pehle sir dard tha ab nahi hai",
    "wajan 54 kilo, iron di hai",
  ])("not there: %s", (text) => expect(present(text)).toEqual([]));

  test("the words are kept exactly, with their place", () => {
    const [s] = findSigns("Use Sir dard hai");
    expect(s).toMatchObject({ phrase: "Sir dard", start: 4, end: 12 });
  });
});

describe("pregnancy dates", () => {
  test("the example printed in ASHA Module 6", () => expect(eddFromLmp("2009-12-10")).toBe("2010-09-17"));
  test("last period gives weeks and an expected date, and is not a visit date", () => {
    expect(readPregnancyDetails("Last period 10 August", TODAY)).toEqual({ lmp: "2026-08-10", edd: "2027-05-17", weeks: 17 });
    expect(readPregnancyDetails("आखिरी माहवारी 10 अगस्त", TODAY).lmp).toBe("2026-08-10");
    const s = live("Last period 10 August");
    expect([s.fields.next_visit.value, s.fields.last_visit_date.value, s.fields.visit_date.value]).toEqual([null, null, TODAY]);
  });
  test("a date that cannot be right is not used", () => {
    expect(readPregnancyDetails("LMP 10/01/2025", TODAY)).toEqual({ lmpUnlikely: true });
    expect(readPregnancyDetails("LMP 31 February", TODAY)).toEqual({});
  });
  test("her age, not a child's", () => {
    expect(readPregnancyDetails("umar 17 saal", TODAY).age).toBe(17);
    expect(readPregnancyDetails("2 saal pehle delivery hui", TODAY).age).toBeUndefined();
  });
});

describe("referral limits", () => {
  const ids = (input: Parameters<typeof screenPregnancy>[0]) => screenPregnancy(input).map((h) => h.id);
  test("the demo sentence", () => {
    const d = liveStateToVisitDraft(live(DEMO), "typed", "en");
    expect(d.values).toMatchObject({ woman_name: "Sunita Devi", pregnancy_month: 8, weight_kg: 54, blood_pressure: "148/96", hemoglobin: 6.8 });
    const hits = screenVisit(d.values, d.meta, DEMO, TODAY);
    expect(hits.map((h) => h.id).sort()).toEqual(["high_bp", "severe_anaemia", "sign_blurred_vision", "sign_headache"]);
    expect(topLevel(hits)).toBe("refer_now");
  });
  test("exactly at the limit", () => {
    expect(ids({ bloodPressure: "139/89" })).toEqual([]);
    expect(ids({ bloodPressure: "140/80" })).toEqual(["high_bp"]);
    expect(ids({ bloodPressure: "120/90" })).toEqual(["high_bp"]);
    expect(ids({ hemoglobin: 6.9 })).toEqual(["severe_anaemia"]);
    expect(ids({ hemoglobin: 7 })).toEqual(["anaemia"]);
    expect(ids({ hemoglobin: 11 })).toEqual([]);
    expect(ids({ hemoglobin: "not_recorded" })).toEqual([]);
    expect([18, 19, 40, 41].map((age) => ids({ age }).length)).toEqual([1, 0, 0, 1]);
  });
  test("newborn, mother after delivery, and adults", () => {
    const newborn = (f: Record<string, unknown>) => screenForm("hbnc_hbyc", f).map((h) => h.id);
    expect(newborn({ weight_kg: 1.7, temperature_f: 98.4, feeding_well: true })).toEqual(["newborn_very_low_weight"]);
    expect(newborn({ weight_kg: 2.4 })).toEqual(["newborn_low_weight"]);
    expect(newborn({ weight_kg: 2.5, temperature_f: 99 })).toEqual([]);
    expect(newborn({ temperature_f: 99.1, feeding_well: false, chest_indrawing: true })).toEqual(["newborn_feeding", "newborn_chest", "newborn_fever"]);
    expect(newborn({ feeding_well: "not_recorded", mother_bleeding_pads: 6 })).toEqual(["mother_heavy_bleeding"]);
    expect(screenForm("ncd_cbac", { blood_pressure: "150/85", blood_sugar: 141 }).map((h) => h.id)).toEqual(["adult_high_bp", "high_sugar"]);
  });
  test("every rule names a page and reads in every language", () => {
    for (const id of Object.keys(RULES) as Array<keyof typeof RULES>) {
      expect(RULES[id].page).toMatch(/\d/);
      for (const lang of ["hi", "en", "mr", "kn", "hinglish"] as const) expect(reasonText({ id, level: "refer", evidence: "" }, lang)).toBeTruthy();
    }
  });
  test("no line names an illness or a medicine, or claims a connection", () => {
    const all = JSON.stringify(safetyCopy("en")) + Object.keys(RULES).map((id) => reasonText({ id: id as never, level: "refer", evidence: "" }, "en")).join(" ");
    expect(all).not.toMatch(/eclampsia|sepsis|hypertension|diabetes|tablet|dose|mg\b|compliant|encrypted|synced to/i);
  });
});

describe("who to see first", () => {
  const record = (over: Partial<VisitRecord>): VisitRecord => ({
    id: "r1", created_at: `${TODAY}T08:00:00Z`, updated_at: "", input_mode: "typed", household_id: "h1", confirmed: true,
    values: { visit_date: TODAY, blood_pressure: "150/95" }, meta: {}, ...over,
  });
  const referral = (over: Partial<ReferralRecord>) =>
    ({ id: "x", household_id: "h1", referral_date: TODAY, status: "referred", flags: [{ id: "high_bp", level: "refer_now", evidence: "150/95" }], ...over }) as ReferralRecord;
  const run = (records: VisitRecord[], referrals: ReferralRecord[] = [], activities: UniversalActivity[] = []) =>
    householdPriorities({ records, referrals, activities }).get("h1");

  test("stays until somebody confirms she was seen", () => {
    expect(run([record({})])).toMatchObject({ level: "refer_now", referred: false });
    expect(run([record({})], [referral({})])).toMatchObject({ referred: true });
    expect(run([record({})], [referral({ status: "attended" })])).toBeUndefined();
    // An older or ordinary referral settles nothing
    expect(run([record({})], [referral({ status: "attended", referral_date: "2026-12-01" })])).toBeDefined();
    expect(run([record({})], [referral({ status: "attended", flags: undefined })])).toBeDefined();
  });
  test("a later clear visit ends it; an unconfirmed one does not count", () => {
    const clear = record({ id: "r2", created_at: "2026-12-13T08:00:00Z", values: { visit_date: "2026-12-13", blood_pressure: "118/76" } });
    expect(run([record({}), clear])).toBeUndefined();
    expect(run([record({}), { ...clear, confirmed: false }])).toBeDefined();
  });
  test("a later visit without a BP does not clear a high one", () => {
    const silent = record({ id: "r2", created_at: "2026-12-13T08:00:00Z", values: { visit_date: "2026-12-13", weight_kg: 54 } });
    expect(run([record({}), silent])).toBeDefined();
  });
});
