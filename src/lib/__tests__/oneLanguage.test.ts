/** @vitest-environment jsdom */
/** One language at a time: Hindi in Hindi letters, English without Hindi, and nothing lost on the way. */

import { afterEach, expect, test } from "vitest";
import fs from "fs";
import path from "path";
import { formatDisplayDate } from "../dates";
import { parseForm } from "../forms/parse";
import { FORMS, pick } from "../forms/schemas";
import { parseGuideCommand } from "../guide/commands";
import { hindiText, unknownHindiWords } from "../hindiCopy";
import { getLocaleStrings, getTranslations } from "../i18n";
import { safetyCopy } from "../clinical/copy";
import { formCopy } from "../forms/copy";
import { wakeCopy } from "../tourCopy";
import { SPOKEN_WORDS } from "../voice/spoken/words";
import { UI_WORDS, ui } from "../uiWords";

const texts = (v: unknown): string[] =>
  typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(texts) : [];

afterEach(() => localStorage.clear());

test("Hindi copy is in Hindi letters; only short forms and units stay", () => {
  const all = [getTranslations("hi"), getLocaleStrings("hi"), safetyCopy("hi"), formCopy("hi"), wakeCopy("hi"), UI_WORDS.map((w) => ui("hi", w))].flatMap(texts);
  const left = all.flatMap((s) => s.replace(/\{\w+\}/g, "").match(/[A-Za-z]*[a-z]{3,}[A-Za-z]*/g) ?? []);
  expect(Array.from(new Set(left)).filter((w) => !/^(?:json|csv|mmHg)$/i.test(w))).toEqual([]);
});

test("no Hindi word is spelled by guessing", () => {
  expect(unknownHindiWords()).toEqual([]);
});

test("English copy has no Hindi in it", () => {
  const hindi = /\b(?:aaj|mujhe|kya|kaam|karna|hai|hain|nahi|karein|boliye|ghar|kilo)\b/i;
  const en = [getTranslations("en"), getLocaleStrings("en")].flatMap(texts).filter((s) => hindi.test(s) && !/Hinglish|Corrections like/.test(s));
  expect(en).toEqual([]);
  expect(texts(getLocaleStrings("hinglish")).filter((s) => /[\u0900-\u097f]/.test(s))).toEqual([]);
});

test("names, addresses and values inside a sentence are never respelled", () => {
  expect(hindiText("Sunita Sharma ka ghar kholo", ["Sunita Sharma"])).toBe("Sunita Sharma का घर खोलो");
  expect(getTranslations("hi").guide.opening("Xyzabc Devi")).toContain("Xyzabc Devi");
  expect(hindiText("a@b.in par bheja")).toContain("a@b.in");
  expect(SPOKEN_WORDS.size).toBeGreaterThan(900);
});

test("the Hindi example on every form is read the same as the Hinglish one", () => {
  for (const f of FORMS) {
    const now = new Date(2026, 11, 13);
    const read = (s: string) => Object.fromEntries(Object.entries(parseForm(f, s, now)).filter(([, r]) => typeof r.value !== "string" || /^\d/.test(String(r.value))).map(([k, r]) => [k, r.value]));
    expect(read(pick(f.example, "hi"))).toEqual(read(pick(f.example, "hinglish")));
  }
});

test("Hindi example commands are understood", () => {
  for (const say of getTranslations("hi").guide.examples) expect(parseGuideCommand(say).kind, say).not.toBe("unknown");
});

test("dates follow the language chosen on the phone", () => {
  expect(formatDisplayDate("2026-12-13")).toBe("13 Dec 2026");
  localStorage.setItem("asha.lang", "hi");
  expect(formatDisplayDate("2026-12-13")).toBe("13 दिसंबर 2026");
  localStorage.setItem("asha.lang", "en");
  expect(formatDisplayDate("2026-12-13")).toBe("13 Dec 2026");
});

test("screens do not choose words by testing for English", () => {
  const menu = ["src/app/referrals/page.tsx", "src/app/households/page.tsx", "src/app/households/view/page.tsx", "src/components/FollowUpPanel.tsx", "src/components/VisitComparisonCard.tsx", "src/components/live/LiveRecord.tsx"];
  for (const f of menu) expect(fs.readFileSync(path.join(process.cwd(), f), "utf8"), f).not.toMatch(/lang === "en"/);
});
