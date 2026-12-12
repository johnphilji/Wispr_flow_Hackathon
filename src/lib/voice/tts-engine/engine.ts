/** engine.ts – Runs the three networks: letters → timing and tone → spectrum → sound. */

import type { InferenceSession, Tensor } from "onnxruntime-web";
import { durations, encodeText, gaussian, istft, regulate, trimSilence, type VoiceConfig } from "./dsp";

export interface VoiceSessions {
  encoder: InferenceSession;
  decoder: InferenceSession;
  vocoder: InferenceSession;
}
type TensorCtor = new (type: "int64" | "float32", data: BigInt64Array | Float32Array, dims: number[]) => Tensor;

const CHANNELS = 100;

/** One sentence to sound at 24 kHz. `speed` above 1 talks faster. */
export async function synthesise(
  text: string,
  voice: VoiceConfig,
  sessions: VoiceSessions,
  TensorClass: TensorCtor,
  speed = 1,
  noise = gaussian
): Promise<Float32Array> {
  const int = (...v: number[]) => new TensorClass("int64", BigInt64Array.from(v, BigInt), [v.length]);
  const float = (data: Float32Array, dims: number[]) => new TensorClass("float32", data, dims);

  const ids = encodeText(text, voice.symbols);
  if (ids.length < 3) return new Float32Array(0);
  const enc = await sessions.encoder.run({
    tokens: new TensorClass("int64", BigInt64Array.from(ids, BigInt), [1, ids.length]),
    token_lengths: int(ids.length),
    language: int(voice.language),
    speaker: int(voice.speaker),
    style: int(voice.style),
  });
  const { widths, frames, padded } = durations(enc.logw.data as Float32Array, voice.lengthScale / speed);
  if (frames < 2) return new Float32Array(0);
  const { out: mu, mask } = regulate(enc.mu_x.data as Float32Array, CHANNELS, widths, frames, padded);

  let x = noise(CHANNELS * padded, voice.temperature);
  const dt = 1 / voice.steps;
  for (let step = 0; step < voice.steps; step++) {
    const { v } = await sessions.decoder.run({
      x: float(x, [1, CHANNELS, padded]),
      mask: float(mask, [1, 1, padded]),
      mu: float(mu, [1, CHANNELS, padded]),
      t: float(Float32Array.of(step * dt), [1]),
      cond: enc.cond,
    });
    const dir = v.data as Float32Array;
    x = x.map((value, i) => value + dt * dir[i]);
  }

  const mel = new Float32Array(CHANNELS * frames);
  for (let c = 0; c < CHANNELS; c++) {
    for (let j = 0; j < frames; j++) mel[c * frames + j] = x[c * padded + j] * voice.melStd + voice.melMean;
  }
  const spec = await sessions.vocoder.run({ mel: float(mel, [1, CHANNELS, frames]) });
  return trimSilence(istft(spec.real.data as Float32Array, spec.imag.data as Float32Array, frames));
}
