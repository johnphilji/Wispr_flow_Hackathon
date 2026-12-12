/** The same scenarios /stress-test shows, so the page and the suite cannot drift apart. */

import { describe, expect, test } from "vitest";
import { recordedFields, runScenario, runSteps, STRESS_SCENARIOS } from "../stressScenarios";

describe("mentor stress-test scenarios", () => {
  // A month end and a leap-year February catch date arithmetic that only works mid-month.
  for (const today of ["2026-12-13", "2026-12-30", "2028-02-28"]) {
    test.each(STRESS_SCENARIOS.map((s) => [s.id, s] as const))(`${today}: %s`, (_id, scenario) => {
      const result = runScenario(scenario, today);
      const { fields, corrections, questions } = result;
      expect({ fields, corrections, questions }).toEqual(scenario.expect(today));
      expect(result.pass).toBe(true);
    });
  }

  test("a wrong result is reported as a failure, not hidden", () => {
    const broken = {
      ...STRESS_SCENARIOS[0],
      expect: () => ({ fields: { weight_kg: 99 }, corrections: [], questions: 1 }),
    };
    expect(runScenario(broken, "2026-12-13")).toMatchObject({
      pass: false,
      passed: { fields: false, corrections: true, questions: false },
    });
  });
});

describe("Marathi corrections", () => {
  const run = (...texts: string[]) => {
    const s = runSteps(texts.map((text) => ({ kind: "final" as const, text })), "2026-12-13");
    return { ...recordedFields(s), asks: s.ambiguities.length };
  };

  test.each([
    [["वजन 54 किलो आहे", "54 नाही, 56 किलो"], { weight_kg: 56, asks: 0 }],
    [["वजन 54 किलो, म्हणजे 56 किलो"], { weight_kg: 56, asks: 0 }],
    [["वजन ५४ किलो नाही ५६ किलो"], { weight_kg: 56, asks: 0 }],
    [["सातवा महिना नाही आठवा महिना"], { pregnancy_month: 8, asks: 0 }],
    [["पुढची भेट उद्या नाही परवा"], { next_visit: "2026-12-15", asks: 0 }],
  ])("%j", (texts, expected) => expect(run(...texts)).toEqual(expected));

  test("a trailing negation is not a correction of the next value", () => {
    expect(run("वजन 54 किलो. लोहाची गोळी दिली नाही वजन 56 किलो")).toEqual({
      weight_kg: 54, iron_given: false, asks: 1,
    });
  });
});
