/**
 * models.ts – Offline speech models on this device: what is available, installed, downloading.
 *
 * Nothing is downloaded without a tap. Every file is checked against the SHA-256 in the server's
 * manifest before it is kept, and lives in its own cache so app updates never remove it.
 * The models are general speech models; no visit data and no audio is ever stored here.
 */

import type { AppLang } from "../lang";

/** Must not start with "asha-saathi-": the service worker clears those on update. */
export const MODEL_CACHE = "asha-voice-models";
const MANIFEST_URL = "/models/manifest.json";
const installedUrl = (lang: AppLang) => `/models/installed/${lang}`;

interface ModelFile {
  file: string;
  sha256: string;
  bytes: number;
}
interface Manifest {
  engine: ModelFile;
  models: Partial<Record<AppLang, ModelFile>>;
}
interface Installed {
  engine: ModelFile;
  model: ModelFile;
}

export type InstallError = "network" | "checksum" | "storage" | "insecure" | "cancelled";

export interface ModelState {
  /** What this server offers; null = not asked yet or unreachable. */
  offered: Partial<Record<AppLang, number>> | null;
  installed: Partial<Record<AppLang, number>>;
  busy: { lang: AppLang; done: number; total: number } | null;
  error: InstallError | null;
}

let state: ModelState = { offered: null, installed: {}, busy: null, error: null };
const listeners = new Set<() => void>();
export const getModelState = () => state;
export function subscribeModels(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function set(patch: Partial<ModelState>) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
}

const hasCache = () => typeof caches !== "undefined";

/** Hinglish is spoken Hindi: it uses the Hindi model. */
export const modelLang = (lang: AppLang): AppLang => (lang === "hinglish" ? "hi" : lang);

let checked = false;
/** False just after opening, before we have looked at what is installed on this phone. */
export const modelsChecked = () => checked || !hasCache();

async function readInstalled(lang: AppLang): Promise<Installed | null> {
  if (!hasCache()) return null;
  const cache = await caches.open(MODEL_CACHE);
  const entry = await cache.match(installedUrl(lang));
  if (!entry) return null;
  const info = (await entry.json()) as Installed;
  // The browser may have evicted a file: then it is simply not installed any more.
  const present = await Promise.all([info.engine, info.model].map((f) => cache.match(`/models/${f.file}`)));
  return present.every(Boolean) ? info : null;
}

/** What is installed on this phone; works without a network. */
export async function checkInstalled(): Promise<void> {
  const installed: ModelState["installed"] = {};
  try {
    for (const lang of ["hi", "en", "mr"] as AppLang[]) {
      const info = await readInstalled(lang);
      if (info) installed[lang] = info.model.bytes;
    }
  } catch {
    // Cache storage blocked: nothing is installed
  }
  checked = true;
  set({ installed });
}

/** Find out what is installed here and, when online, what can be downloaded. */
export async function refreshModels(): Promise<void> {
  await checkInstalled();
  try {
    const res = await fetch(MANIFEST_URL, { cache: "no-store" });
    const manifest = res.ok ? ((await res.json()) as Manifest) : null;
    const offered: ModelState["offered"] = {};
    for (const [lang, model] of Object.entries(manifest?.models ?? {})) {
      offered[lang as AppLang] = model!.bytes + manifest!.engine.bytes;
    }
    set({ offered });
  } catch {
    // Offline: keep what we knew
  }
}

class InstallFailure extends Error {
  constructor(readonly code: InstallError) {
    super(code);
  }
}

async function sha256(data: ArrayBuffer): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function download(f: ModelFile, signal: AbortSignal, onBytes: (n: number) => void): Promise<ArrayBuffer> {
  let received = 0;
  const bytes = new Uint8Array(f.bytes);
  try {
    const res = await fetch(`/models/${f.file}`, { signal, cache: "no-store" });
    if (!res.ok || !res.body) throw new Error(String(res.status));
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (received + value.length > f.bytes) throw new InstallFailure("checksum");
      bytes.set(value, received);
      received += value.length;
      onBytes(value.length);
    }
  } catch (e) {
    if (e instanceof InstallFailure) throw e;
    throw new InstallFailure(signal.aborted ? "cancelled" : "network");
  }
  if (received !== f.bytes || (await sha256(bytes.buffer)) !== f.sha256) throw new InstallFailure("checksum");
  return bytes.buffer;
}

let controller: AbortController | null = null;
export const cancelInstall = () => controller?.abort();

/** Download, verify and keep the model for one language. Only call this from a tap. */
export async function installModel(lang: AppLang): Promise<boolean> {
  if (state.busy) return false;
  if (!hasCache() || !globalThis.crypto?.subtle) {
    set({ error: "insecure" }); // plain http on a phone: the browser offers no safe storage
    return false;
  }
  controller = new AbortController();
  const { signal } = controller;
  set({ busy: { lang, done: 0, total: 0 }, error: null });
  try {
    let manifest: Manifest;
    try {
      manifest = (await (await fetch(MANIFEST_URL, { cache: "no-store", signal })).json()) as Manifest;
    } catch {
      throw new InstallFailure(signal.aborted ? "cancelled" : "network");
    }
    const model = manifest.models[lang];
    if (!model) throw new InstallFailure("network");
    const cache = await caches.open(MODEL_CACHE);
    const total = manifest.engine.bytes + model.bytes;
    let done = 0;
    for (const f of [manifest.engine, model]) {
      if (await cache.match(`/models/${f.file}`)) {
        done += f.bytes;
        continue;
      }
      const data = await download(f, signal, (n) => {
        done += n;
        set({ busy: { lang, done, total } });
      });
      try {
        await cache.put(`/models/${f.file}`, new Response(data));
      } catch {
        throw new InstallFailure("storage");
      }
    }
    // Written last: an interrupted installation is never mistaken for a finished one.
    const info: Installed = { engine: manifest.engine, model };
    await cache.put(installedUrl(lang), new Response(JSON.stringify(info)));
    set({ installed: { ...state.installed, [lang]: model.bytes } });
    return true;
  } catch (e) {
    set({ error: e instanceof InstallFailure ? e.code : "storage" });
    return false;
  } finally {
    controller = null;
    set({ busy: null });
  }
}

export async function removeModel(lang: AppLang): Promise<void> {
  if (loaded?.lang === lang) unloadModel();
  const info = await readInstalled(lang);
  const cache = await caches.open(MODEL_CACHE);
  await cache.delete(installedUrl(lang));
  if (info) await cache.delete(`/models/${info.model.file}`);
  const installed = { ...state.installed };
  delete installed[lang];
  set({ installed });
}

/* ── Engine ─────────────────────────────────────────────────────────────── */

export interface VoskMessage {
  event: string;
  error?: string;
  result?: { text?: string; partial?: string };
}
export interface VoskRecognizer {
  on(event: "result" | "partialresult" | "error", fn: (m: VoskMessage) => void): void;
  acceptWaveformFloat(samples: Float32Array, sampleRate: number): void;
  retrieveFinalResult(): void;
  remove(): void;
}
export interface VoskModel {
  KaldiRecognizer: new (sampleRate: number, grammar?: string) => VoskRecognizer;
  on(event: "load" | "error", fn: (m: { result?: boolean; error?: string }) => void): void;
  terminate(): void;
}
interface VoskGlobal {
  Model: new (url: string, logLevel?: number) => VoskModel;
}

const LOAD_TIMEOUT_MS = 90_000;
let loaded: { lang: AppLang; model: Promise<VoskModel> } | null = null;

export function unloadModel(): void {
  void loaded?.model.then((m) => m.terminate()).catch(() => {});
  loaded = null;
}

/** The unpacked model stays in memory until another language is needed. */
export function loadModel(lang: AppLang): Promise<VoskModel> {
  if (loaded?.lang === lang) return loaded.model;
  unloadModel();
  const model = openModel(lang);
  loaded = { lang, model };
  model.catch(() => {
    if (loaded?.model === model) loaded = null;
  });
  return model;
}

async function openModel(lang: AppLang): Promise<VoskModel> {
  const info = await readInstalled(lang);
  if (!info) throw new Error("model not installed");
  const cache = await caches.open(MODEL_CACHE);
  const blobUrl = async (f: ModelFile, type: string) => {
    const data = await (await cache.match(`/models/${f.file}`))!.arrayBuffer();
    return URL.createObjectURL(new Blob([data], { type }));
  };
  const win = window as unknown as { Vosk?: VoskGlobal };
  if (!win.Vosk) {
    const src = await blobUrl(info.engine, "text/javascript");
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("engine failed"));
      document.head.appendChild(script);
    });
    URL.revokeObjectURL(src);
  }
  const url = await blobUrl(info.model, "application/gzip");
  const model = new win.Vosk!.Model(url, -1);
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("load timeout")), LOAD_TIMEOUT_MS);
      const settle = (ok: boolean, why = "model rejected") => {
        clearTimeout(timer);
        if (ok) resolve();
        else reject(new Error(why));
      };
      model.on("load", (m) => settle(Boolean(m.result)));
      model.on("error", (m) => settle(false, m.error));
    });
  } catch (e) {
    model.terminate();
    throw e;
  } finally {
    URL.revokeObjectURL(url);
  }
  return model;
}
