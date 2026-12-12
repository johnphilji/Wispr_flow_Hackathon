/**
 * dsp.ts – The arithmetic around the three networks of the built-in voice (no DOM, no network calls).
 * Ported from the Python runtime of indic-tiny-tts (MIT, Sulabh Katiyar) and checked against it.
 */

export interface VoiceConfig {
  /** Symbol table; the position is the id. Entry 0 is the blank between letters. */
  symbols: string[];
  language: number;
  speaker: number;
  style: number;
  lengthScale: number;
  melMean: number;
  melStd: number;
  steps: number;
  temperature: number;
}

export const SAMPLE_RATE = 24_000;
const N_FFT = 1024;
const HOP = 256;

/** Letters to ids, with a blank around every one. Letters the voice does not know are left out. */
export function encodeText(text: string, symbols: string[]): number[] {
  const table = new Map(symbols.map((s, i) => [s, i]));
  const ids = [0];
  for (const ch of Array.from(text)) {
    const id = table.get(`c:${ch}`);
    if (id !== undefined) ids.push(id, 0);
  }
  return ids;
}

/** How many frames each letter lasts, and the total (padded to an even number for the decoder). */
export function durations(logw: Float32Array, lengthScale: number) {
  const widths = Float32Array.from(logw, (v) => Math.ceil(Math.exp(v)) * lengthScale);
  let sum = 0;
  for (let i = 0; i < widths.length; i++) sum += widths[i];
  const frames = Math.trunc(Math.max(sum, 1));
  return { widths, frames, padded: Math.ceil(frames / 2) * 2 };
}

/** Stretch the letter features (channels × letters) to frames. */
export function regulate(mu: Float32Array, channels: number, widths: Float32Array, frames: number, padded: number) {
  const letters = widths.length;
  const out = new Float32Array(channels * padded);
  const mask = new Float32Array(padded);
  let letter = 0;
  let end = widths[0];
  for (let j = 0; j < frames; j++) {
    while (letter < letters && end <= j) end += widths[++letter] ?? Infinity;
    if (letter >= letters) break;
    mask[j] = 1;
    for (let c = 0; c < channels; c++) out[c * padded + j] = mu[c * letters + letter];
  }
  return { out, mask };
}

/** Normal random numbers with a fixed seed: the same sentence always sounds the same. */
export function gaussian(n: number, scale: number, seed = 1): Float32Array {
  let s = seed >>> 0;
  const uniform = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 2) {
    const r = Math.sqrt(-2 * Math.log(1 - uniform())) * scale;
    const a = 2 * Math.PI * uniform();
    out[i] = r * Math.cos(a);
    if (i + 1 < n) out[i + 1] = r * Math.sin(a);
  }
  return out;
}

const REV = new Uint16Array(N_FFT);
for (let i = 0; i < N_FFT; i++) REV[i] = (REV[i >> 1] >> 1) | (i & 1 ? N_FFT / 2 : 0);
const COS = Float64Array.from({ length: N_FFT / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / N_FFT));
const SIN = Float64Array.from({ length: N_FFT / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / N_FFT));
const HANN = Float64Array.from({ length: N_FFT }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N_FFT));

/** In-place inverse FFT (unscaled) of N_FFT points. */
function inverseFft(re: Float64Array, im: Float64Array) {
  for (let i = 0; i < N_FFT; i++) {
    const j = REV[i];
    if (j > i) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= N_FFT; size *= 2) {
    const half = size / 2;
    const step = N_FFT / size;
    for (let start = 0; start < N_FFT; start += size) {
      for (let k = 0; k < half; k++) {
        const a = start + k;
        const b = a + half;
        const c = COS[k * step];
        const s = SIN[k * step];
        const tr = re[b] * c - im[b] * s;
        const ti = re[b] * s + im[b] * c;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
      }
    }
  }
}

/** Spectrum (513 bins × frames) to sound, as torch.istft with centre padding and a Hann window. */
export function istft(real: Float32Array, imag: Float32Array, frames: number): Float32Array {
  const bins = N_FFT / 2 + 1;
  const total = N_FFT + HOP * (frames - 1);
  const sum = new Float64Array(total);
  const env = new Float64Array(total);
  const re = new Float64Array(N_FFT);
  const im = new Float64Array(N_FFT);
  for (let t = 0; t < frames; t++) {
    for (let f = 0; f < bins; f++) {
      const r = real[f * frames + t];
      const i = f === 0 || f === bins - 1 ? 0 : imag[f * frames + t];
      re[f] = r;
      im[f] = i;
      if (f > 0 && f < bins - 1) {
        re[N_FFT - f] = r;
        im[N_FFT - f] = -i;
      }
    }
    inverseFft(re, im);
    const at = t * HOP;
    for (let i = 0; i < N_FFT; i++) {
      sum[at + i] += (re[i] / N_FFT) * HANN[i];
      env[at + i] += HANN[i] * HANN[i];
    }
  }
  const pad = N_FFT / 2;
  const out = new Float32Array(Math.max(0, total - N_FFT));
  for (let i = 0; i < out.length; i++) {
    const v = sum[i + pad] / (env[i + pad] || 1);
    out[i] = v > 1 ? 1 : v < -1 ? -1 : v;
  }
  return out;
}

/** Cut the silence at both ends so the app decides the pauses, with a short fade against clicks. */
export function trimSilence(wav: Float32Array): Float32Array {
  const WINDOW = 240; // 10 ms
  let peak = 0;
  for (let i = 0; i < wav.length; i++) peak = Math.max(peak, Math.abs(wav[i]));
  if (peak === 0) return new Float32Array(0);
  const loud = (from: number) => {
    let e = 0;
    for (let i = from; i < Math.min(from + WINDOW, wav.length); i++) e += wav[i] * wav[i];
    return Math.sqrt(e / WINDOW) > peak * 0.012;
  };
  let start = 0;
  while (start < wav.length && !loud(start)) start += WINDOW;
  let end = wav.length;
  while (end > start && !loud(Math.max(0, end - WINDOW))) end -= WINDOW;
  // Soft consonants at the edges are quiet: keep a little around them.
  start = Math.max(0, start - WINDOW * 4);
  end = Math.min(wav.length, end + WINDOW * 8);
  const gain = Math.min(2, 0.85 / peak);
  const out = Float32Array.from(wav.subarray(start, end), (v) => v * gain);
  for (let i = 0; i < WINDOW && i < out.length / 2; i++) {
    out[i] *= i / WINDOW;
    out[out.length - 1 - i] *= i / WINDOW;
  }
  return out;
}
