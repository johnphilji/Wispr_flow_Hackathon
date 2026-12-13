/**
 * bargeIn.ts – Hands-free mode only: notices that she has started to speak while Saathi is speaking.
 * It measures loudness and nothing else: no words are recognised, recorded or sent.
 */

const KEY = "asha.hands_free.v1";
const CHECK_MS = 50;
/** Speech must last this long, so a door or a dog does not interrupt. */
export const HOLD_MS = 350;
/** The room, and what is left of Saathi's own voice, is measured first. */
export const LEARN_MS = 1500;
const LEAST = 0.035;

export function handsFree(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
export function setHandsFree(on: boolean): void {
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // Preference only
  }
}

/** Feed it loudness readings; true once someone has clearly been speaking for HOLD_MS. */
export function speechDetector(): (level: number, atMs: number) => boolean {
  const recent: number[] = []; // about two seconds
  let start: number | null = null;
  let since: number | null = null;
  let gaps = 0;
  return (level, at) => {
    start ??= at;
    const usual = [...recent].sort((a, b) => a - b)[Math.floor(recent.length * 0.75)] ?? 0;
    recent.push(level);
    if (recent.length > 40) recent.shift();
    if (at - start < LEARN_MS) return false;
    if (level > Math.max(LEAST, usual * 2.5)) {
      since ??= at;
      gaps = 0;
      return at - since >= HOLD_MS;
    }
    // Short dips between syllables do not start the count again.
    if (since !== null && ++gaps > 3) since = null;
    return false;
  };
}

/** Calls `onSpeech` once, with the microphone already released. Returns a stop function. */
export function watchForSpeech(onSpeech: () => void): () => void {
  let stopped = false;
  let stream: MediaStream | null = null;
  let audio: AudioContext | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  const stop = () => {
    stopped = true;
    if (timer) clearInterval(timer);
    stream?.getTracks().forEach((t) => t.stop());
    if (audio && audio.state !== "closed") void audio.close().catch(() => {});
    timer = stream = audio = null;
  };
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof AudioContext === "undefined") return stop;
  navigator.mediaDevices
    .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } })
    .then((s) => {
      if (stopped) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      audio = new AudioContext();
      const meter = audio.createAnalyser();
      meter.fftSize = 1024;
      audio.createMediaStreamSource(s).connect(meter);
      const wave = new Float32Array(meter.fftSize);
      const heard = speechDetector();
      timer = setInterval(() => {
        meter.getFloatTimeDomainData(wave);
        if (!heard(Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length), performance.now())) return;
        stop();
        onSpeech();
      }, CHECK_MS);
    })
    .catch(() => {}); // Not allowed: tapping still interrupts
  return stop;
}
