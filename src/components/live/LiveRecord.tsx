/**
 * LiveRecord – Displays live extracted field cards as the worker speaks.
 * - Tentative cards: dashed border + "sun raha hoon"
 * - Settled / Corrected / Derived cards: solid border
 * - Correction chips: old value struck through -> new value ("7 → 8")
 * - Ambiguities: ONE inline question at a time with tappable chips
 * - aria-live="polite" announces ONLY settled changes
 */

"use client";

import React, { useState } from "react";
import type { LiveField, LiveState } from "@/lib/live/types";
import type { FieldKey } from "@/lib/types";
import { formatDisplayDate } from "@/lib/dates";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { BottomSheet, Card, Chip, Icon } from "@/components/ui";
import { FieldEditor } from "@/components/FieldEditors";

interface LiveRecordProps {
  state: LiveState;
  onLockField: (
    field: LiveField,
    value: string | number | boolean | null
  ) => void;
  onResolveAmbiguity: (field: LiveField, value: unknown) => void;
}

const DISPLAY_FIELDS: Array<{
  field: LiveField;
  hindi: string;
  english: string;
}> = [
  { field: "woman_name", hindi: "Mahila ka Naam", english: "Woman's Name" },
  { field: "pregnancy_month", hindi: "Garbh ka Mahina", english: "Pregnancy Month" },
  { field: "weight_kg", hindi: "Wajan", english: "Weight (kg)" },
  { field: "iron_given", hindi: "Iron ki Goli", english: "Iron Tablets" },
  { field: "hemoglobin", hindi: "Hemoglobin (Hb)", english: "Hemoglobin" },
  { field: "blood_pressure", hindi: "Blood Pressure", english: "BP" },
  { field: "last_visit_date", hindi: "Pichhli Visit", english: "Last Visit" },
  { field: "next_visit", hindi: "Agli Visit", english: "Next Visit" },
  { field: "visit_date", hindi: "Aaj ki Taareekh", english: "Visit Date" },
];

function formatLiveVal(
  field: LiveField,
  val: string | number | boolean | null
): string {
  if (val === null || val === undefined || val === "") return "—";
  if (field === "iron_given" && typeof val === "boolean") {
    return val ? "Haan" : "Nahi";
  }
  if (field === "weight_kg") return `${val} kg`;
  if (field === "hemoglobin") {
    return val === "not_recorded" ? "Not recorded" : `${val} g/dL`;
  }
  if (
    (field === "visit_date" ||
      field === "next_visit" ||
      field === "last_visit_date") &&
    typeof val === "string"
  ) {
    return formatDisplayDate(val);
  }
  return String(val);
}

export function LiveRecord({
  state,
  onLockField,
  onResolveAmbiguity,
}: LiveRecordProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [editingField, setEditingField] = useState<LiveField | null>(null);

  function getFieldLabel(field: LiveField): string {
    if (field === "last_visit_date") {
      return lang === "en" ? "Last Visit" : lang === "mr" ? "मागील भेट" : "Pichhli Visit";
    }
    return t.fields[field as FieldKey];
  }

  const visibleFields = DISPLAY_FIELDS.filter(({ field }) => {
    const fs = state.fields[field];
    return fs.value !== null && fs.status !== "missing";
  });

  // Settled announcement text (excludes tentative flicker)
  const settledSummary = visibleFields
    .filter(({ field }) => {
      const st = state.fields[field].status;
      return st === "settled" || st === "corrected";
    })
    .map(
      ({ field, hindi }) =>
        `${hindi}: ${formatLiveVal(field, state.fields[field].value)}`
    )
    .join(", ");

  const firstAmbiguity = state.ambiguities[0];

  return (
    <div className="space-y-4">
      {/* Screen-reader live region for settled changes only */}
      <div className="sr-only" aria-live="polite">
        {settledSummary}
      </div>

      {/* One inline Ambiguity question at a time */}
      {firstAmbiguity && (
        <Card className="bg-[var(--amber-soft)] border-[var(--amber-dk)]/40 space-y-3">
          <p className="text-body font-bold text-[var(--amber-dk)]">
            {firstAmbiguity.question}
          </p>
          <div className="flex flex-wrap gap-2">
            {firstAmbiguity.options.map((opt) => (
              <Chip
                key={`${opt.field}-${String(opt.value)}`}
                onClick={() => onResolveAmbiguity(opt.field, opt.value)}
              >
                {opt.label}
              </Chip>
            ))}
          </div>
        </Card>
      )}

      {/* Correction chips */}
      {state.corrections.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="Detected corrections">
          {state.corrections.map((c, idx) => (
            <span
              key={`${c.field}-${c.cueSpan[0]}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary-tint text-primary-ink px-3 py-1.5 text-caption font-semibold border border-primary/25"
            >
              <span>{c.field}:</span>
              <del className="opacity-70">{String(c.from)}</del>
              <span aria-hidden="true">→</span>
              <strong>{String(c.to)}</strong>
            </span>
          ))}
        </div>
      )}

      {/* Live extracted field cards */}
      {visibleFields.length === 0 ? (
        <Card className="text-center py-6 text-secondary text-ink-soft">
          {t.visitExtra.noFieldsYet}
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visibleFields.map(({ field, english }) => {
            const fs = state.fields[field];
            const isTentative = fs.status === "tentative";
            const isNeedsCheck = fs.status === "needs_check";
            const isCorrected = fs.status === "corrected";
            const label = getFieldLabel(field);

            return (
              <div
                key={field}
                data-field={field}
                data-status={fs.status}
                className={[
                  "rounded-card p-4 space-y-2 bg-surface min-w-0",
                  isTentative
                    ? "border-2 border-dashed border-ink-faint"
                    : isNeedsCheck
                    ? "border-2 border-solid border-[var(--red-dk)]"
                    : isCorrected
                    ? "border-2 border-solid border-primary"
                    : "border border-solid border-line shadow-soft",
                ].join(" ")}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-body font-bold text-ink leading-tight break-words">
                      {label}
                    </p>
                  </div>

                  {isTentative ? (
                    <span className="rounded-full bg-bg-deep text-ink-soft px-2.5 py-0.5 text-caption font-semibold shrink-0">
                      {t.visitExtra.tentativeLabel}
                    </span>
                  ) : isCorrected ? (
                    <span className="rounded-full bg-primary-tint text-primary-ink px-2.5 py-0.5 text-caption font-semibold shrink-0">
                      {lang === "en" ? "Corrected" : lang === "mr" ? "दुरुस्त" : "Corrected"}
                    </span>
                  ) : isNeedsCheck ? (
                    <span className="rounded-full bg-[var(--red-soft)] text-[var(--red-dk)] px-2.5 py-0.5 text-caption font-semibold shrink-0">
                      {t.statuses.needs_check}
                    </span>
                  ) : fs.locked ? (
                    <span className="rounded-full bg-primary-tint text-primary-ink px-2.5 py-0.5 text-caption font-semibold shrink-0">
                      {lang === "en" ? "Locked" : lang === "mr" ? "लॉक" : "Locked"}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <p className="text-h2 font-bold text-ink break-words min-w-0">
                    {formatLiveVal(field, fs.value)}
                  </p>

                  {field !== "last_visit_date" && (
                    <button
                      type="button"
                      aria-label={`Edit ${english}`}
                      onClick={() => setEditingField(field)}
                      className="inline-flex items-center gap-1 rounded-full bg-bg-deep border border-line px-3 py-1.5 min-h-[44px] text-caption font-semibold text-primary-ink hover:border-primary shrink-0"
                    >
                      <Icon name="edit" size={14} />
                      <span>{t.visitExtra.editFieldLabel}</span>
                    </button>
                  )}
                </div>

                {fs.phrase && (
                  <p className="text-caption text-ink-soft bg-bg rounded-input px-2.5 py-1 border border-line break-words">
                    {t.registers.heardLabel} &ldquo;{fs.phrase}&rdquo;
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Manual edit BottomSheet (locks the field) */}
      <BottomSheet
        open={editingField !== null}
        onClose={() => setEditingField(null)}
        title={editingField ? getFieldLabel(editingField) : t.visitExtra.editFieldLabel}
      >
        {editingField && editingField !== "last_visit_date" && (
          <FieldEditor
            fieldKey={editingField as FieldKey}
            currentValue={
              state.fields[editingField].value === null
                ? undefined
                : state.fields[editingField].value
            }
            onSave={(val) => {
              onLockField(editingField, val === undefined ? null : val);
              setEditingField(null);
            }}
            onCancel={() => setEditingField(null)}
          />
        )}
      </BottomSheet>
    </div>
  );
}

