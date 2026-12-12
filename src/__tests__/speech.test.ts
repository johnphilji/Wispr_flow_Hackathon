/**
 * Unit tests for speech helpers, error mapping, input_mode transitions, and demo narrations.
 */

import { describe, test, expect } from "vitest";
import {
  classifySpeechError,
  nextInputModeOnEdit,
  SPEECH_LANG_MAP,
} from "../lib/speech";
import { FINALE_COPY } from "../lib/finaleCopy";
import { DEMO_NARRATIONS } from "../data/demo-narrations";

describe("speech helpers", () => {
  test("maps app languages to BCP-47 speech tags", () => {
    expect(SPEECH_LANG_MAP.hi).toBe("hi-IN");
    expect(SPEECH_LANG_MAP.en).toBe("en-IN");
    expect(SPEECH_LANG_MAP.mr).toBe("mr-IN");
  });

  test("ignores aborted error", () => {
    expect(classifySpeechError("aborted")).toBeNull();
  });

  test("every browser error code has a message in all three languages", () => {
    const codes = [
      "not-allowed", "service-not-allowed", "no-speech", "audio-capture",
      "network", "language-not-supported", "something-new",
    ];
    for (const raw of codes) {
      const code = classifySpeechError(raw);
      expect(code).not.toBeNull();
      for (const lang of ["hi", "en", "mr"] as const) {
        expect(FINALE_COPY[lang].voice.err[code!].length).toBeGreaterThan(10);
      }
    }
    expect(FINALE_COPY.hi.voice.err.permission_denied).toContain("ijazat");
    expect(FINALE_COPY.en.voice.err.unsupported_browser).toMatch(/Chrome or Edge/);
  });
});

describe("nextInputModeOnEdit", () => {
  test("typing from empty sets 'typed'", () => {
    expect(nextInputModeOnEdit(null, "Aaj Sunita ke ghar gayi")).toBe("typed");
    expect(nextInputModeOnEdit(null, "   ")).toBeNull();
  });

  test("editing after microphone sets 'microphone_edited'", () => {
    expect(nextInputModeOnEdit("microphone", "Edited text")).toBe("microphone_edited");
    expect(nextInputModeOnEdit("microphone_edited", "Edited again")).toBe("microphone_edited");
  });

  test("editing after simulated stays 'simulated'", () => {
    expect(nextInputModeOnEdit("simulated", "Edited demo text")).toBe("simulated");
  });
});

describe("DEMO_NARRATIONS", () => {
  test("includes complete, incomplete, and Devanagari narrations", () => {
    expect(DEMO_NARRATIONS).toHaveLength(3);
    expect(DEMO_NARRATIONS[0].text).toContain("Hemoglobin 10.5");
    expect(DEMO_NARRATIONS[1].text).toContain("Iron ki goli di hai");
    expect(DEMO_NARRATIONS[2].text).toContain("आज मीना के घर गई");
  });
});

