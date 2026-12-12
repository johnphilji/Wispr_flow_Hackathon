// @vitest-environment jsdom
/** Fault injection for createVoiceSession: every way a browser can end or fail recognition. */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  createVoiceSession,
  MAX_NETWORK_RETRIES,
  MAX_SILENT_RESTARTS,
  type VoiceErrorCode,
  type VoiceStatus,
} from "../speech";
import { createInitialLiveState, reconcile } from "../live/reconcile";
import type { AsrEvent } from "../live/types";
import { FakeRecognition, installFakeRecognition, removeRecognition } from "../../test/fakeRecognition";

function open(mode: "continuous" | "single" = "continuous") {
  const events: AsrEvent[] = [];
  const statuses: VoiceStatus[] = [];
  const errors: Array<VoiceErrorCode | null> = [];
  const session = createVoiceSession({
    lang: "hi",
    mode,
    onEvent: (e) => events.push(e),
    onStatus: (s) => statuses.push(s),
    onError: (e) => errors.push(e),
  });
  session.start();
  return {
    session,
    finals: () => events.filter((e) => e.kind === "final").map((e) => e.text),
    events,
    status: () => statuses[statuses.length - 1],
    statuses,
    error: () => errors[errors.length - 1],
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  installFakeRecognition();
});
afterEach(() => vi.useRealTimers());

describe("voice session failures", () => {
  test("unsupported browser is reported, not thrown", () => {
    removeRecognition();
    const v = open();
    expect(v.error()).toBe("unsupported_browser");
    expect(v.status()).toBe("error");
  });

  test.each([
    ["not-allowed", "permission_denied"],
    ["service-not-allowed", "service_unavailable"],
    ["audio-capture", "no_microphone"],
    ["language-not-supported", "language_unsupported"],
    ["something-new", "unknown"],
  ] as const)("%s stops at once as %s and does not retry", (raw, code) => {
    const v = open();
    FakeRecognition.last.fail(raw);
    vi.advanceTimersByTime(60_000);
    expect(v.error()).toBe(code);
    expect(v.status()).toBe("error");
    expect(FakeRecognition.instances).toHaveLength(1);
  });

  test("network failure retries a few times, keeps the text, then says so", () => {
    const v = open();
    FakeRecognition.last.hear("wajan 54 kilo", true);
    for (let i = 0; i <= MAX_NETWORK_RETRIES; i++) {
      FakeRecognition.last.fail("network");
      vi.advanceTimersByTime(10_000);
    }
    expect(FakeRecognition.instances).toHaveLength(MAX_NETWORK_RETRIES + 1);
    expect(v.error()).toBe("network");
    expect(v.status()).toBe("error");
    expect(v.finals()).toEqual(["wajan 54 kilo"]);
  });

  test("a network blip recovers without the worker doing anything", () => {
    const v = open();
    FakeRecognition.last.fail("network");
    expect(v.status()).toBe("reconnecting");
    vi.advanceTimersByTime(1000);
    FakeRecognition.last.hear("iron ki goli di hai", true);
    expect(v.status()).toBe("listening");
    expect(v.error()).toBeNull();
    expect(v.finals()).toEqual(["iron ki goli di hai"]);
  });

  test("no-speech hints while the mic stays open, then gives up", () => {
    const v = open();
    FakeRecognition.last.fail("no-speech");
    expect(v.error()).toBe("no_speech");
    expect(v.status()).toBe("reconnecting");
    for (let i = 0; i < MAX_SILENT_RESTARTS; i++) {
      vi.advanceTimersByTime(500);
      FakeRecognition.last.fail("no-speech");
    }
    expect(v.status()).toBe("error");
    expect(v.error()).toBe("no_speech");
  });

  test("a recogniser that refuses to start is reported", () => {
    FakeRecognition.throwOnStart = true;
    const v = open();
    expect(v.error()).toBe("start_failed");
  });
});

describe("no recognised text is lost", () => {
  test("an unexpected stop reconnects and earlier text survives", () => {
    const v = open();
    FakeRecognition.last.hear("Sunita ke ghar gayi", true);
    FakeRecognition.last.end();
    expect(v.status()).toBe("reconnecting");
    vi.advanceTimersByTime(300);
    expect(FakeRecognition.instances).toHaveLength(2);
    FakeRecognition.last.hear("wajan 54 kilo", true);

    let live = createInitialLiveState("2026-12-12");
    for (const e of v.events) live = reconcile(live, e, "2026-12-12");
    expect(live.finalText).toBe("Sunita ke ghar gayi wajan 54 kilo");
    expect(live.fields.weight_kg.value).toBe(54);
  });

  test("words still in progress are kept when the browser closes the mic", () => {
    const v = open();
    FakeRecognition.last.hear("hemoglobin 10.5", false);
    FakeRecognition.last.end();
    expect(v.finals()).toEqual(["hemoglobin 10.5"]);
  });

  test("stop keeps the last words even if the browser never reports the end", () => {
    const v = open();
    FakeRecognition.last.hear("agli visit parso", false);
    v.session.stop();
    expect(v.status()).toBe("stopping");
    vi.advanceTimersByTime(2000);
    expect(v.finals()).toEqual(["agli visit parso"]);
    expect(v.status()).toBe("idle");
    vi.advanceTimersByTime(10_000);
    expect(FakeRecognition.instances).toHaveLength(1);
  });
});

describe("nothing is counted twice", () => {
  test("a repeated final result is emitted once", () => {
    const v = open();
    FakeRecognition.last.hear("wajan 54 kilo", true);
    FakeRecognition.last.hear("wajan 54 kilo", true);
    expect(v.finals()).toEqual(["wajan 54 kilo"]);
  });

  test("Android's growing finals join into one sentence", () => {
    const v = open();
    for (const text of ["wajan", "wajan 54", "wajan 54 kilo hai"]) FakeRecognition.last.hear(text, true);
    expect(v.finals().join(" ")).toBe("wajan 54 kilo hai");
  });

  test("a closed recogniser cannot speak into the next session", () => {
    const v = open();
    const old = FakeRecognition.last;
    const lateResult = old.onresult;
    const lateEnd = old.onend;
    v.session.abort();
    v.session.start();
    lateResult?.({ resultIndex: 0, results: [{ isFinal: true, length: 1, 0: { transcript: "purana" } }] });
    lateEnd?.({});
    expect(v.finals()).toEqual([]);
    expect(v.status()).toBe("listening");
  });

  test("single mode takes one answer and releases the mic", () => {
    const v = open("single");
    const rec = FakeRecognition.last;
    const late = rec.onresult;
    rec.hear("parso", true);
    late?.({ resultIndex: 0, results: [{ isFinal: true, length: 1, 0: { transcript: "parso" } }] });
    expect(v.finals()).toEqual(["parso"]);
    expect(rec.aborted).toBe(true);
    expect(v.status()).toBe("idle");
  });

  test("a double tap opens one recogniser", () => {
    const v = open();
    v.session.start();
    expect(FakeRecognition.instances).toHaveLength(1);
  });
});
