/**
 * FieldEditors – field-specific inline editors for ConfirmScreen.
 * Supports number inputs, yes/no/not-recorded buttons, date picker, and text input.
 */

"use client";

import React, { useState } from "react";
import type { FieldKey, FieldMeta, Status } from "@/lib/types";

interface FieldEditorProps {
  fieldKey: FieldKey;
  currentValue: string | number | boolean | undefined;
  onSave: (
    newValue: string | number | boolean | undefined,
    newStatus: Status,
    note?: string
  ) => void;
  onCancel: () => void;
}

export function FieldEditor({
  fieldKey,
  currentValue,
  onSave,
  onCancel,
}: FieldEditorProps) {
  const initialStr =
    currentValue === undefined || currentValue === "not_recorded"
      ? ""
      : String(currentValue);
  const [textVal, setTextVal] = useState(initialStr);

  function handleSaveNumber(minOk: number, maxOk: number, typoLabel: string) {
    const parsed = parseFloat(textVal);
    if (Number.isNaN(parsed)) return;
    const isTypo = parsed < minOk || parsed > maxOk;
    onSave(
      parsed,
      isTypo ? "needs_check" : "confirmed",
      isTypo ? typoLabel : undefined
    );
  }

  function handleSaveHb() {
    const parsed = parseFloat(textVal);
    if (Number.isNaN(parsed) || parsed <= 0) return;
    onSave(parsed, "confirmed");
  }

  return (
    <div className="mt-3 pt-3 border-t border-brand-border space-y-3">
      {fieldKey === "woman_name" && (
        <div className="space-y-2">
          <input
            type="text"
            value={textVal}
            onChange={(e) => setTextVal(e.target.value)}
            placeholder="Mahila ka naam likhein"
            aria-label="Edit woman's name"
            className="w-full rounded-xl border border-brand-border bg-white px-4 py-3 min-h-[56px] text-[18px] focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!textVal.trim()}
              onClick={() => onSave(textVal.trim(), "confirmed")}
              className="flex-1 rounded-xl bg-brand-teal text-white font-bold px-4 min-h-[56px] text-[18px] disabled:opacity-40"
            >
              Save
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-gray-300 bg-white px-4 min-h-[56px] text-[16px] font-semibold text-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {(fieldKey === "pregnancy_month" || fieldKey === "weight_kg") && (
        <div className="space-y-2">
          <input
            type="number"
            step={fieldKey === "weight_kg" ? "0.1" : "1"}
            value={textVal}
            onChange={(e) => setTextVal(e.target.value)}
            placeholder={
              fieldKey === "weight_kg" ? "Wajan (kg)" : "Mahina (1-9)"
            }
            aria-label={`Edit ${fieldKey}`}
            className="w-full rounded-xl border border-brand-border bg-white px-4 py-3 min-h-[56px] text-[18px] focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!textVal.trim()}
              onClick={() =>
                fieldKey === "weight_kg"
                  ? handleSaveNumber(25, 150, "Typo check: weight outside 25–150 kg")
                  : handleSaveNumber(1, 9, "Typo check: month outside 1–9")
              }
              className="flex-1 rounded-xl bg-brand-teal text-white font-bold px-4 min-h-[56px] text-[18px] disabled:opacity-40"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => onSave(undefined, "not_recorded")}
              className="rounded-xl border border-gray-300 bg-gray-100 px-4 min-h-[56px] text-[16px] font-semibold text-gray-700"
            >
              Not recorded
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-gray-300 bg-white px-4 min-h-[56px] text-[16px] font-semibold text-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {fieldKey === "iron_given" && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onSave(true, "confirmed")}
            className="flex-1 rounded-xl bg-brand-teal text-white font-bold px-4 min-h-[56px] text-[18px]"
          >
            Haan / Yes
          </button>
          <button
            type="button"
            onClick={() => onSave(false, "confirmed")}
            className="flex-1 rounded-xl bg-amber-100 border border-amber-400 text-amber-900 font-bold px-4 min-h-[56px] text-[18px]"
          >
            Nahi / No
          </button>
          <button
            type="button"
            onClick={() => onSave(undefined, "not_recorded")}
            className="rounded-xl border border-gray-300 bg-gray-100 px-4 min-h-[56px] text-[16px] font-semibold text-gray-700"
          >
            Not recorded
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-gray-300 bg-white px-4 min-h-[56px] text-[16px] font-semibold text-gray-700"
          >
            Cancel
          </button>
        </div>
      )}

      {fieldKey === "hemoglobin" && (
        <div className="space-y-2">
          <input
            type="number"
            step="0.1"
            value={textVal}
            onChange={(e) => setTextVal(e.target.value)}
            placeholder="Hemoglobin (e.g. 10.5)"
            aria-label="Edit hemoglobin"
            className="w-full rounded-xl border border-brand-border bg-white px-4 py-3 min-h-[56px] text-[18px] focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!textVal.trim()}
              onClick={handleSaveHb}
              className="flex-1 rounded-xl bg-brand-teal text-white font-bold px-4 min-h-[56px] text-[18px] disabled:opacity-40"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => onSave("not_recorded", "not_recorded")}
              className="rounded-xl border border-gray-300 bg-gray-100 px-4 min-h-[56px] text-[16px] font-semibold text-gray-700"
            >
              Not recorded
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-gray-300 bg-white px-4 min-h-[56px] text-[16px] font-semibold text-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {(fieldKey === "visit_date" || fieldKey === "next_visit") && (
        <div className="space-y-2">
          <input
            type="date"
            value={textVal}
            onChange={(e) => setTextVal(e.target.value)}
            aria-label={`Edit ${fieldKey}`}
            className="w-full rounded-xl border border-brand-border bg-white px-4 py-3 min-h-[56px] text-[18px] focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!textVal}
              onClick={() => onSave(textVal, "confirmed")}
              className="flex-1 rounded-xl bg-brand-teal text-white font-bold px-4 min-h-[56px] text-[18px] disabled:opacity-40"
            >
              Save
            </button>
            {fieldKey === "next_visit" && (
              <button
                type="button"
                onClick={() => onSave(undefined, "not_recorded")}
                className="rounded-xl border border-gray-300 bg-gray-100 px-4 min-h-[56px] text-[16px] font-semibold text-gray-700"
              >
                Not recorded
              </button>
            )}
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-gray-300 bg-white px-4 min-h-[56px] text-[16px] font-semibold text-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {fieldKey === "blood_pressure" && (
        <div className="space-y-2">
          <input
            type="text"
            value={textVal}
            onChange={(e) => setTextVal(e.target.value)}
            placeholder="e.g. 120/80"
            aria-label="Edit blood pressure"
            className="w-full rounded-xl border border-brand-border bg-white px-4 py-3 min-h-[56px] text-[18px] focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!textVal.trim()}
              onClick={() => onSave(textVal.trim(), "confirmed")}
              className="flex-1 rounded-xl bg-brand-teal text-white font-bold px-4 min-h-[56px] text-[18px] disabled:opacity-40"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => onSave(undefined, "not_recorded")}
              className="rounded-xl border border-gray-300 bg-gray-100 px-4 min-h-[56px] text-[16px] font-semibold text-gray-700"
            >
              Not recorded
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-gray-300 bg-white px-4 min-h-[56px] text-[16px] font-semibold text-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export type FieldEditorMetaUpdate = Pick<FieldMeta, "status" | "note">;

