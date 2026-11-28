/**
 * record.ts – Pure projections of a single VisitRecord into:
 * 1. toRegisterRow(record) – traditional register table row
 * 2. toDigitalRecord(record) – structured digital record + JSON preview
 *
 * Neither function stores derived state; both read directly from the same VisitRecord.
 */

import type { FieldKey, FieldMeta, Status, VisitRecord } from "./types";
import { FIELD_ORDER } from "./extract";
import { formatDisplayDate } from "./dates";

export interface RegisterRow {
  shortId: string;
  date: string;
  beneficiary: string;
  pregnancyMonth: string;
  weightKg: string;
  ironTablets: string;
  hemoglobin: string;
  bp: string;
  nextVisit: string;
  isSimulated: boolean;
}

export interface DigitalFieldEntry {
  key: FieldKey;
  hindiLabel: string;
  englishLabel: string;
  value: string | number | boolean | undefined;
  displayValue: string;
  status: Status;
  source_phrase?: string;
}

export interface DigitalRecordProjection {
  id: string;
  shortId: string;
  input_mode: VisitRecord["input_mode"];
  created_at: string;
  updated_at: string;
  fields: DigitalFieldEntry[];
  json: Record<string, unknown>;
}

const LABELS: Record<FieldKey, { hindi: string; english: string }> = {
  woman_name: { hindi: "Mahila ka Naam", english: "Beneficiary" },
  pregnancy_month: { hindi: "Garbh ka Mahina", english: "Month of pregnancy" },
  weight_kg: { hindi: "Wajan (kg)", english: "Weight (kg)" },
  iron_given: { hindi: "Iron ki Goli", english: "Iron tablets" },
  hemoglobin: { hindi: "Hemoglobin", english: "Hemoglobin" },
  next_visit: { hindi: "Agali Mulaakat", english: "Next visit" },
  blood_pressure: { hindi: "Blood Pressure", english: "BP" },
  visit_date: { hindi: "Mulaakat ki Taareekh", english: "Date" },
};

function getMeta(record: VisitRecord, key: FieldKey): FieldMeta {
  return record.meta?.[key] ?? { status: "missing" };
}

function formatRegisterCell(
  key: FieldKey,
  record: VisitRecord
): string {
  const m = getMeta(record, key);
  const v = record.values?.[key];

  if (m.status === "not_recorded" || v === "not_recorded") {
    return "Not recorded";
  }
  if (v === undefined || v === null || v === "") {
    return "—";
  }

  switch (key) {
    case "visit_date":
    case "next_visit":
      return formatDisplayDate(String(v));
    case "iron_given":
      return v === true ? "Yes" : "No";
    case "weight_kg":
      return `${v} kg`;
    case "pregnancy_month":
      return String(v);
    case "hemoglobin":
      return `${v} g/dL`;
    default:
      return String(v);
  }
}

/** Pure projection: VisitRecord -> traditional register row. */
export function toRegisterRow(record: VisitRecord): RegisterRow {
  const fallbackDate = record.values?.visit_date ?? record.visit_date;
  const fallbackName = record.values?.woman_name ?? record.beneficiary_name;

  return {
    shortId: record.id.slice(0, 8),
    date: fallbackDate ? formatDisplayDate(fallbackDate) : "—",
    beneficiary: fallbackName ? String(fallbackName) : "—",
    pregnancyMonth: formatRegisterCell("pregnancy_month", record),
    weightKg: formatRegisterCell("weight_kg", record),
    ironTablets: formatRegisterCell("iron_given", record),
    hemoglobin: formatRegisterCell("hemoglobin", record),
    bp: formatRegisterCell("blood_pressure", record),
    nextVisit: formatRegisterCell("next_visit", record),
    isSimulated: record.input_mode === "simulated",
  };
}

/** Pure projection: VisitRecord -> structured digital record + JSON object. */
export function toDigitalRecord(record: VisitRecord): DigitalRecordProjection {
  const fields: DigitalFieldEntry[] = FIELD_ORDER.map((key) => {
    const meta = getMeta(record, key);
    const val = record.values?.[key];
    return {
      key,
      hindiLabel: LABELS[key].hindi,
      englishLabel: LABELS[key].english,
      value: val,
      displayValue: formatRegisterCell(key, record),
      status: meta.status,
      source_phrase: meta.source_phrase,
    };
  });

  const jsonFields: Record<string, unknown> = {};
  for (const f of fields) {
    jsonFields[f.key] = {
      value: f.status === "not_recorded" ? "not_recorded" : f.value ?? null,
      status: f.status,
      ...(f.source_phrase ? { source_phrase: f.source_phrase } : {}),
    };
  }

  return {
    id: record.id,
    shortId: record.id.slice(0, 8),
    input_mode: record.input_mode,
    created_at: record.created_at,
    updated_at: record.updated_at,
    fields,
    json: {
      id: record.id,
      input_mode: record.input_mode,
      created_at: record.created_at,
      updated_at: record.updated_at,
      fields: jsonFields,
    },
  };
}

