/**
 * worker.ts – The built-in voice, away from the screen so nothing stutters. Bundled on its own by
 * scripts/prepare-voice.mjs. It receives file contents and text, and returns sound; it opens no
 * connection of its own.
 */

import * as ort from "onnxruntime-web/wasm";
import { synthesise, type VoiceSessions } from "./engine";
import type { VoiceConfig } from "./dsp";

export type WorkerRequest =
  | { type: "load"; wasm?: ArrayBuffer; vocoder?: ArrayBuffer; encoder: ArrayBuffer; decoder: ArrayBuffer; voice: VoiceConfig }
  | { type: "say"; id: number; text: string; speed: number };
export type WorkerReply =
  | { type: "loaded" }
  | { type: "failed"; id?: number; error: string }
  | { type: "sound"; id: number; wav: Float32Array };

let voice: VoiceConfig;
let sessions: VoiceSessions | null = null;
let vocoder: ort.InferenceSession | null = null;
const reply = (m: WorkerReply, transfer: Transferable[] = []) =>
  (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, transfer);

const open = (data: ArrayBuffer) =>
  ort.InferenceSession.create(new Uint8Array(data), { executionProviders: ["wasm"], graphOptimizationLevel: "all" });

async function handle(m: WorkerRequest) {
  if (m.type === "load") {
    if (m.wasm) {
      ort.env.wasm.numThreads = 1; // more needs special server headers
      ort.env.wasm.proxy = false;
      ort.env.wasm.wasmBinary = m.wasm;
      ort.env.logLevel = "error";
    }
    const old = sessions;
    sessions = null;
    await old?.encoder.release();
    await old?.decoder.release();
    if (m.vocoder) vocoder = await open(m.vocoder);
    voice = m.voice;
    sessions = { encoder: await open(m.encoder), decoder: await open(m.decoder), vocoder: vocoder! };
    reply({ type: "loaded" });
    return;
  }
  if (!sessions) throw new Error("voice not loaded");
  const wav = await synthesise(m.text, voice, sessions, ort.Tensor as never, m.speed);
  reply({ type: "sound", id: m.id, wav }, [wav.buffer]);
}

// One after the other: sentences are asked for in the order they are spoken.
let queue: Promise<void> = Promise.resolve();
self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const m = e.data;
  queue = queue.then(() =>
    handle(m).catch((err) => reply({ type: "failed", id: "id" in m ? m.id : undefined, error: String(err) }))
  );
};
