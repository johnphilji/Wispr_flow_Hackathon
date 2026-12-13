/** "Hey Saathi". The sentences are what the Hindi model really wrote for test audio, 13 Dec 2026. */

import { expect, test } from "vitest";
import { commandAfterCall, isWakeCall } from "../voice/wakeWord";
import { findTerms } from "../glossary";
import { parseGuideCommand } from "../guide/commands";

test("the call needs both words, at the start", () => {
  for (const s of ["हे साथी", "हेलो साथी", "सुनो साथी", "हे साथी सुनो सुनो"]) expect(isWakeCall(s)).toBe(true);
  // Ordinary talk and recordings of real Hindi speakers.
  for (const s of ["", "साथी", "हे", "साथी हे", "साथी है", "[unk] साथी", "सुनो", "सुनो हे", "हेलो"]) expect(isWakeCall(s)).toBe(false);
});

test("a command in the same breath is kept", () => {
  expect(commandAfterCall("से साथ ही मेरा शेड्यूल बताओ")).toBe("मेरा शेड्यूल बताओ");
  expect(commandAfterCall("ही साथ ही मेरा शेड्यूल बताओ")).toBe("मेरा शेड्यूल बताओ");
  expect(commandAfterCall("साथ ही मेरा शेड्यूल बताओ")).toBe("मेरा शेड्यूल बताओ");
  expect(commandAfterCall("से साथ ही सुनीता की विजिट शुरू करो")).toBe("सुनीता की विजिट शुरू करो");
  for (const s of ["से साथ ही", "हेलो साथी", "सुनो साथ थी", "", "आज सुनीता के घर गई"]) expect(commandAfterCall(s)).toBeNull();
  expect(parseGuideCommand(commandAfterCall("से साथ ही मेरा शेड्यूल बताओ")!).kind).not.toBe("unknown");
});

test("sentences heard in the full test are understood", () => {
  expect(parseGuideCommand("परिवार की सूची खोलो")).toMatchObject({ kind: "page", page: "households" });
  expect(parseGuideCommand("sunita ka ghar kholo")).toMatchObject({ kind: "open_household", name: "sunita" });
  const r = findTerms("एनीमिया क्या होता है");
  expect(r.exact && r.hits[0].term).toBe("Anaemia");
});
