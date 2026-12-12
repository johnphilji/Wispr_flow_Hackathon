/**
 * loopCloser.ts – Pure logic for the Phase 5 Loop-Closing Moment:
 * Connects open household follow-ups & not-recorded fields from the previous visit
 * to live settled fields in LiveState. Closing is tentative until confirmed.
 */

import type { FieldKey, FollowUpAction, VisitDraft, VisitRecord } from "../types";
import type { LiveField, LiveState } from "./types";

export interface OpenLoopItem {
  id: string;
  title: string;
  fieldRef?: FieldKey;
  source: "followup" | "not_recorded";
  tentativeClosed: boolean;
  matchedValue?: string | number | boolean;
  matchedPhrase?: string | null;
}

const NOT_RECORDED_LABELS: Partial<Record<FieldKey, string>> = {
  hemoglobin: "Hemoglobin: not recorded",
  blood_pressure: "Blood pressure: not recorded",
  weight_kg: "Weight: not recorded",
  iron_given: "Iron tablets: not recorded",
  next_visit: "Next visit date",
};

const SETTLED_STATUSES = new Set(["settled", "corrected", "derived"]);

function inferFieldRef(title: string): FieldKey | undefined {
  const t = title.toLowerCase();
  if (t.includes("hemoglobin") || t.includes("hb")) return "hemoglobin";
  if (t.includes("blood pressure") || /\bbp\b/.test(t)) return "blood_pressure";
  if (t.includes("iron")) return "iron_given";
  if (t.includes("weight") || t.includes("wajan")) return "weight_kg";
  if (t.includes("next visit") || t.includes("agli visit")) return "next_visit";
  return undefined;
}

/**
 * Derive open loop items from pending follow-ups + not_recorded fields from the previous visit.
 * Old follow-ups without fieldRef are preserved as-is.
 */
export function deriveOpenLoopItems(
  pendingFollowUps: FollowUpAction[],
  previousVisit: VisitRecord | null
): OpenLoopItem[] {
  const items: OpenLoopItem[] = [];
  const coveredFields = new Set<FieldKey>();

  for (const fu of pendingFollowUps) {
    if (fu.status !== "pending") continue;
    const ref = fu.fieldRef ?? inferFieldRef(fu.title);
    if (ref) coveredFields.add(ref);
    items.push({
      id: fu.id,
      title: fu.title,
      fieldRef: fu.fieldRef, // Keep undefined for legacy items without fieldRef
      source: "followup",
      tentativeClosed: false,
    });
  }

  if (previousVisit?.meta) {
    for (const [key, meta] of Object.entries(previousVisit.meta)) {
      const fk = key as FieldKey;
      if (meta?.status === "not_recorded" && !coveredFields.has(fk)) {
        coveredFields.add(fk);
        items.push({
          id: `not-rec-${fk}`,
          title: NOT_RECORDED_LABELS[fk] ?? `${fk}: not recorded`,
          fieldRef: fk,
          source: "not_recorded",
          tentativeClosed: false,
        });
      }
    }
  }

  return items;
}

/**
 * Evaluate which open items are tentatively closed by settled live fields.
 * Tentative ASR flicker does NOT close an item.
 */
export function evaluateLoopClosures(
  items: OpenLoopItem[],
  liveState: LiveState
): { items: OpenLoopItem[]; remainingText: string | null } {
  const updated = items.map((item) => {
    const effectiveRef =
      item.fieldRef ?? (item.source === "followup" ? inferFieldRef(item.title) : undefined);

    if (!effectiveRef) {
      return { ...item, tentativeClosed: false };
    }

    const liveKey = effectiveRef as LiveField;
    const fs = liveState.fields[liveKey];
    if (
      fs &&
      SETTLED_STATUSES.has(fs.status) &&
      fs.value !== null &&
      fs.value !== undefined &&
      fs.value !== "not_recorded"
    ) {
      return {
        ...item,
        tentativeClosed: true,
        matchedValue: fs.value,
        matchedPhrase: fs.phrase,
      };
    }

    return {
      ...item,
      tentativeClosed: false,
      matchedValue: undefined,
      matchedPhrase: undefined,
    };
  });

  const stillOpen = updated.filter((i) => !i.tentativeClosed);
  const remainingText =
    stillOpen.length > 0
      ? `Ek baat baaki: ${stillOpen.map((i) => i.title).join(", ")}`
      : null;

  return { items: updated, remainingText };
}


/**
 * Same question for Steps 2 and 3, where an answer may have come from the follow-up dialogue
 * instead of the narration. Only a real recorded value closes an item, never "not recorded".
 */
export function evaluateDraftClosures(items: OpenLoopItem[], draft: VisitDraft): OpenLoopItem[] {
  return items.map((item) => {
    const ref = item.fieldRef ?? (item.source === "followup" ? inferFieldRef(item.title) : undefined);
    const meta = ref ? draft.meta[ref] : undefined;
    const value = ref ? draft.values[ref] : undefined;
    const recorded =
      !!meta &&
      meta.status !== "missing" &&
      meta.status !== "not_recorded" &&
      meta.status !== "needs_check" &&
      value !== undefined &&
      value !== "not_recorded";
    return {
      ...item,
      tentativeClosed: recorded,
      matchedValue: recorded ? value : undefined,
      matchedPhrase: recorded ? meta?.source_phrase ?? null : undefined,
    };
  });
}
