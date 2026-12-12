/**
 * ownVoice.ts – The app's own Indian voices (Hindi, Marathi, Kannada, Indian English).
 *
 * Phones and PCs often have no Indian voice, and then read Hindi like an American. These voices come
 * with the app, run on the device and need no internet after one download.
 *
 * - Files are checked against their SHA-256 and kept in their own cache.
 * - What is said never leaves the device. Sound is kept only for fixed lines without any household
 *   data (see `commonLines`); everything else is made when needed and forgotten.
 */

import type { AppLang } from "../lang";
import type { VoiceConfig } from "./tts-engine/dsp";
import type { WorkerReply, WorkerRequest } from "./tts-engine/worker";
import { spokenChunks, VOICE_OF, type SpokenChunk } from "./spoken/spokenText";
import type { SpokenLang } from "./spoken/numbers";

/** Must not start with "asha-saathi-": the service worker clears those on update. */
export const VOICE_CACHE = "asha-own-voice";
const BASE = "/voices/";
const INSTALLED = "/voices/installed";
const SAMPLE_RATE = 24_000;

interface VoiceFile {
  file: string;
  sha256: string;
  bytes: number;
}
interface Manifest {
  worker: VoiceFile;
  wasm: VoiceFile;
  vocoder: VoiceFile;
  voices: Record<SpokenLang, { encoder: VoiceFile; decoder: VoiceFile; config: VoiceConfig }>;
}

export interface OwnVoiceState {
  installed: SpokenLang[];
  busy: { voice: SpokenLang; done: number; total: number } | null;
  failed: boolean;
}
let state: OwnVoiceState = { installed: [], busy: null, failed: false };
const listeners = new Set<() => void>();
export const getOwnVoice = () => state;
export function subscribeOwnVoice(fn: () => void): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}
function set(patch: Partial<OwnVoiceState>) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
}

export function ownVoiceSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof Worker !== "undefined" &&
    typeof WebAssembly !== "undefined" &&
    typeof caches !== "undefined" &&
    typeof AudioContext !== "undefined" &&
    Boolean(globalThis.crypto?.subtle)
  );
}

/* ── Files ─────────────────────────────────────────────────────────────── */

const filesOf = (m: Manifest, v: SpokenLang) => [m.worker, m.wasm, m.vocoder, m.voices[v].encoder, m.voices[v].decoder];

let manifest: Manifest | null = null;
async function installedManifest(): Promise<Manifest | null> {
  if (manifest) return manifest;
  const hit = await (await caches.open(VOICE_CACHE)).match(INSTALLED);
  manifest = hit ? ((await hit.json()) as Manifest) : null;
  return manifest;
}

let checked: Promise<void> | null = null;
/** Finds the voices already on this device. Cheap after the first call. */
export function checkOwnVoice(): Promise<void> {
  checked ??= (async () => {
    if (!ownVoiceSupported()) return;
    try {
      const m = await installedManifest();
      if (!m) return;
      const have = new Set((await (await caches.open(VOICE_CACHE)).keys()).map((r) => new URL(r.url).pathname));
      const installed = (Object.keys(m.voices) as SpokenLang[]).filter((v) =>
        filesOf(m, v).every((f) => have.has(BASE + f.file))
      );
      set({ installed });
    } catch {
      // Cache storage blocked: the device's own voice is used
    }
  })();
  return checked;
}

const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");

let installing: Promise<boolean> | null = null;
/** Download, check and keep the voice for one language. */
export function installOwnVoice(voice: SpokenLang): Promise<boolean> {
  installing ??= (async () => {
    if (!ownVoiceSupported()) return false;
    try {
      const res = await fetch(`${BASE}manifest.json`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const m = (await res.json()) as Manifest;
      const cache = await caches.open(VOICE_CACHE);
      const files = filesOf(m, voice);
      const total = files.reduce((n, f) => n + f.bytes, 0);
      let done = 0;
      set({ busy: { voice, done, total }, failed: false });
      for (const f of files) {
        if (!(await cache.match(BASE + f.file))) {
          const data = await (await fetch(BASE + f.file, { cache: "no-store" })).arrayBuffer();
          if (data.byteLength !== f.bytes || hex(await crypto.subtle.digest("SHA-256", data)) !== f.sha256) {
            throw new Error("damaged download");
          }
          await cache.put(BASE + f.file, new Response(data));
        }
        done += f.bytes;
        set({ busy: { voice, done, total } });
      }
      // Written last: a broken-off download never counts as installed.
      await cache.put(INSTALLED, new Response(JSON.stringify(m)));
      const wanted = new Set([m.worker, m.wasm, m.vocoder, ...Object.values(m.voices).flatMap((v) => [v.encoder, v.decoder])].map((f) => BASE + f.file));
      for (const r of await cache.keys()) {
        const path = new URL(r.url).pathname;
        if (path.startsWith(BASE) && path !== INSTALLED && !path.startsWith(`${BASE}line/`) && !wanted.has(path)) await cache.delete(r);
      }
      manifest = m;
      checked = null;
      await checkOwnVoice();
      return state.installed.includes(voice);
    } catch {
      set({ failed: true });
      return false;
    } finally {
      set({ busy: null });
      installing = null;
    }
  })();
  return installing;
}

/** Mobile data costs the worker money: there, the voice is only fetched on a tap. */
export function mayDownloadUnasked(): boolean {
  const c = (navigator as { connection?: { saveData?: boolean; type?: string } }).connection;
  return navigator.onLine && !c?.saveData && c?.type !== "cellular";
}

/** At start: find the voice, or fetch it on Wi-Fi, then prepare the fixed lines in quiet moments. */
export async function prepareOwnVoice(lang: AppLang, lines: string[] = [], busyNow: () => boolean = () => false): Promise<void> {
  if (!ownVoiceSupported()) return;
  await checkOwnVoice();
  const voice = VOICE_OF[lang];
  if (!state.installed.includes(voice) && !(mayDownloadUnasked() && (await installOwnVoice(voice)))) return;
  await keepLines(lang, lines, busyNow);
}

/* ── Making sound ──────────────────────────────────────────────────────── */

let worker: { port: Worker; voice: SpokenLang | null; ready: Promise<void> } | null = null;
let nextId = 0;
const waiting = new Map<number, { ok: (w: Float32Array) => void; fail: (e: Error) => void }>();
let loadWaiter: { ok: () => void; fail: (e: Error) => void } | null = null;

function dropWorker(why: string) {
  worker?.port.terminate();
  worker = null;
  loadWaiter?.fail(new Error(why));
  loadWaiter = null;
  for (const w of Array.from(waiting.values())) w.fail(new Error(why));
  waiting.clear();
}

async function bytes(f: VoiceFile): Promise<ArrayBuffer> {
  const hit = await (await caches.open(VOICE_CACHE)).match(BASE + f.file);
  if (!hit) throw new Error("voice file missing");
  return hit.arrayBuffer();
}

async function startWorker(m: Manifest): Promise<Worker> {
  const url = URL.createObjectURL(new Blob([await bytes(m.worker)], { type: "text/javascript" }));
  const port = new Worker(url, { type: "module" });
  port.onmessage = (e: MessageEvent<WorkerReply>) => {
    const r = e.data;
    if (r.type === "loaded") {
      loadWaiter?.ok();
      loadWaiter = null;
    } else if (r.type === "sound") {
      waiting.get(r.id)?.ok(r.wav);
      waiting.delete(r.id);
    } else if (r.id !== undefined) {
      waiting.get(r.id)?.fail(new Error(r.error));
      waiting.delete(r.id);
    } else {
      dropWorker(r.error);
    }
  };
  port.onerror = () => dropWorker("voice engine stopped");
  return port;
}

/** One voice is in memory at a time; changing it takes a moment. */
let loading: Promise<void> = Promise.resolve();
function loadVoice(voice: SpokenLang): Promise<void> {
  const step = loading.catch(() => {}).then(async () => {
    if (worker?.voice === voice) return;
    const m = await installedManifest();
    if (!m) throw new Error("no voice installed");
    const fresh = !worker;
    const port = worker?.port ?? (await startWorker(m));
    worker = { port, voice: null, ready: Promise.resolve() };
    const v = m.voices[voice];
    const [encoder, decoder, wasm, vocoder] = await Promise.all([
      bytes(v.encoder),
      bytes(v.decoder),
      fresh ? bytes(m.wasm) : undefined,
      fresh ? bytes(m.vocoder) : undefined,
    ]);
    await new Promise<void>((ok, fail) => {
      loadWaiter = { ok, fail };
      const load: WorkerRequest = { type: "load", encoder, decoder, wasm, vocoder, voice: v.config };
      port.postMessage(load, [encoder, decoder, wasm, vocoder].filter(Boolean) as ArrayBuffer[]);
    });
    if (worker) worker.voice = voice;
  });
  loading = step;
  return step;
}

const recent = new Map<string, Float32Array>();
const RECENT_MAX = 40;
const keyOf = (c: SpokenChunk, speed: number) => `${c.voice}|${speed.toFixed(2)}|${c.text}`;
const lineUrl = (m: Manifest, key: string) => `${BASE}line/${m.voices[key.slice(0, 2) as SpokenLang].decoder.sha256.slice(0, 8)}/${encodeURIComponent(key)}`;

async function render(chunk: SpokenChunk, speed: number): Promise<Float32Array> {
  const key = keyOf(chunk, speed);
  const hit = recent.get(key);
  if (hit) return hit;
  const m = await installedManifest();
  const kept = m && (await (await caches.open(VOICE_CACHE)).match(lineUrl(m, key)));
  const wav = kept
    ? Float32Array.from(new Int16Array(await kept.arrayBuffer()), (v) => v / 32767)
    : await synthesise(chunk, speed);
  recent.set(key, wav);
  if (recent.size > RECENT_MAX) recent.delete(recent.keys().next().value!);
  return wav;
}

async function synthesise(chunk: SpokenChunk, speed: number): Promise<Float32Array> {
  await loadVoice(chunk.voice);
  const begun = performance.now();
  const wav = await new Promise<Float32Array>((ok, fail) => {
    const id = ++nextId;
    waiting.set(id, { ok, fail });
    const say: WorkerRequest = { type: "say", id, text: chunk.text, speed };
    worker!.port.postMessage(say);
  });
  if (wav.length > 0) effort = (performance.now() - begun) / 1000 / (wav.length / SAMPLE_RATE);
  return wav;
}

/** Seconds this device needs to make one second of speech: about 0.3 on a laptop, 1 or more on a slow phone. */
let effort = 0.5;
const SECONDS_PER_LETTER = 0.07;

/** How much speech must be ready before starting, so that a slow phone never pauses mid-way. */
export function headStart(restLetters: number[], secondsPerSecond: number): number {
  let made = 0;
  let played = 0;
  let need = 0;
  for (const letters of restLetters) {
    const length = letters * SECONDS_PER_LETTER;
    made += length * secondsPerSecond;
    need = Math.max(need, made - played);
    played += length;
  }
  return need;
}

/** Fixed lines (no names, no values) are kept as sound, so the app answers at once next time. */
async function keepLines(lang: AppLang, lines: string[], busyNow: () => boolean): Promise<void> {
  const m = await installedManifest();
  if (!m || lines.length === 0) return;
  const cache = await caches.open(VOICE_CACHE);
  const speed = getSpeed();
  for (const chunk of lines.flatMap((l) => spokenChunks(l, lang))) {
    const url = lineUrl(m, keyOf(chunk, speed));
    if (chunk.voice !== VOICE_OF[lang] || (await cache.match(url))) continue;
    while (playing || busyNow() || document.hidden) await new Promise((r) => setTimeout(r, 1500));
    try {
      const wav = await synthesise(chunk, speed);
      await cache.put(url, new Response(Int16Array.from(wav, (v) => v * 32767).buffer));
    } catch {
      return; // not worth troubling the worker: lines are made when needed
    }
    await new Promise((r) => setTimeout(r, 150));
  }
}

let getSpeed: () => number = () => 1;
/** tts.ts owns the setting; this avoids a circular import. */
export const readSpeedFrom = (fn: () => number) => void (getSpeed = fn);

/* ── Playing it ────────────────────────────────────────────────────────── */

/** Breath between sentences, and after a part that ended at a comma. */
const GAP_SENTENCE_S = 0.24;
const GAP_COMMA_S = 0.1;

let audio: AudioContext | null = null;
let playing: { sources: AudioBufferSourceNode[] } | null = null;

export function stopOwnVoice(): void {
  const p = playing;
  playing = null;
  p?.sources.forEach((s) => {
    s.onended = null;
    try {
      s.stop();
    } catch {
      // not started yet
    }
  });
}

/** Call inside a tap: browsers only allow sound after one. */
export function wakeAudio(): void {
  if (typeof AudioContext === "undefined") return;
  try {
    audio ??= new AudioContext();
    if (audio.state !== "running") void audio.resume().catch(() => {});
  } catch {
    // no audio output
  }
}

async function audioRunning(): Promise<AudioContext | null> {
  wakeAudio();
  if (!audio) return null;
  for (let i = 0; i < 10 && audio.state !== "running"; i++) await new Promise((r) => setTimeout(r, 50));
  return audio.state === "running" ? audio : null;
}

/** True when every sentence of `text` can be said by a voice on this device. */
export function canSayOwn(text: string, lang: AppLang): boolean {
  return state.installed.includes(VOICE_OF[lang]) && text.trim().length > 0;
}

/**
 * Says the text as one flow: the next sentence is made while the last one plays. Resolves to true
 * at the end, to false when stopped, and throws when nothing could be said at all.
 */
export async function sayOwn(text: string, lang: AppLang, speed: number): Promise<boolean> {
  stopOwnVoice();
  const me: NonNullable<typeof playing> = { sources: [] };
  playing = me;
  const main = VOICE_OF[lang];
  const chunks = spokenChunks(text, lang).map((c) => (state.installed.includes(c.voice) ? c : { ...c, voice: main }));
  try {
    const ctx = await audioRunning();
    if (!ctx) throw new Error("sound is not allowed yet");
    let at = 0;
    let last: Promise<void> = Promise.resolve();
    const ready: Array<{ wav: Float32Array; text: string }> = [];
    const schedule = ({ wav, text: said }: (typeof ready)[number]) => {
      const buffer = ctx.createBuffer(1, wav.length, SAMPLE_RATE);
      buffer.getChannelData(0).set(wav);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      const start = Math.max(ctx.currentTime + 0.03, at);
      source.start(start);
      me.sources.push(source);
      at = start + buffer.duration + (said.endsWith(",") ? GAP_COMMA_S : GAP_SENTENCE_S);
      last = new Promise((r) => (source.onended = () => r()));
    };
    for (let i = 0; i < chunks.length; i++) {
      const wav = await render(chunks[i], speed);
      if (playing !== me) return false;
      if (wav.length > 0) ready.push({ wav, text: chunks[i].text });
      const inHand = ready.reduce((n, r) => n + r.wav.length / SAMPLE_RATE, 0);
      const rest = chunks.slice(i + 1).map((c) => c.text.length);
      if (at > 0 || inHand >= headStart(rest, effort)) ready.splice(0).forEach(schedule);
    }
    const stopped = new Promise<void>((r) => {
      const t = setInterval(() => {
        if (playing === me) return;
        clearInterval(t);
        r();
      }, 100);
      void last.then(() => clearInterval(t));
    });
    await Promise.race([last, stopped]);
    return playing === me;
  } catch (e) {
    if (playing !== me) return false;
    if (me.sources.length === 0) throw e;
    return false;
  } finally {
    if (playing === me) playing = null;
  }
}
