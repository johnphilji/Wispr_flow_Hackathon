// @vitest-environment jsdom
/** Offline voice: who may listen, safe model downloads, and the local recogniser's behaviour. */

import { webcrypto } from "node:crypto";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { AsrEvent } from "../live/types";
import { createVoiceSession, type VoiceErrorCode, type VoiceStatus } from "../speech";
import * as models from "../voice/models";
import { chooseProvider, currentProvider, setOnlyDevice, voiceMode, type Capabilities } from "../voice/providers";
import { FakeRecognition, installFakeRecognition, removeRecognition } from "@/test/fakeRecognition";

const bytes = (s: string) => new TextEncoder().encode(s);
const hash = async (s: string) =>
  Array.from(new Uint8Array(await webcrypto.subtle.digest("SHA-256", bytes(s))), (b) => b.toString(16).padStart(2, "0")).join("");

let stored: Map<string, string>;
let files: Record<string, string>;
let requested: string[];
const settle = () => new Promise((r) => setTimeout(r, 0));
const setOnline = (on: boolean) => vi.spyOn(navigator, "onLine", "get").mockReturnValue(on);

beforeEach(async () => {
  stored = new Map();
  requested = [];
  const cache = {
    match: async (k: string) => (stored.has(k) ? new Response(stored.get(k)) : undefined),
    put: async (k: string, r: Response) => void stored.set(k, await r.text()),
    delete: async (k: string) => stored.delete(k),
  };
  vi.stubGlobal("caches", { open: async () => cache });
  vi.stubGlobal("crypto", webcrypto);
  files = { "/models/engine.js": "ENGINE", "/models/hi.tar.gz": "HINDI-MODEL" };
  files["/models/manifest.json"] = JSON.stringify({
    engine: { file: "engine.js", sha256: await hash("ENGINE"), bytes: 6 },
    models: { hi: { file: "hi.tar.gz", sha256: await hash("HINDI-MODEL"), bytes: 11 } },
  });
  vi.stubGlobal("fetch", async (url: string) => {
    requested.push(url);
    return files[url] === undefined ? new Response("", { status: 404 }) : new Response(files[url]);
  });
  localStorage.clear();
  await models.refreshModels();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  removeRecognition();
});

describe("choosing the recogniser", () => {
  const base: Capabilities = { api: true, device: false, local: false, online: true, onlyDevice: false };
  test.each<[Partial<Capabilities>, string, string]>([
    [{}, "browser_online", "online"],
    [{ online: false }, "browser_online", "unavailable"],
    [{ online: false, local: true }, "local_offline", "offline"],
    [{ online: false, device: true, local: true }, "browser_device", "offline"],
    [{ api: false }, "manual", "manual"],
    [{ api: false, local: true }, "local_offline", "offline"],
    [{ onlyDevice: true }, "manual", "manual"],
    [{ onlyDevice: true, local: true }, "local_offline", "offline"],
  ])("%o -> %s (%s)", (c, provider, mode) => {
    const all = { ...base, ...c };
    expect(chooseProvider(all)).toBe(provider);
    expect(voiceMode(chooseProvider(all), all.online)).toBe(mode);
  });

  test("'only on this phone' never reaches the online recogniser", () => {
    installFakeRecognition();
    setOnlyDevice(true);
    const errors: Array<VoiceErrorCode | null> = [];
    createVoiceSession({ lang: "hi", onEvent: () => {}, onStatus: () => {}, onError: (e) => errors.push(e) }).start();
    expect(FakeRecognition.instances).toHaveLength(0);
    expect(errors).toContain("offline_voice_missing"); // the browser is fine: never "use Chrome"
  });
});

describe("just after opening the app", () => {
  test("the downloaded voice is found first, so voice is not called missing", async () => {
    await models.installModel("hi");
    vi.resetModules(); // a new page: nothing has been looked up yet
    installFakeRecognition();
    const speech = await import("../speech");
    const fresh = await import("../voice/models");
    setOnlyDevice(true);
    expect(fresh.modelsChecked()).toBe(false);
    const errors: Array<VoiceErrorCode | null> = [];
    const session = speech.createVoiceSession({ lang: "hinglish", onEvent: () => {}, onStatus: () => {}, onError: (e) => errors.push(e) });
    session.start();
    while (!fresh.modelsChecked()) await settle();
    await settle();
    expect(errors).not.toContain("offline_voice_missing");
    expect(FakeRecognition.instances).toHaveLength(0); // and still never the online service
    session.abort();
  });

  test("Hinglish uses the downloaded Hindi voice", async () => {
    installFakeRecognition();
    setOnlyDevice(true);
    expect(currentProvider("hinglish")).toBe("manual");
    await models.installModel("hi");
    expect(currentProvider("hinglish")).toBe("local_offline");
    expect(currentProvider("en")).toBe("manual");
  });
});

describe("downloading a model", () => {
  test("nothing is downloaded by looking; a tap downloads, verifies and keeps it", async () => {
    expect(requested).toEqual(["/models/manifest.json"]);
    expect(models.getModelState().offered).toEqual({ hi: 17 });
    expect(await models.installModel("hi")).toBe(true);
    expect(models.getModelState()).toMatchObject({ installed: { hi: 11 }, busy: null, error: null });
    await models.refreshModels();
    expect(models.getModelState().installed).toEqual({ hi: 11 });
    await models.removeModel("hi");
    expect(models.getModelState().installed).toEqual({});
    expect(stored.has("/models/hi.tar.gz")).toBe(false);
  });

  test("a damaged file is refused and never counted as installed", async () => {
    files["/models/hi.tar.gz"] = "HINDI-MODEX";
    expect(await models.installModel("hi")).toBe(false);
    expect(models.getModelState()).toMatchObject({ installed: {}, error: "checksum" });
    expect(stored.has("/models/hi.tar.gz")).toBe(false);
  });

  test("a failed download can be repeated; an evicted file means not installed", async () => {
    const model = files["/models/hi.tar.gz"];
    delete files["/models/hi.tar.gz"];
    expect(await models.installModel("hi")).toBe(false);
    expect(models.getModelState().error).toBe("network");
    files["/models/hi.tar.gz"] = model;
    expect(await models.installModel("hi")).toBe(true);
    stored.delete("/models/hi.tar.gz");
    await models.refreshModels();
    expect(models.getModelState().installed).toEqual({});
  });
});

describe("the local recogniser in a voice session", () => {
  type Message = models.VoskMessage;
  let handlers: Record<string, (m: Message) => void>;
  let feed: () => void;
  let calls: string[];
  const tracks = [{ stop: vi.fn() }];

  beforeEach(async () => {
    installFakeRecognition();
    await models.installModel("hi");
    setOnline(false);
    handlers = {};
    calls = [];
    class Recognizer {
      on(e: string, fn: (m: Message) => void) { handlers[e] = fn; }
      acceptWaveformFloat() { calls.push("audio"); }
      retrieveFinalResult() { calls.push("final"); }
      remove() { calls.push("remove"); }
    }
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: () => {} }));
    (window as unknown as Record<string, unknown>).Vosk = {
      Model: class {
        KaldiRecognizer = Recognizer;
        on(e: string, fn: (m: { result: boolean }) => void) { if (e === "load") setTimeout(() => fn({ result: true })); }
        terminate() {}
      },
    };
    vi.stubGlobal("AudioContext", class {
      sampleRate = 16000;
      destination = {};
      createScriptProcessor() {
        const node = { onaudioprocess: (_: unknown) => {}, connect() {} };
        feed = () => node.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4) } });
        return node;
      }
      createMediaStreamSource() { return { connect() {} }; }
      resume = async () => {};
      close = async () => {};
    });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => tracks }) },
    });
  });
  afterEach(() => models.unloadModel());

  function listen(mode: "continuous" | "single") {
    const events: AsrEvent[] = [];
    const statuses: VoiceStatus[] = [];
    const errors: Array<VoiceErrorCode | null> = [];
    const session = createVoiceSession({
      lang: "hi", mode,
      onEvent: (e) => events.push(e), onStatus: (s) => statuses.push(s), onError: (e) => errors.push(e),
    });
    session.start();
    return { session, events, statuses, errors };
  }
  const opened = async () => { for (let i = 0; i < 8; i++) await settle(); };

  test("offline: hears without the browser's service, and stop waits for the last words", async () => {
    const { session, events, statuses } = listen("continuous");
    expect(statuses).toEqual(["starting"]); // not "listening" while the model loads
    await opened();
    expect(statuses).toEqual(["starting", "listening"]);
    expect(FakeRecognition.instances).toHaveLength(0);
    feed();
    handlers.partialresult({ event: "partialresult", result: { partial: "वजन" } });
    feed();
    feed();
    session.stop();
    expect(calls).toEqual(["audio", "audio", "audio", "final"]);
    handlers.partialresult({ event: "partialresult", result: { partial: "वजन छप्पन" } });
    handlers.result({ event: "result", result: { text: "वजन छप्पन किलो" } });
    expect(statuses[statuses.length - 1]).toBe("stopping"); // one answer still to come
    handlers.result({ event: "result", result: { text: "आठवां महीना" } });
    expect(events.filter((e) => e.kind === "final").map((e) => e.text)).toEqual(["वजन छप्पन किलो", "आठवां महीना"]);
    expect(statuses[statuses.length - 1]).toBe("idle");
    expect(tracks[0].stop).toHaveBeenCalled();
  });

  test("one answer closes the microphone", async () => {
    const { events, statuses } = listen("single");
    await opened();
    feed();
    handlers.result({ event: "result", result: { text: "हाँ" } });
    handlers.result({ event: "result", result: { text: "नहीं" } });
    expect(events.map((e) => e.text)).toEqual(["हाँ"]);
    expect(statuses[statuses.length - 1]).toBe("idle");
    expect(calls).toContain("remove");
  });

  test("a refused microphone is reported as that", async () => {
    vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValue(new DOMException("", "NotAllowedError"));
    const { errors } = listen("continuous");
    await opened();
    expect(errors).toContain("permission_denied");
  });
});
