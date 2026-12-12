/**
 * plausible.ts – Catches slips of the tongue or of the recogniser. It says "please check", never
 * anything about health, and a value that fails it is never compared with a referral rule.
 */

import type { FieldKey } from "./types";

export function implausible(field: FieldKey | "last_visit_date", value: unknown): boolean {
  if (field === "blood_pressure" && typeof value === "string") {
    const bp = parseBp(value);
    return !bp || bp.upper < 60 || bp.upper > 260 || bp.lower < 30 || bp.lower > 160 || bp.upper <= bp.lower;
  }
  if (typeof value !== "number") return false;
  if (field === "weight_kg") return value < 25 || value > 150;
  if (field === "pregnancy_month") return value < 1 || value > 9;
  if (field === "hemoglobin") return value < 2 || value > 20;
  return false;
}

export function parseBp(value: unknown): { upper: number; lower: number } | null {
  const m = typeof value === "string" ? /^(\d{2,3})\/(\d{2,3})$/.exec(value) : null;
  return m ? { upper: Number(m[1]), lower: Number(m[2]) } : null;
}

/** "Hemoglobin 45" is nearly always a lost decimal point. Offered as a question, never applied. */
export function slipSuggestion(field: FieldKey, value: unknown): number | null {
  return field === "hemoglobin" && typeof value === "number" && Number.isInteger(value) && value >= 30 && value <= 189
    ? value / 10
    : null;
}
