/**
 * Unit tests for temporal grounder (src/lib/live/grounder.ts)
 * and Hindi fractional numbers (src/lib/hindiNumbers.ts).
 * Fixed reference date: 2026-11-28 (Saturday).
 */

import { describe, test, expect } from "vitest";
import { groundTemporal, addMonthsClamped } from "../grounder";
import { parseHindiNumber } from "../../hindiNumbers";

const REF = "2026-11-28"; // Saturday

describe("hindiNumbers fractions & cardinals", () => {
  test.each([
    ["dhai", 2.5],
    ["ढाई", 2.5],
    ["dedh", 1.5],
    ["डेढ़", 1.5],
    ["saadhe pachaas", 50.5],
    ["साढ़े पचास", 50.5],
    ["sawa do", 2.25],
    ["सवा दो", 2.25],
    ["paune do", 1.75],
    ["पौने दो", 1.75],
    ["chauvan", 54],
    ["chhappan", 56],
    ["adtalis", 48],
  ])("parseHindiNumber(%s) -> %s", (input, expected) => {
    expect(parseHindiNumber(input)).toBe(expected);
  });
});

describe("groundTemporal", () => {
  test.each([
    ["aaj", undefined, undefined, "2026-11-28"],
    ["आज", undefined, undefined, "2026-11-28"],
    ["kal", "future", undefined, "2026-11-29"],
    ["कल", "future", undefined, "2026-11-29"],
    ["kal", "past", undefined, "2026-11-27"],
    ["कल", "past", undefined, "2026-11-27"],
    ["parso", "future", undefined, "2026-11-30"],
    ["परसों", "future", undefined, "2026-11-30"],
    ["parso", "past", undefined, "2026-11-26"],
    ["teen hafte pehle", undefined, undefined, "2026-11-07"],
    ["तीन हफ्ते पहले", undefined, undefined, "2026-11-07"],
    ["chaar hafte pehle", undefined, undefined, "2026-10-31"],
    ["do mahine pehle", undefined, undefined, "2026-09-28"],
    ["ek mahine baad", undefined, undefined, "2026-12-28"],
    ["5 din baad", undefined, undefined, "2026-12-03"],
    ["5 दिन बाद", undefined, undefined, "2026-12-03"],
    ["2 din pehle", undefined, undefined, "2026-11-26"],
    ["agle hafte", undefined, undefined, "2026-12-05"],
    ["अगले हफ्ते", undefined, undefined, "2026-12-05"],
    ["pichhle hafte", undefined, undefined, "2026-11-21"],
    ["पिछले हफ्ते", undefined, undefined, "2026-11-21"],
    ["pichhle Somvar", undefined, undefined, "2026-11-23"],
    ["पिछले सोमवार", undefined, undefined, "2026-11-23"],
    ["agle Mangalvar", undefined, undefined, "2026-12-01"],
    ["अगले मंगलवार", undefined, undefined, "2026-12-01"],
    ["agle Shanivar", undefined, undefined, "2026-12-05"], // strictly after Saturday
    ["pichhle Shanivar", undefined, undefined, "2026-11-21"], // strictly before Saturday
    ["12 October", undefined, undefined, "2026-10-12"],
    ["12 अक्टूबर", undefined, undefined, "2026-10-12"],
    ["5 December", undefined, undefined, "2026-12-05"],
    ["12/10", undefined, undefined, "2026-10-12"],
  ] as const)(
    "groundTemporal(%s, dir=%s) -> %s",
    (phrase, dir, ctx, expected) => {
      const res = groundTemporal(phrase, REF, dir, ctx);
      expect(res.kind).toBe("resolved");
      if (res.kind === "resolved") {
        expect(res.date).toBe(expected);
      }
    }
  );

  test("month-end clamp on 2026-03-31 minus 1 month -> 2026-02-28", () => {
    expect(addMonthsClamped("2026-03-31", -1)).toBe("2026-02-28");
    const res = groundTemporal("ek mahine pehle", "2026-03-31");
    expect(res.kind).toBe("resolved");
    if (res.kind === "resolved") {
      expect(res.date).toBe("2026-02-28");
    }
  });

  test("infers direction from context tense markers when direction not given", () => {
    const past = groundTemporal("kal", REF, null, "kal gayi thi");
    expect(past.kind).toBe("resolved");
    if (past.kind === "resolved") expect(past.date).toBe("2026-11-27");

    const future = groundTemporal("kal", REF, null, "kal jaana hai");
    expect(future.kind).toBe("resolved");
    if (future.kind === "resolved") expect(future.date).toBe("2026-11-29");
  });

  test("emits Ambiguity for kal with no direction and no tense context", () => {
    const res = groundTemporal("kal", REF, null, "kal");
    expect(res.kind).toBe("ambiguity");
    if (res.kind === "ambiguity") {
      expect(res.ambiguity.question).toBe("Kal matlab beeta hua ya aane wala?");
      expect(res.ambiguity.options).toHaveLength(2);
    }
  });
});

