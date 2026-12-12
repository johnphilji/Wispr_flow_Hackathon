/**
 * continuity.ts – One household's story across visits: what was recorded last time, what this
 * visit recorded, and what comes next. Built only from confirmed records and follow-ups.
 *
 * Factual by design: values are "changed" or "unchanged", never better, worse or normal.
 */

import { compareVisits, type FieldComparison } from "./compare";
import type { FieldKey, FollowUpAction, InputMode, VisitRecord } from "./types";

type Value = string | number | boolean;

export interface ContinuityValue {
  key: FieldKey;
  /** undefined when the visit has no value for this field. */
  value?: Value;
  /** The worker's own words, when the value came from speech or text. */
  heard?: string;
}

export interface ContinuityChange extends ContinuityValue {
  previous?: Value;
  delta?: number;
  /** The worker corrected this field while speaking. */
  selfCorrected: boolean;
}

export interface ContinuityGap {
  key: FieldKey;
  /** "not_recorded" was said or chosen; "missing" was simply never mentioned. */
  reason: "not_recorded" | "missing";
  previous?: Value;
}

export interface Continuity {
  previous: {
    recordId: string;
    date?: string;
    inputMode: InputMode;
    values: ContinuityValue[];
    openFollowUps: FollowUpAction[];
  } | null;
  today: {
    recordId: string;
    date?: string;
    inputMode: InputMode;
    newlyRecorded: ContinuityChange[];
    changed: ContinuityChange[];
    unchanged: ContinuityChange[];
    gaps: ContinuityGap[];
  };
  next: {
    nextVisit?: string;
    created: FollowUpAction[];
    stillOpen: FollowUpAction[];
    completed: FollowUpAction[];
    notCompleted: FollowUpAction[];
  };
}

const visitDate = (r: VisitRecord) => r.values?.visit_date ?? r.visit_date;

/** The confirmed visit immediately before `current`; unlike "latest other", right for old records too. */
export function getVisitBefore(
  timeline: VisitRecord[],
  current: VisitRecord
): VisitRecord | null {
  return (
    timeline
      .filter(
        (r) => r.id !== current.id && r.confirmed !== false && r.created_at < current.created_at
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null
  );
}

export function buildContinuity(
  current: VisitRecord,
  previous: VisitRecord | null,
  followUps: FollowUpAction[]
): Continuity {
  // The next-visit date belongs under "next", not among the health facts.
  const items = compareVisits(previous, current).items.filter((i) => i.key !== "next_visit");
  const corrected = new Set<string>((current.corrections ?? []).map((c) => c.field));

  const toChange = (i: FieldComparison): ContinuityChange => ({
    key: i.key,
    value: i.currentValue,
    previous: i.previousValue,
    delta: i.numericDelta,
    heard: current.meta?.[i.key]?.source_phrase,
    selfCorrected: corrected.has(i.key),
  });
  const ofKind = (kind: FieldComparison["kind"]) => items.filter((i) => i.kind === kind).map(toChange);

  const closedHere = (f: FollowUpAction) => f.closed_by_visit_id === current.id;
  const existedBefore = (f: FollowUpAction) =>
    f.visit_id !== current.id &&
    f.created_at <= current.created_at &&
    // A referral is made while the visit is still open, a little before it is saved
    !(f.referral_id && f.created_at.slice(0, 10) === current.created_at.slice(0, 10));

  return {
    previous: previous && {
      recordId: previous.id,
      date: visitDate(previous),
      inputMode: previous.input_mode,
      values: items
        .filter((i) => i.previousValue !== undefined)
        .map((i) => ({
          key: i.key,
          value: i.previousValue,
          heard: previous.meta?.[i.key]?.source_phrase,
        })),
      openFollowUps: followUps.filter(
        (f) => existedBefore(f) && (f.status === "pending" || closedHere(f))
      ),
    },
    today: {
      recordId: current.id,
      date: visitDate(current),
      inputMode: current.input_mode,
      newlyRecorded: ofKind("newly_recorded"),
      changed: ofKind("changed"),
      unchanged: ofKind("unchanged"),
      gaps: items
        .filter((i) => i.currentValue === undefined)
        .map((i) => ({
          key: i.key,
          reason:
            current.meta?.[i.key]?.status === "not_recorded" ||
            current.values?.[i.key] === "not_recorded"
              ? "not_recorded"
              : "missing",
          previous: i.previousValue,
        })),
    },
    next: {
      nextVisit: current.values?.next_visit ?? current.next_visit_date,
      created: followUps.filter((f) => f.visit_id === current.id && f.status === "pending"),
      stillOpen: followUps.filter((f) => f.visit_id !== current.id && f.status === "pending"),
      completed: followUps.filter((f) => closedHere(f) && f.status === "completed"),
      notCompleted: followUps.filter((f) => closedHere(f) && f.status === "not_completed"),
    },
  };
}
