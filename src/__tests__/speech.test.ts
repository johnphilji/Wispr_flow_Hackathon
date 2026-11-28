/**
 * Unit tests for speech helpers, error mapping, input_mode transitions, and demo narrations.
 */

import { describe, test, expect } from "vitest";
import {
  mapSpeechError,
  nextInputModeOnEdit,
  SPEECH_LANG_MAP,
  UNSUPPORTED_BROWSER_MESSAGE,
} from "../lib/speech";
import { DEMO_NARRATIONS } from "../data/demo-narrations";

describe("speech helpers", () => {
  test("maps app languages to BCP-47 speech tags", () => {
    expect(SPEECH_LANG_MAP.hi).toBe("hi-IN");
    expect(SPEECH_LANG_MAP.en).toBe("en-IN");
    expect(SPEECH_LANG_MAP.mr).toBe("mr-IN");
  });

  test("ignores aborted error", () => {
    expect(mapSpeechError("aborted")).toBeNull();
  });

  test("maps not-allowed, no-speech, audio-capture, and network errors to friendly messages", () => {
    expect(mapSpeechError("not-allowed")).toContain("Mic ki ijazat nahi mili");
    expect(mapSpeechError("no-speech")).toContain("Awaaz sunai nahi di");
    expect(mapSpeechError("audio-capture")).toContain("Microphone nahi mila");
    expect(mapSpeechError("network")).toContain("internet chahiye");
  });

  test("unsupported browser message recommends Chrome or Edge", () => {
    expect(UNSUPPORTED_BROWSER_MESSAGE).toContain("Chrome");
    expect(UNSUPPORTED_BROWSER_MESSAGE).toContain("Edge");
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

