/**
 * FieldCard – displays a single extracted field using warm notebook Card & StatusPill, localized.
 */

"use client";

import React from "react";
import type { FieldKey, FieldMeta } from "@/lib/types";
import { formatDisplayDate } from "@/lib/dates";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { Card, StatusPill } from "@/components/ui";

interface FieldCardProps {
  fieldKey: FieldKey;
  value: string | number | boolean | undefined;
  meta: FieldMeta;
  highlighted?: boolean;
}

export function FieldCard({
  fieldKey,
  value,
  meta,
  highlighted = false,
}: FieldCardProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);

  let displayValue = "—";
  if (value !== undefined && value !== null && value !== "") {
    if (fieldKey === "iron_given" && typeof value === "boolean") {
      displayValue = value ? t.values.yes : t.values.no;
    } else if (fieldKey === "weight_kg" && typeof value === "number") {
      displayValue = `${value} kg`;
    } else if (fieldKey === "hemoglobin") {
      displayValue =
        value === "not_recorded" ? t.values.notChecked : `${value} g/dL`;
    } else if (
      (fieldKey === "visit_date" || fieldKey === "next_visit") &&
      typeof value === "string"
    ) {
      displayValue = formatDisplayDate(value);
    } else {
      displayValue = String(value);
    }
  }

  const isMissing = meta.status === "missing";

  return (
    <Card
      className={[
        "space-y-2 transition-colors",
        highlighted
          ? "ring-2 ring-primary bg-primary-tint/30"
          : meta.status === "needs_check"
          ? "border-[var(--red-dk)]/40 bg-[var(--red-soft)]/50"
          : meta.status === "assumed"
          ? "border-[var(--amber-dk)]/40 bg-[var(--amber-soft)]/50"
          : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-bold text-body text-ink leading-tight">
          {t.fields[fieldKey]}
        </p>
        <StatusPill status={meta.status} />
      </div>

      <p
        className={[
          "text-h2 font-semibold break-words",
          isMissing ? "text-ink-faint italic" : "text-ink",
        ].join(" ")}
      >
        {displayValue}
      </p>

      {meta.note && (
        <p className="text-caption text-[var(--amber-dk)] font-semibold">{meta.note}</p>
      )}

      {meta.source_phrase && (
        <p className="text-caption text-ink-soft bg-bg rounded-input px-3 py-1.5 border border-line">
          <span className="font-semibold">{t.registers.heardLabel}</span>{" "}
          &ldquo;{meta.source_phrase}&rdquo;
        </p>
      )}
    </Card>
  );
}
