/**
 * FieldRow – a single labelled field in the register view or digital record.
 * Hindi (Roman) label bold; English subtitle smaller.
 * Renders "—" for missing values (never invents values).
 */

"use client";

import React from "react";

interface FieldRowProps {
  hindiLabel: string;
  englishLabel: string;
  value: string | number | boolean | undefined | null;
  assumed?: boolean;
  missing?: boolean;
  className?: string;
}

export function FieldRow({
  hindiLabel,
  englishLabel,
  value,
  assumed,
  missing,
  className = "",
}: FieldRowProps) {
  const isEmpty = value === undefined || value === null || value === "";
  const display =
    isEmpty ? "—" : typeof value === "boolean" ? (value ? "Haan (Yes)" : "Nahin (No)") : String(value);

  return (
    <div
      className={[
        "flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-3 py-3 border-b border-brand-border last:border-0",
        className,
      ].join(" ")}
    >
      <div className="sm:w-48 shrink-0">
        <p className="font-bold text-[18px] text-ink leading-tight">{hindiLabel}</p>
        <p className="text-xs text-ink-soft leading-tight">{englishLabel}</p>
      </div>
      <div className="flex items-center gap-2 flex-1">
        <p
          className={[
            "text-[18px]",
            isEmpty || missing ? "text-ink-faint italic" : "text-ink",
          ].join(" ")}
        >
          {display}
        </p>
        {assumed && !isEmpty && (
          <span className="text-xs bg-[var(--amber-soft)] text-[var(--amber-dk)] border border-[var(--amber-dk)]/30 rounded px-1.5 py-0.5 font-medium">
            assumed
          </span>
        )}
      </div>
    </div>
  );
}

