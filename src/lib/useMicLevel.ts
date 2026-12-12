/**
 * useMicLevel – optional 0–1 loudness while listening, from the Web Audio API.
 *
 * It only shows that the microphone hears sound; it says nothing about recognition.
 * Skipped on phones, where opening a second audio stream can take the microphone away from
 * speech recognition, and whenever permission has not already been granted (no extra prompt).
 */

"use client";

import { useEffect, useState } from "react";

export function useMicLevel(enabled: boolean): number | null {
  const [level, setLevel] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled || typeof navigator === "undefined") return;
    if (/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === "undefined") return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;

    const release = () => {
      if (timer !== null) clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
      if (ctx && ctx.state !== "closed") ctx.close().catch(() => {});
      timer = null;
      stream = null;
      ctx = null;
    };

    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((s) => {
        stream = s;
        if (cancelled) {
          release();
          return;
        }
        ctx = new AudioContext();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        ctx.createMediaStreamSource(s).connect(analyser);
        const samples = new Uint8Array(analyser.fftSize);
        timer = setInterval(() => {
          analyser.getByteTimeDomainData(samples);
          let peak = 0;
          for (const v of Array.from(samples)) peak = Math.max(peak, Math.abs(v - 128));
          setLevel(Math.min(1, peak / 64));
        }, 120);
      })
      .catch(release);

    return () => {
      cancelled = true;
      release();
      setLevel(null);
    };
  }, [enabled]);

  return level;
}
