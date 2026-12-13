/**
 * FieldEditors – field-specific editors for BottomSheet editing.
 * - month & weight: 56px +/- stepper + numeric input + Not recorded
 * - iron: SegmentedControl (Haan / Nahi / Not recorded)
 * - hemoglobin: numeric input + Not recorded toggle
 * - dates: native date input
 */

"use client";

import React, { useState } from "react";
import type { FieldKey, FieldMeta, Status } from "@/lib/types";
import { Button, Icon, SegmentedControl } from "@/components/ui";
import { useAppLang } from "@/lib/i18n";
import { ui } from "@/lib/uiWords";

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
  const [lang] = useAppLang();
  const initialStr =
    currentValue === undefined || currentValue === "not_recorded"
      ? ""
      : String(currentValue);
  const [textVal, setTextVal] = useState(initialStr);

  const [ironChoice, setIronChoice] = useState<"yes" | "no" | "not_recorded">(
    currentValue === true
      ? "yes"
      : currentValue === false
      ? "no"
      : "not_recorded"
  );

  function stepNumber(delta: number, min: number, max: number) {
    const cur = parseFloat(textVal);
    const base = Number.isNaN(cur) ? (fieldKey === "weight_kg" ? 50 : 5) : cur;
    const next = Math.min(max, Math.max(min, Number((base + delta).toFixed(1))));
    setTextVal(String(next));
  }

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

  return (
    <div className="space-y-4">
      {fieldKey === "woman_name" && (
        <div className="space-y-3">
          <input
            type="text"
            value={textVal}
            onChange={(e) => setTextVal(e.target.value)}
            placeholder={ui(lang, "Write the woman's name")}
            aria-label={ui(lang, "Write the woman's name")}
            className="w-full rounded-input border border-line bg-surface-raised px-4 py-3 min-h-[56px] text-body text-ink focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="flex gap-2">
            <Button
              fullWidth
              disabled={!textVal.trim()}
              onClick={() => onSave(textVal.trim(), "confirmed")}
            >
              Save
            </Button>
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {(fieldKey === "pregnancy_month" || fieldKey === "weight_kg") && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={ui(lang, "Less")}
              onClick={() =>
                fieldKey === "weight_kg"
                  ? stepNumber(-1, 1, 250)
                  : stepNumber(-1, 1, 12)
              }
              className="rounded-input bg-bg-deep border border-line min-w-[56px] min-h-[56px] flex items-center justify-center text-ink press-feedback"
            >
              <Icon name="minus" size={22} />
            </button>

            <input
              type="number"
              step={fieldKey === "weight_kg" ? "0.5" : "1"}
              value={textVal}
              onChange={(e) => setTextVal(e.target.value)}
              placeholder={
                fieldKey === "weight_kg" ? "Wajan (kg)" : "Mahina (1-9)"
              }
              aria-label={`Edit ${fieldKey}`}
              className="flex-1 min-w-0 text-center rounded-input border border-line bg-surface-raised px-3 py-3 min-h-[56px] text-h2 font-bold text-ink focus:outline-none focus:ring-2 focus:ring-primary"
            />

            <button
              type="button"
              aria-label={ui(lang, "More")}
              onClick={() =>
                fieldKey === "weight_kg"
                  ? stepNumber(1, 1, 250)
                  : stepNumber(1, 1, 12)
              }
              className="rounded-input bg-bg-deep border border-line min-w-[56px] min-h-[56px] flex items-center justify-center text-ink press-feedback"
            >
              <Icon name="plus" size={22} />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              className="flex-1"
              disabled={!textVal.trim()}
              onClick={() =>
                fieldKey === "weight_kg"
                  ? handleSaveNumber(
                      25,
                      150,
                      "Typo check: weight outside 25–150 kg"
                    )
                  : handleSaveNumber(1, 9, "Typo check: month outside 1–9")
              }
            >
              Save
            </Button>
            <Button
              variant="secondary"
              onClick={() => onSave(undefined, "not_recorded")}
            >
              {ui(lang, "Not recorded")}
            </Button>
          </div>
        </div>
      )}

      {fieldKey === "iron_given" && (
        <div className="space-y-4">
          <SegmentedControl
            ariaLabel="Iron tablets given"
            value={ironChoice}
            onChange={setIronChoice}
            options={[
              { value: "yes", label: "Haan" },
              { value: "no", label: "Nahi" },
              { value: "not_recorded", label: "Not recorded" },
            ]}
          />
          <div className="flex gap-2">
            <Button
              fullWidth
              onClick={() => {
                if (ironChoice === "yes") onSave(true, "confirmed");
                else if (ironChoice === "no") onSave(false, "confirmed");
                else onSave(undefined, "not_recorded");
              }}
            >
              Save
            </Button>
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {fieldKey === "hemoglobin" && (
        <div className="space-y-3">
          <input
            type="number"
            step="0.1"
            value={textVal}
            onChange={(e) => setTextVal(e.target.value)}
            placeholder={`${ui(lang, "Haemoglobin")} (10.5)`}
            aria-label={ui(lang, "Haemoglobin")}
            className="w-full rounded-input border border-line bg-surface-raised px-4 py-3 min-h-[56px] text-body text-ink focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              className="flex-1"
              disabled={!textVal.trim()}
              onClick={() => {
                const parsed = parseFloat(textVal);
                if (!Number.isNaN(parsed) && parsed > 0) {
                  onSave(parsed, "confirmed");
                }
              }}
            >
              Save
            </Button>
            <Button
              variant="secondary"
              onClick={() => onSave("not_recorded", "not_recorded")}
            >
              {ui(lang, "Not recorded")}
            </Button>
          </div>
        </div>
      )}

      {(fieldKey === "visit_date" || fieldKey === "next_visit") && (
        <div className="space-y-3">
          <input
            type="date"
            value={textVal}
            onChange={(e) => setTextVal(e.target.value)}
            aria-label={`Edit ${fieldKey}`}
            className="w-full rounded-input border border-line bg-surface-raised px-4 py-3 min-h-[56px] text-body text-ink focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              className="flex-1"
              disabled={!textVal}
              onClick={() => onSave(textVal, "confirmed")}
            >
              Save
            </Button>
            {fieldKey === "next_visit" && (
              <Button
                variant="secondary"
                onClick={() => onSave(undefined, "not_recorded")}
              >
                {ui(lang, "Not recorded")}
              </Button>
            )}
          </div>
        </div>
      )}

      {fieldKey === "blood_pressure" && (
        <div className="space-y-3">
          <input
            type="text"
            value={textVal}
            onChange={(e) => setTextVal(e.target.value)}
            placeholder="120/80"
            aria-label={ui(lang, "Blood pressure")}
            className="w-full rounded-input border border-line bg-surface-raised px-4 py-3 min-h-[56px] text-body text-ink focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              className="flex-1"
              disabled={!textVal.trim()}
              onClick={() => onSave(textVal.trim(), "confirmed")}
            >
              Save
            </Button>
            <Button
              variant="secondary"
              onClick={() => onSave(undefined, "not_recorded")}
            >
              {ui(lang, "Not recorded")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export type FieldEditorMetaUpdate = Pick<FieldMeta, "status" | "note">;
