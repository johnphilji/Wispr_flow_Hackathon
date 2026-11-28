/**
 * compare.ts – Pure factual comparison between a previous confirmed VisitRecord
 * and the current VisitDraft / VisitRecord.
 *
 * Strictly factual: never describes a change as medically good or bad,
 * never diagnoses, and never invents missing historical values.
 */

import type { FieldKey, VisitDraft, VisitRecord, VisitValues } from "./types";
import { FIELD_ORDER } from "./extract";

export type ChangeKind =
  | "changed"
  | "unchanged"
  | "newly_recorded"
  | "missing_now"
  | "both_missing";

export interface FieldComparison {
  key: FieldKey;
  kind: ChangeKind;
  previousValue: string | number | boolean | undefined;
  currentValue: string | number | boolean | undefined;
  /** Factual numeric difference (e.g. +2 or -1.5), never a clinical judgement */
  numericDelta?: number;
}

export interface VisitComparison {
  hasPrevious: boolean;
  previousVisitDate?: string;
  items: FieldComparison[];
  changedCount: number;
  unchangedCount: number;
  newlyRecordedCount: number;
}

const COMPARE_KEYS: FieldKey[] = FIELD_ORDER.filter(
  (k) => k !== "visit_date" && k !== "woman_name"
);

function getRecordedValue(
  source: VisitRecord | VisitDraft,
  key: FieldKey
): string | number | boolean | undefined {
  const vals: VisitValues | undefined =
    "values" in source && source.values ? source.values : undefined;
  const val = vals?.[key];
  const metaStatus = source.meta?.[key]?.status;

  if (metaStatus === "missing" || metaStatus === "not_recorded") {
    return undefined;
  }
  if (val === "not_recorded" || val === undefined || val === null || val === "") {
    return undefined;
  }
  return val;
}

export function compareVisits(
  previous: VisitRecord | null,
  current: VisitDraft | VisitRecord
): VisitComparison {
  const items: FieldComparison[] = [];
  let changedCount = 0;
  let unchangedCount = 0;
  let newlyRecordedCount = 0;

  for (const key of COMPARE_KEYS) {
    const prevVal = previous ? getRecordedValue(previous, key) : undefined;
    const currVal = getRecordedValue(current, key);

    if (prevVal === undefined && currVal === undefined) {
      items.push({
        key,
        kind: "both_missing",
        previousValue: undefined,
        currentValue: undefined,
      });
    } else if (prevVal === undefined && currVal !== undefined) {
      newlyRecordedCount += 1;
      items.push({
        key,
        kind: "newly_recorded",
        previousValue: undefined,
        currentValue: currVal,
      });
    } else if (prevVal !== undefined && currVal === undefined) {
      items.push({
        key,
        kind: "missing_now",
        previousValue: prevVal,
        currentValue: undefined,
      });
    } else if (prevVal === currVal) {
      unchangedCount += 1;
      items.push({
        key,
        kind: "unchanged",
        previousValue: prevVal,
        currentValue: currVal,
      });
    } else {
      changedCount += 1;
      const numericDelta =
        typeof prevVal === "number" && typeof currVal === "number"
          ? Number((currVal - prevVal).toFixed(2))
          : undefined;
      items.push({
        key,
        kind: "changed",
        previousValue: prevVal,
        currentValue: currVal,
        numericDelta,
      });
    }
  }

  return {
    hasPrevious: previous !== null,
    previousVisitDate:
      previous?.values?.visit_date ?? previous?.visit_date ?? undefined,
    items,
    changedCount,
    unchangedCount,
    newlyRecordedCount,
  };
}

