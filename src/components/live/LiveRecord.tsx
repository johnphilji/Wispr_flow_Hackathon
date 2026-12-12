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
import type { Ambiguity, LiveField, LiveState } from "@/lib/live/types";
import type { FieldKey } from "@/lib/types";
import { formatDisplayDate } from "@/lib/dates";
import { getTranslations, useAppLang, type Translations } from "@/lib/i18n";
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
}> = [
  { field: "woman_name" },
  { field: "pregnancy_month" },
  { field: "weight_kg" },
  { field: "iron_given" },
  { field: "hemoglobin" },
  { field: "blood_pressure" },
  { field: "last_visit_date" },
  { field: "next_visit" },
  { field: "visit_date" },
];

function formatLiveVal(
  field: LiveField,
  val: string | number | boolean | null,
  t: Translations
): string {
  if (val === null || val === undefined || val === "") return "—";
  if (val === "not_recorded") return t.statuses.not_recorded;
  if (field === "iron_given" && typeof val === "boolean") {
    return val ? t.values.yes : t.values.no;
  }
  if (field === "weight_kg") return `${val} kg`;
  if (field === "hemoglobin") return `${val} g/dL`;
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
      ({ field }) =>
        `${getFieldLabel(field)}: ${formatLiveVal(field, state.fields[field].value, t)}`
    )
    .join(", ");

  const firstAmbiguity = state.ambiguities[0];

  /** Dates and yes/no are worded; plain numbers stay bare ("7 → 8"). */
  function formatCorrection(field: LiveField, value: unknown): string {
    return typeof value === "number"
      ? String(value)
      : formatLiveVal(field, value as string | boolean | null, t);
  }

  /** The engine words its questions in Hinglish; show them in the chosen language instead. */
  function questionText(a: Ambiguity): string {
    if (a.reason === "past_or_future") return t.finale.visit.pastOrFuture;
    if (a.reason === "conflict") {
      return `${getFieldLabel(a.options[0].field)}: ${t.finale.visit.fieldConflict}`;
    }
    if (a.reason === "which_field") {
      return `${String(a.options[0].value)}: ${t.finale.visit.fieldConflict}`;
    }
    return a.question;
  }
  function optionText(a: Ambiguity, i: number): string {
    const o = a.options[i];
    const value = formatLiveVal(o.field, o.value as string | number | boolean | null, t);
    if (a.reason === "past_or_future") {
      return `${i === 0 ? t.finale.visit.pastDay : t.finale.visit.comingDay} (${value})`;
    }
    return a.reason === "which_field" ? `${getFieldLabel(o.field)}: ${value}` : value;
  }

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
            {questionText(firstAmbiguity)}
          </p>
          <div className="flex flex-wrap gap-2">
            {firstAmbiguity.options.map((opt, i) => (
              <Chip
                key={`${opt.field}-${String(opt.value)}`}
                onClick={() => onResolveAmbiguity(opt.field, opt.value)}
              >
                {optionText(firstAmbiguity, i)}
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
              <span>{getFieldLabel(c.field)}:</span>
              <del className="opacity-70">{formatCorrection(c.field, c.from)}</del>
              <span aria-hidden="true">→</span>
              <strong>{formatCorrection(c.field, c.to)}</strong>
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
          {visibleFields.map(({ field }) => {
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
                      {t.finale.visit.setByHand}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <p className="text-h2 font-bold text-ink break-words min-w-0">
                    {formatLiveVal(field, fs.value, t)}
                  </p>

                  {field !== "last_visit_date" && (
                    <button
                      type="button"
                      aria-label={`${t.visitExtra.editFieldLabel}: ${label}`}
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
            onSave={(val, status) => {
              onLockField(
                editingField,
                status === "not_recorded" ? "not_recorded" : val === undefined ? null : val
              );
              setEditingField(null);
            }}
            onCancel={() => setEditingField(null)}
          />
        )}
      </BottomSheet>
    </div>
  );
}

