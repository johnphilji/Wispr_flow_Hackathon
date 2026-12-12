/**
 * What the two offline recognisers really wrote when test sentences were played to them
 * (synthetic voices, 12 Dec 2026). Not typed guesses: keep the odd spellings exactly as they are.
 */

import { describe, expect, test } from "vitest";
import { readPregnancyDetails } from "../clinical/pregnancy";
import { screenVisit } from "../clinical/referralRules";
import { parseGuideCommand } from "../guide/commands";
import { liveStateToVisitDraft } from "../live/bridge";
import { createInitialLiveState, reconcile } from "../live/reconcile";
import { findHouseholdsByName } from "../nameMatch";
import type { HouseholdProfile } from "../types";

const DAY = "2026-12-12";
const read = (text: string) =>
  liveStateToVisitDraft(reconcile(createInitialLiveState(DAY), { kind: "final", text, t: 0 }, DAY), "microphone", "hi");
const flags = (text: string) => {
  const d = read(text);
  return screenVisit(d.values, d.meta, text, DAY).map((h) => h.id);
};

describe("a whole visit in one breath", () => {
  test("English", () => {
    const heard =
      "thirty two weeks wait fifty six kilos sorry wait fifty four kilos blood pressure one forty eight by ninety six he may globe and six point eight complains of bird vision and headache";
    const d = read(heard);
    expect(d.values).toMatchObject({ pregnancy_month: 8, weight_kg: 54, blood_pressure: "148/96", hemoglobin: 6.8 });
    expect(Object.values(d.meta).some((m) => m.status === "needs_check")).toBe(false);
    expect(readPregnancyDetails(heard, DAY).weeks).toBe(32);
    expect(flags(heard)).toEqual(["sign_blurred_vision", "high_bp", "severe_anaemia", "sign_headache"]);
  });
  test("the same sound, heard a little differently the second time", () => {
    const heard =
      "surrey two weeks wait sixty six kilos sorry wait fifty four killer's blood pressure one forty eight by ninety six he may globe and six point eight complaints of birds vision and headache";
    expect(read(heard).values).toMatchObject({ pregnancy_month: 8, weight_kg: 54, blood_pressure: "148/96", hemoglobin: 6.8 });
    expect(flags(heard)).toEqual(["sign_blurred_vision", "high_bp", "severe_anaemia", "sign_headache"]);
  });
  test("Hindi", () => {
    const heard =
      "बत्तीस हफ्ते की गर्भवती है वजन छप्पन किलो नहीं नहीं वजन चौवन किलो ब्लड प्रेशर एक सौ अड़तालीस पता छियानवे है हीमोग्लोबिन छः प्वाइंट आठ है धुंधला देख रहा है और सिर में दर्द है";
    expect(read(heard).values).toMatchObject({ pregnancy_month: 8, weight_kg: 54, blood_pressure: "148/96", hemoglobin: 6.8 });
    expect(flags(heard)).toEqual(["sign_blurred_vision", "high_bp", "severe_anaemia", "sign_headache"]);
  });
});

describe("single values", () => {
  test.each([
    ["wait fifty four kilos", 54],
    ["wait fifty four tigers", 54],
    ["her weight is sixty one kilograms", 61],
    ["wait fifty six k g sorry wait fifty four cagey", 54],
    ["दर्जन चौवन किलो है", 54],
  ])("weight: %s", (text, kg) => expect(read(text).values).toMatchObject({ weight_kg: kg }));

  test.each([
    ["he more globe in six point eight", 6.8],
    ["hemoglobin is nine point five", 9.5],
    ["हीमोग्लोबिन साढ़े नौ है", 9.5],
  ])("hemoglobin: %s", (text, hb) => expect(read(text).values.hemoglobin).toBe(hb));

  test.each([
    ["p p one sixty over one ten", "160/110"],
    ["ब्लड प्रेशर एक सौ चालीस बता नब्बे", "140/90"],
    ["बीती एक सौ अड़तालीस पता छियानवे है", "148/96"],
  ])("blood pressure: %s", (text, bp) => expect(read(text).values.blood_pressure).toBe(bp));

  test("surrey two weeks is thirty two", () => expect(readPregnancyDetails("surrey two weeks pregnant", DAY).weeks).toBe(32));

  test("ordinary waiting is not a weight, and 54 is never a month", () => {
    expect(read("wait thirty minutes").values.weight_kg).toBeUndefined();
    expect(read("please wait, I am coming").values.weight_kg).toBeUndefined();
    expect(read("thirty two weeks sorry fifty four").values.pregnancy_month).toBe(8);
  });
});

describe("commands and names", () => {
  test.each([
    ["मेरे शेड्यूल बताओ", { kind: "list", scope: "today", open: false }],
    ["सबसे पहले कहां जाना है", { kind: "list", scope: "priority", open: false }],
    ["ऑफलाइन मोड चालू करो", { kind: "offline", on: true }],
    ["रेफरल बनाओ", { kind: "refer" }],
    ["make reference", { kind: "refer" }],
    ["generic referral", { kind: "refer" }],
    ["सुनीता के विजिट शुरू करो", { kind: "start_visit", name: "सुनीता" }],
  ])("%s", (text, command) => expect(parseGuideCommand(text)).toEqual(command));

  test("a name in pieces is offered as a question, never taken as certain", () => {
    const homes = ["Sunita Sharma", "Kamla Devi", "Pooja Verma"].map((name, i) => ({ id: String(i), name })) as HouseholdProfile[];
    for (const heard of ["soon eater", "first soon either", "soon either"]) {
      const m = findHouseholdsByName(heard, homes);
      expect([m.exact, m.households.map((h) => h.name)]).toEqual([false, ["Sunita Sharma"]]);
    }
    expect(findHouseholdsByName("florida", homes).households).toEqual([]);
  });
});
