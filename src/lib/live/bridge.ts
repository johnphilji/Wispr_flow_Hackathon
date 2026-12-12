/**
 * bridge.ts – Converts LiveState -> VisitDraft for the existing Step 2/3 flows.
 */

import type { AppLang } from "../lang";
import type {
  FieldKey,
  FieldMeta,
  InputMode,
  Status,
  VisitDraft,
  VisitValues,
} from "../types";
import type { LiveField, LiveState } from "./types";

const DRAFT_KEYS: FieldKey[] = [
  "woman_name",
  "pregnancy_month",
  "weight_kg",
  "iron_given",
  "hemoglobin",
  "next_visit",
  "blood_pressure",
  "visit_date",
];

function mapStatus(liveStatus: LiveState["fields"][LiveField]["status"], locked: boolean): Status {
  if (locked) return "confirmed";
  switch (liveStatus) {
    case "settled":
    case "corrected":
      return "extracted";
    case "derived":
      return "assumed";
    case "needs_check":
      return "needs_check";
    case "tentative":
      return "extracted";
    default:
      return "missing";
  }
}

/** Same limits as the typo check in Step 2, so a hand-entered 540 kg is questioned too. */
function outsideTypoRange(key: FieldKey, value: unknown): boolean {
  if (typeof value !== "number") return false;
  if (key === "weight_kg") return value < 25 || value > 150;
  if (key === "pregnancy_month") return value < 1 || value > 9;
  return false;
}

export function liveStateToVisitDraft(
  state: LiveState,
  inputMode: InputMode,
  lang: AppLang,
  householdId?: string
): VisitDraft {
  const values: VisitValues = {};
  const meta = {} as Record<FieldKey, FieldMeta>;

  for (const key of DRAFT_KEYS) {
    const fs = state.fields[key as LiveField];
    if (!fs || fs.value === null || fs.status === "missing") {
      meta[key] = { status: "missing" };
      continue;
    }

    if (fs.value === "not_recorded") {
      if (key === "hemoglobin") values.hemoglobin = "not_recorded";
      meta[key] = { status: "not_recorded", source_phrase: fs.phrase ?? undefined };
      continue;
    }

    (values as Record<string, unknown>)[key] = fs.value;
    meta[key] = {
      status: outsideTypoRange(key, fs.value) ? "needs_check" : mapStatus(fs.status, fs.locked),
      source_phrase: fs.phrase ?? undefined,
    };
  }

  // Carry optional last_visit_date if captured
  const lastVisit = state.fields.last_visit_date;
  if (lastVisit && lastVisit.value !== null && typeof lastVisit.value === "string") {
    values.last_visit_date = lastVisit.value;
  }

  return {
    transcript: [state.finalText, state.interimText].filter(Boolean).join(" ").trim(),
    input_mode: inputMode,
    lang,
    values,
    meta,
    household_id: householdId,
    history: state.history,
    corrections: state.corrections,
  };
}


/**
 * When the worker goes back from the questions to edit the narration and continues again,
 * keep the answers they already gave. A field follows the narration only if the narration
 * itself changed for that field since `baseline` (the draft built last time).
 */
export function mergeAnsweredFields(
  rebuilt: VisitDraft,
  baseline: VisitDraft,
  answered: VisitDraft
): VisitDraft {
  const values: VisitValues = { ...rebuilt.values };
  const meta = { ...rebuilt.meta };
  for (const key of DRAFT_KEYS) {
    const narrationChanged =
      rebuilt.values[key] !== baseline.values[key] ||
      (rebuilt.meta[key].status === "missing") !== (baseline.meta[key].status === "missing");
    if (narrationChanged) continue;
    meta[key] = answered.meta[key];
    if (answered.values[key] === undefined) delete values[key];
    else (values as Record<string, unknown>)[key] = answered.values[key];
  }
  return { ...rebuilt, values, meta, correction_history: answered.correction_history };
}
