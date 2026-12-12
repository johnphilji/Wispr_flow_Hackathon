/**
 * localRecognition.ts – The installed offline model behind the same interface as the browser's
 * SpeechRecognition, so voice sessions, correction handling and extraction do not change.
 * Audio goes from the microphone to the recogniser in memory and is then gone.
 */

import type { AppLang } from "../lang";
import { loadModel, type VoskRecognizer } from "./models";

type Handler<T> = ((event: T) => void) | null;
interface LocalResult {
  isFinal: boolean;
  length: number;
  [index: number]: { transcript: string; confidence: number };
}

const CHUNK = 4096;
/** One-answer sessions close after this much silence, as browsers do. */
const SILENCE_MS = 10_000;

export class LocalRecognition extends EventTarget {
  continuous = false;
  interimResults = true;
  lang = "hi-IN";
  maxAlternatives = 1;
  onstart: (() => void) | null = null;
  onresult: Handler<{ resultIndex: number; results: LocalResult[] }> = null;
  onerror: Handler<{ error: string }> = null;
  onend: (() => void) | null = null;

  private ended = false;
  private stopping = false;
  private stream: MediaStream | null = null;
  private audio: AudioContext | null = null;
  private recognizer: VoskRecognizer | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** The engine answers every chunk once, in order; this shows when it has caught up. */
  private sent = 0;
  private answered = 0;

  start(): void {
    void this.open();
  }

  private async open() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
    } catch (e) {
      const name = (e as DOMException)?.name;
      this.finish(name === "NotAllowedError" || name === "SecurityError" ? "not-allowed" : "audio-capture");
      return;
    }
    if (this.ended) return this.release();
    try {
      const model = await loadModel(this.lang.slice(0, 2) as AppLang);
      if (this.ended) return;
      // 16 kHz is what the models were trained on.
      const audio = (this.audio = new AudioContext({ sampleRate: 16000 }));
      const recognizer = (this.recognizer = new model.KaldiRecognizer(audio.sampleRate));
      recognizer.on("partialresult", (m) => this.answer(m.result?.partial ?? "", false));
      recognizer.on("result", (m) => this.answer(m.result?.text ?? "", true));
      recognizer.on("error", () => this.finish("service-not-allowed"));
      // ScriptProcessor needs no separate worklet file; the recognition itself is in a worker.
      const tap = audio.createScriptProcessor(CHUNK, 1, 1);
      tap.onaudioprocess = (e) => {
        if (this.ended || this.stopping) return;
        this.sent++;
        recognizer.acceptWaveformFloat(new Float32Array(e.inputBuffer.getChannelData(0)), audio.sampleRate);
      };
      audio.createMediaStreamSource(this.stream).connect(tap);
      tap.connect(audio.destination);
      await audio.resume();
    } catch {
      this.finish("service-not-allowed");
      return;
    }
    if (this.ended) return;
    this.onstart?.(); // only now are words really being heard
    this.waitForSpeech();
    if (this.stopping) this.askForRest();
  }

  private waitForSpeech() {
    if (this.timer) clearTimeout(this.timer);
    if (!this.continuous) this.timer = setTimeout(() => this.finish("no-speech"), SILENCE_MS);
  }

  private answer(transcript: string, isFinal: boolean) {
    if (this.ended) return;
    this.answered++;
    if (transcript && (isFinal || this.interimResults)) {
      this.waitForSpeech();
      this.onresult?.({ resultIndex: 0, results: [{ isFinal, length: 1, 0: { transcript, confidence: 1 } }] });
    }
    if (this.stopping && this.answered >= this.sent) this.finish();
  }

  private askForRest() {
    this.sent++;
    this.recognizer?.retrieveFinalResult();
  }

  /** Finish what was already said; results still arrive, then onend. */
  stop(): void {
    if (this.ended || this.stopping) return;
    this.stopping = true;
    if (this.recognizer) this.askForRest();
    else this.finish(); // the model was still loading: nothing was heard yet
  }

  abort(): void {
    this.finish("aborted");
  }

  private finish(error?: string) {
    if (this.ended) return;
    this.ended = true;
    this.release();
    if (error) this.onerror?.({ error });
    this.onend?.();
  }

  private release() {
    if (this.timer) clearTimeout(this.timer);
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.audio?.close().catch(() => {});
    try {
      this.recognizer?.remove();
    } catch {
      // The model was already unloaded
    }
    this.stream = this.audio = this.recognizer = null;
  }
}
