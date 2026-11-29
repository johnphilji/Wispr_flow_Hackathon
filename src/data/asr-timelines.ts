/**
 * asr-timelines.ts – Hand-written deterministic ASR event timelines for replay & testing,
 * plus a replay(timeline, onEvent, speedFactor) helper.
 */

import type { AsrEvent } from "@/lib/live/types";

export interface AsrTimeline {
  id: string;
  label: string;
  description: string;
  events: AsrEvent[];
}

export const DEMO_TIMELINE: AsrTimeline = {
  id: "demo",
  label: "1. Full Demo (self-corrections + relative dates)",
  description: "Sunita, month 7->8, weight 54->56, iron true, last -3w, next kal->parso",
  events: [
    { kind: "interim", text: "Aaj Sunita", t: 200 },
    {
      kind: "final",
      text: "Aaj Sunita ke ghar gayi. Teen hafte pehle gayi thi.",
      t: 700,
    },
    { kind: "interim", text: "Saatva mahina chal raha hai", t: 1200 },
    {
      kind: "final",
      text: "Saatva mahina chal raha hai, nahi aathva mahina.",
      t: 1800,
    },
    { kind: "interim", text: "Wajan 54 kilo", t: 2300 },
    {
      kind: "final",
      text: "Wajan 54 kilo hai, matlab 56 kilo hai. Iron ki goli di hai.",
      t: 2900,
    },
    {
      kind: "final",
      text: "Agli visit kal karni hai, sorry parso karni hai.",
      t: 3600,
    },
  ],
};

export const FLICKER_TIMELINE: AsrTimeline = {
  id: "flicker",
  label: "2. Interim Flicker (54 -> 45 -> 54)",
  description: "Shows ASR interim flicker settling cleanly with zero false corrections",
  events: [
    { kind: "interim", text: "Sunita ke ghar gayi", t: 200 },
    { kind: "final", text: "Sunita ke ghar gayi", t: 600 },
    { kind: "interim", text: "wajan 54 kilo", t: 1000 },
    { kind: "interim", text: "wajan 45 kilo", t: 1200 },
    { kind: "final", text: "wajan 54 kilo hai", t: 1600 },
  ],
};

export const DEVANAGARI_TIMELINE: AsrTimeline = {
  id: "devanagari",
  label: "3. Devanagari Hindi",
  description: "Meena, month 6, weight 50 kg, next visit +7 days",
  events: [
    { kind: "interim", text: "आज मीना के घर गई", t: 250 },
    {
      kind: "final",
      text: "आज मीना के घर गई। छठा महीना चल रहा है। वजन पचास किलो है। अगले हफ्ते जाना है।",
      t: 900,
    },
  ],
};

export const ASR_TIMELINES: AsrTimeline[] = [
  DEMO_TIMELINE,
  FLICKER_TIMELINE,
  DEVANAGARI_TIMELINE,
];

/**
 * Replay an AsrEvent timeline with setTimeout scaling.
 * Returns a cancel() function to stop playback cleanly.
 */
export function replay(
  timeline: AsrEvent[],
  onEvent: (event: AsrEvent) => void,
  speedFactor = 1
): () => void {
  const timers: Array<ReturnType<typeof setTimeout>> = [];
  const factor = speedFactor > 0 ? speedFactor : 1;

  for (const ev of timeline) {
    const delay = Math.max(0, Math.round(ev.t / factor));
    const timer = setTimeout(() => {
      onEvent(ev);
    }, delay);
    timers.push(timer);
  }

  return () => {
    for (const timer of timers) {
      clearTimeout(timer);
    }
  };
}

