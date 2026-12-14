import { expect, test } from "vitest";
import { getTranslations } from "../i18n";

const t = getTranslations("kn");
const latin = (s: string) => s.replace(/Hb|HBNC|PDF|WhatsApp|Drive|ANM/g, "").match(/[A-Za-z]{2,}/g);

test("the screens used every day are in Kannada", () => {
  for (const part of [t.stepper, t.visit, t.confirm, t.fields, t.households, t.followups, t.registerList, t.finale.cont])
    for (const s of Object.values(part)) if (typeof s === "string") expect(latin(s), s).toBeNull();
});

test("numbers and names stay exactly as they are", () => {
  expect(t.households.showingCount(2, 5)).toBe("5ರಲ್ಲಿ 2 ಕುಟುಂಬ");
  expect(t.finale.visit.isThis("Sunita Sharma")).toContain("Sunita Sharma");
});
