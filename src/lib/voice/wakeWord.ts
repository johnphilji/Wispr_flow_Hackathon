/**
 * wakeWord.ts – "Hey Saathi": opens the assistant without a tap, while the app is on screen.
 * Only the downloaded Hindi model listens for it, whatever the app language: sound is checked in
 * memory on this phone and never sent or kept. A first, light recogniser knows only the call; the
 * sentence is read in full only after it. Off until she turns it on. A web page cannot hear with
 * the screen off or another app in front, so never promise that.
 */

import type { AppLang } from "../lang";
import { loadModel, modelLang, type VoskModel, type VoskRecognizer } from "./models";

const KEY = "asha.wake.v1";
const listeners = new Set<() => void>();

export function wakeOn(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
export function setWakeOn(on: boolean): void {
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // Preference only
  }
  listeners.forEach((fn) => fn());
}
export function subscribeWake(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Everything the light recogniser can write; "[unk]" takes all other speech. */
export const WAKE_GRAMMAR = ["हे साथी", "है साथी", "हेलो साथी", "सुनो साथी", "साथी", "हे", "[unk]"];

/** "साथी" alone is an ordinary word ("मेरे साथी"), so the call needs both words, at the start. */
export const isWakeCall = (heard: string): boolean => /^(हे|है|हेलो|सुनो) साथी/.test(heard.trim());

/** What followed the call in the same breath. The full recogniser often writes "साथ ही" for "साथी". */
export function commandAfterCall(sentence: string): string | null {
  const m = sentence.trim().match(/^(?:\S+\s+){0,2}?(?:साथी|साथ\s?ही|साथ\s?थी|हाथी)(?:\s+(.*))?$/);
  const rest = m?.[1]?.trim() ?? "";
  return rest.length > 2 ? rest : null;
}

const RATE = 16_000;
const CHUNK = 4096;
/** About ten seconds: one call with one command. */
const KEEP_CHUNKS = 40;

/** A call with nothing after it, or a noisy room: stop waiting for the end of the sentence. */
const SENTENCE_MS = 8000;

/** Reads the sentence from the call onwards, and goes on until she stops speaking. */
function readSentence(model: VoskModel, soFar: Float32Array[], done: (text: string) => void) {
  const full = new model.KaldiRecognizer(RATE);
  let latest = "";
  let over = false;
  const finish = (text: string) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    try {
      full.remove();
    } catch {
      // The model was already unloaded
    }
    done(text);
  };
  const timer = setTimeout(() => finish(latest), SENTENCE_MS);
  full.on("partialresult", (m) => (latest = m.result?.partial || latest));
  full.on("result", (m) => m.result?.text && finish(m.result.text));
  const feed = (c: Float32Array) => !over && full.acceptWaveformFloat(c, RATE);
  soFar.forEach(feed);
  return feed;
}

/** Listens until the call is heard once. Returns a stop function that frees the microphone at once. */
export function listenForCall(
  lang: AppLang,
  on: { heard?: () => void; call: (command: string | null) => void; ready?: () => void; failed: (denied: boolean) => void }
): () => void {
  let stopped = false;
  let stream: MediaStream | null = null;
  let audio: AudioContext | null = null;
  let light: VoskRecognizer | null = null;
  const wake = () => void audio?.resume().catch(() => {});

  function stop() {
    if (stopped) return;
    stopped = true;
    document.removeEventListener("pointerdown", wake);
    stream?.getTracks().forEach((t) => t.stop());
    void audio?.close().catch(() => {});
    try {
      light?.remove();
    } catch {
      // The model was already unloaded
    }
  }

  void (async () => {
    try {
      const model = await loadModel("hi");
      if (stopped) return;
      const mic = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
      if (stopped) return mic.getTracks().forEach((t) => t.stop());
      stream = mic;
      audio = new AudioContext({ sampleRate: RATE });
      light = new model.KaldiRecognizer(RATE, JSON.stringify(WAKE_GRAMMAR));
      let kept: Float32Array[] = [];
      let called = false;
      let feedSentence: ((c: Float32Array) => void) | null = null;
      light.on("result", (m) => {
        if (stopped || called) return;
        const sentence = kept;
        kept = [];
        if (!isWakeCall(m.result?.text ?? "")) return;
        called = true;
        on.heard?.();
        // Her command can only be read here if she speaks Hindi; otherwise the assistant asks.
        if (modelLang(lang) !== "hi") {
          stop();
          on.call(null);
          return;
        }
        feedSentence = readSentence(model, sentence, (text) => {
          if (stopped) return;
          stop();
          on.call(commandAfterCall(text));
        });
      });
      const tap = audio.createScriptProcessor(CHUNK, 1, 1);
      tap.onaudioprocess = (e) => {
        if (stopped) return;
        const samples = new Float32Array(e.inputBuffer.getChannelData(0));
        if (feedSentence) return void feedSentence(samples);
        kept.push(samples);
        if (kept.length > KEEP_CHUNKS) kept.shift();
        light!.acceptWaveformFloat(samples.slice(), RATE);
      };
      audio.createMediaStreamSource(mic).connect(tap);
      tap.connect(audio.destination);
      document.addEventListener("pointerdown", wake); // some browsers start sound work only after a touch
      wake();
      on.ready?.();
    } catch (e) {
      if (stopped) return;
      stop();
      const name = (e as DOMException)?.name;
      on.failed(name === "NotAllowedError" || name === "SecurityError");
    }
  })();
  return stop;
}
