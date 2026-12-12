/**
 * stressScenarios.ts – The phrases a mentor is likely to try, run through the same functions a
 * real visit uses (reconcile, lockField, the visit draft bridge). The /stress-test page and the
 * Vitest suite both use this file, so what is shown on screen is what is tested.
 *
 * All input is synthetic text. A pass says the text was understood, not that a microphone
 * would have produced that text.
 */

import { addDaysISO } from "./dates";
import { liveStateToVisitDraft } from "./live/bridge";
import { createInitialLiveState, lockField, reconcile } from "./live/reconcile";
import type { AsrEvent, LiveField, LiveState } from "./live/types";

type Value = string | number | boolean;

export type StressStep =
  | { kind: AsrEvent["kind"]; text: string }
  | { kind: "edit"; field: LiveField; value: Value };

export interface StressExpectation {
  /** Exactly these fields, with these values. The default visit date is left out. */
  fields: Partial<Record<LiveField, Value>>;
  /** Exactly these corrections, in order. */
  corrections: Array<{ field: LiveField; from: Value; to: Value }>;
  /** Number of questions the app should ask. */
  questions: number;
}

export interface StressScenario {
  id: string;
  title: { hi: string; en: string; mr: string };
  steps: StressStep[];
  expect: (today: string) => StressExpectation;
}

export interface StressResult extends StressExpectation {
  questionTexts: string[];
  state: LiveState;
  passed: { fields: boolean; corrections: boolean; questions: boolean };
  pass: boolean;
}

const final = (text: string): StressStep => ({ kind: "final", text });
const interim = (text: string): StressStep => ({ kind: "interim", text });

export const STRESS_SCENARIOS: StressScenario[] = [
  {
    id: "weight",
    title: { hi: "Seedha wajan", en: "Plain weight", mr: "साधे वजन" },
    steps: [final("Wajan 54 kilo hai.")],
    expect: () => ({ fields: { weight_kg: 54 }, corrections: [], questions: 0 }),
  },
  {
    id: "weight-correction",
    title: { hi: "Wajan sudhara", en: "Corrected weight", mr: "दुरुस्त वजन" },
    steps: [final("Wajan 54 kilo hai."), final("54 nahi, 56 kilo.")],
    expect: () => ({
      fields: { weight_kg: 56 },
      corrections: [{ field: "weight_kg", from: 54, to: 56 }],
      questions: 0,
    }),
  },
  {
    id: "iron-negation",
    title: { hi: "Iron nahi di", en: "Iron not given", mr: "लोह दिले नाही" },
    steps: [final("Iron ki goli nahi di.")],
    expect: () => ({ fields: { iron_given: false }, corrections: [], questions: 0 }),
  },
  {
    id: "month-correction",
    title: { hi: "Mahina sudhara", en: "Corrected month", mr: "दुरुस्त महिना" },
    steps: [final("Saatva mahina nahi, aathva mahina.")],
    expect: () => ({
      fields: { pregnancy_month: 8 },
      corrections: [{ field: "pregnancy_month", from: 7, to: 8 }],
      questions: 0,
    }),
  },
  {
    id: "next-visit",
    title: { hi: "Agli visit parso", en: "Next visit, day after tomorrow", mr: "पुढील भेट परवा" },
    steps: [final("Agli visit parso hai.")],
    expect: (today) => ({
      fields: { next_visit: addDaysISO(today, 2) },
      corrections: [],
      questions: 0,
    }),
  },
  {
    id: "kal-future",
    title: { hi: "Kal, vaakya se aage ka din", en: "“Kal” read from the sentence as tomorrow", mr: "“Kal” वाक्यावरून उद्या" },
    steps: [final("Kal jaana hai.")],
    expect: (today) => ({
      fields: { next_visit: addDaysISO(today, 1) },
      corrections: [],
      questions: 0,
    }),
  },
  {
    id: "unknown-weight",
    title: { hi: "Wajan nahi pata", en: "Weight not known", mr: "वजन माहीत नाही" },
    steps: [final("Wajan nahi pata.")],
    expect: () => ({ fields: { weight_kg: "not_recorded" }, corrections: [], questions: 0 }),
  },
  {
    id: "duplicate-final",
    title: { hi: "Wahi result do baar", en: "Same final result twice", mr: "तोच निकाल दोनदा" },
    steps: [
      final("Wajan 54 kilo hai, nahi 56 kilo hai."),
      final("Wajan 54 kilo hai, nahi 56 kilo hai."),
    ],
    expect: () => ({
      fields: { weight_kg: 56 },
      corrections: [{ field: "weight_kg", from: 54, to: 56 }],
      questions: 0,
    }),
  },
  {
    id: "manual-lock",
    title: { hi: "Haath se badla, phir doosri baat", en: "Edited by hand, then other speech", mr: "हाताने बदलले, मग दुसरे बोलणे" },
    steps: [
      final("Wajan 54 kilo hai."),
      { kind: "edit", field: "weight_kg", value: 57 },
      final("Iron ki goli di hai."),
    ],
    expect: () => ({
      fields: { weight_kg: 57, iron_given: true },
      corrections: [],
      questions: 0,
    }),
  },
  {
    id: "interim-flicker",
    title: { hi: "Bolte hue number badla", en: "Interim words change before final", mr: "बोलताना आकडा बदलला" },
    steps: [
      interim("wajan 45"),
      interim("wajan 45 kilo"),
      interim("wajan 54 kilo"),
      final("Wajan 54 kilo hai."),
    ],
    expect: () => ({ fields: { weight_kg: 54 }, corrections: [], questions: 0 }),
  },
  {
    id: "kal-unclear",
    title: { hi: "Sirf “kal”: poochna chahiye", en: "“Kal” alone: must ask", mr: "फक्त “kal”: विचारायला हवे" },
    steps: [final("Kal.")],
    expect: () => ({ fields: {}, corrections: [], questions: 1 }),
  },
  {
    id: "devanagari",
    title: { hi: "Devanagari me, jaise Chrome deta hai", en: "Devanagari, as Chrome returns it", mr: "देवनागरी, Chrome देतो तसे" },
    steps: [final("वजन 54 किलो नहीं 56 किलो है। आयरन की गोली नहीं दी। अगली विजिट परसों है।")],
    expect: (today) => ({
      fields: { weight_kg: 56, iron_given: false, next_visit: addDaysISO(today, 2) },
      corrections: [{ field: "weight_kg", from: 54, to: 56 }],
      questions: 0,
    }),
  },
  {
    id: "marathi",
    title: { hi: "Marathi me sudhar", en: "Correction in Marathi", mr: "मराठीत दुरुस्ती" },
    steps: [final("वजन 54 किलो नाही 56 किलो. लोहाची गोळी दिली नाही. पुढची भेट परवा आहे.")],
    expect: (today) => ({
      fields: { weight_kg: 56, iron_given: false, next_visit: addDaysISO(today, 2) },
      corrections: [{ field: "weight_kg", from: 54, to: 56 }],
      questions: 0,
    }),
  },
];

export function runSteps(steps: StressStep[], today: string): LiveState {
  let state = createInitialLiveState(today);
  let t = 0;
  for (const step of steps) {
    t += 300;
    state =
      step.kind === "edit"
        ? lockField(state, step.field, step.value, t)
        : reconcile(state, { kind: step.kind, text: step.text, t }, today);
  }
  return state;
}

/** Recorded fields as the visit draft would carry them, without the default visit date. */
export function recordedFields(state: LiveState): Partial<Record<LiveField, Value>> {
  const draft = liveStateToVisitDraft(state, "simulated", "hi");
  const out: Partial<Record<LiveField, Value>> = {};
  for (const [key, meta] of Object.entries(draft.meta)) {
    const field = key as keyof typeof draft.meta;
    if (meta.status === "missing" || (field === "visit_date" && meta.status === "assumed")) continue;
    out[field] = meta.status === "not_recorded" ? "not_recorded" : draft.values[field];
  }
  if (draft.values.last_visit_date) out.last_visit_date = draft.values.last_visit_date;
  return out;
}

function sameFields(a: StressExpectation["fields"], b: StressExpectation["fields"]): boolean {
  const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)])) as LiveField[];
  return keys.every((k) => a[k] === b[k]);
}

export function runScenario(scenario: StressScenario, today: string): StressResult {
  const state = runSteps(scenario.steps, today);
  const want = scenario.expect(today);
  const fields = recordedFields(state);
  const corrections = state.corrections.map((c) => ({
    field: c.field,
    from: c.from as Value,
    to: c.to as Value,
  }));
  const passed = {
    fields: sameFields(fields, want.fields),
    corrections: JSON.stringify(corrections) === JSON.stringify(want.corrections),
    questions: state.ambiguities.length === want.questions,
  };
  return {
    fields,
    corrections,
    questions: state.ambiguities.length,
    questionTexts: state.ambiguities.map((a) => a.question),
    state,
    passed,
    pass: passed.fields && passed.corrections && passed.questions,
  };
}
