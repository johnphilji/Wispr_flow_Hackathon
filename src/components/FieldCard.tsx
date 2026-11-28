/**
 * FieldCard – displays a single extracted field with:
 * - Hindi (Roman) label in bold + smaller English subtitle
 * - Formatted value (or "—" when missing)
 * - Status chip (extracted, assumed, needs_check, missing, confirmed, not_recorded)
 * - Exact source phrase from the transcript when available
 */

"use client";

import React from "react";
import type { FieldKey, FieldMeta, Status } from "@/lib/types";
import { formatDisplayDate } from "@/lib/dates";

interface FieldCardProps {
  fieldKey: FieldKey;
  value: string | number | boolean | undefined;
  meta: FieldMeta;
}

const FIELD_LABELS: Record<FieldKey, { hindi: string; english: string }> = {
  woman_name: { hindi: "Mahila ka Naam", english: "Woman's Name" },
  pregnancy_month: { hindi: "Garbh ka Mahina", english: "Pregnancy Month" },
  weight_kg: { hindi: "Wajan", english: "Weight (kg)" },
  iron_given: { hindi: "Iron ki Goli", english: "Iron Tablets Given" },
  hemoglobin: { hindi: "Hemoglobin (Hb)", english: "Hemoglobin" },
  next_visit: { hindi: "Agali Mulaakat", english: "Next Visit" },
  blood_pressure: { hindi: "Blood Pressure", english: "Blood Pressure (optional)" },
  visit_date: { hindi: "Mulaakat ki Taareekh", english: "Visit Date" },
};

const STATUS_BADGES: Record<Status, { label: string; className: string }> = {
  extracted: {
    label: "extracted",
    className: "bg-teal-50 text-teal-800 border-teal-300",
  },
  assumed: {
    label: "assumed",
    className: "bg-amber-50 text-amber-800 border-amber-300",
  },
  needs_check: {
    label: "typo check",
    className: "bg-red-50 text-brand-error border-red-300",
  },
  missing: {
    label: "missing",
    className: "bg-gray-100 text-gray-600 border-gray-300",
  },
  confirmed: {
    label: "confirmed",
    className: "bg-teal-100 text-teal-900 border-teal-400",
  },
  not_recorded: {
    label: "not recorded",
    className: "bg-gray-100 text-gray-700 border-gray-300",
  },
};

function formatFieldValue(
  key: FieldKey,
  value: string | number | boolean | undefined
): string {
  if (value === undefined || value === null || value === "") {
    return "—";
  }
  if (key === "iron_given" && typeof value === "boolean") {
    return value ? "Haan / Yes" : "Nahin / No";
  }
  if (key === "weight_kg" && typeof value === "number") {
    return `${value} kg`;
  }
  if (key === "pregnancy_month" && typeof value === "number") {
    return `${value}`;
  }
  if (key === "hemoglobin") {
    if (value === "not_recorded") return "Jaanch nahi hui / Not checked";
    return `${value} g/dL`;
  }
  if ((key === "visit_date" || key === "next_visit") && typeof value === "string") {
    return formatDisplayDate(value);
  }
  return String(value);
}

export function FieldCard({ fieldKey, value, meta }: FieldCardProps) {
  const labels = FIELD_LABELS[fieldKey];
  const badge = STATUS_BADGES[meta.status];
  const displayValue = formatFieldValue(fieldKey, value);
  const isMissing = meta.status === "missing";

  return (
    <div
      className={[
        "rounded-2xl border bg-white px-4 py-4 space-y-2",
        meta.status === "needs_check" ? "border-red-300" : "border-brand-border",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-bold text-[18px] text-brand-text leading-tight">
            {labels.hindi}
          </p>
          <p className="text-[14px] text-gray-500 leading-tight">
            {labels.english}
          </p>
        </div>

        <span
          className={[
            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[13px] font-semibold shrink-0",
            badge.className,
          ].join(" ")}
        >
          {badge.label}
        </span>
      </div>

      <p
        className={[
          "text-[20px] font-semibold",
          isMissing ? "text-gray-400 italic" : "text-brand-text",
        ].join(" ")}
      >
        {displayValue}
      </p>

      {meta.note && (
        <p className="text-[14px] text-amber-800 font-medium">{meta.note}</p>
      )}

      {meta.source_phrase && (
        <p className="text-[14px] text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
          Source: &ldquo;{meta.source_phrase}&rdquo;
        </p>
      )}
    </div>
  );
}

