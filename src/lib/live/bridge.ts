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

    (values as Record<string, unknown>)[key] = fs.value;
    meta[key] = {
      status: mapStatus(fs.status, fs.locked),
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

