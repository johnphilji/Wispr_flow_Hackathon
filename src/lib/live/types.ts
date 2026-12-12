/**
 * Data model for the deterministic Live Register reconciliation engine.
 */

export type AsrEvent = {
  kind: "interim" | "final";
  text: string;
  t: number;
};

export type LiveField =
  | "woman_name"
  | "visit_date"
  | "pregnancy_month"
  | "weight_kg"
  | "iron_given"
  | "hemoglobin"
  | "next_visit"
  | "last_visit_date"
  | "blood_pressure";

export type Mention = {
  field?: LiveField;
  kind: "typed" | "bare_number" | "bare_temporal";
  value: string | number | boolean;
  start: number;
  end: number;
  phrase: string;
};

export type FieldState = {
  value: string | number | boolean | null;
  status:
    | "tentative"
    | "settled"
    | "corrected"
    | "derived"
    | "needs_check"
    | "missing";
  span: [number, number] | null;
  phrase: string | null;
  locked: boolean;
  firstSeq: number;
  firstT: number;
  /** Length of the final transcript when the worker locked this field by hand. */
  lockedAt?: number;
};

export type Correction = {
  field: LiveField;
  from: unknown;
  to: unknown;
  cue: string;
  cueSpan: [number, number];
  seq: number;
};

export type FieldEvent = {
  seq: number;
  t: number;
  field: LiveField;
  kind: "set" | "revise" | "correct" | "lock";
  from: unknown;
  to: unknown;
  phrase: string | null;
};

export type Ambiguity = {
  /** Why the app is asking; lets the UI word the question in the chosen language. */
  reason?: "conflict" | "which_field" | "past_or_future";
  question: string;
  options: { label: string; field: LiveField; value: unknown }[];
};

export type LiveState = {
  finalText: string;
  interimText: string;
  seq: number;
  fields: Record<LiveField, FieldState>;
  corrections: Correction[];
  history: FieldEvent[];
  ambiguities: Ambiguity[];
};

