/**
 * VisitComparisonCard – Factual comparison between previous confirmed visit and current visit.
 * Never describes changes as medically good or bad; never diagnoses.
 */

"use client";

import React from "react";
import type { FieldKey, VisitDraft, VisitRecord } from "@/lib/types";
import { compareVisits } from "@/lib/compare";
import { formatDisplayDate } from "@/lib/dates";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { Card } from "./ui";

interface VisitComparisonCardProps {
  previousVisit: VisitRecord | null;
  current: VisitDraft | VisitRecord;
}

function formatVal(
  key: FieldKey,
  val: string | number | boolean | undefined,
  yesLabel: string,
  noLabel: string
): string {
  if (val === undefined || val === null || val === "") return "—";
  if (key === "iron_given" && typeof val === "boolean") {
    return val ? yesLabel : noLabel;
  }
  if (key === "weight_kg") return `${val} kg`;
  if (key === "hemoglobin") return `${val} g/dL`;
  if (key === "next_visit" && typeof val === "string") {
    return formatDisplayDate(val);
  }
  return String(val);
}

export function VisitComparisonCard({
  previousVisit,
  current,
}: VisitComparisonCardProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const cmp = compareVisits(previousVisit, current);

  if (!cmp.hasPrevious) {
    return null;
  }

  const visibleItems = cmp.items.filter((i) => i.kind !== "both_missing");
  if (visibleItems.length === 0) return null;

  return (
    <Card className="space-y-3 bg-surface">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-h2 font-bold text-ink">
          {lang === "en"
            ? "Comparison with previous visit"
            : lang === "mr"
            ? "मागील भेटीशी तुलना"
            : "Pichhli visit se tulna"}
        </h3>
        {cmp.previousVisitDate && (
          <span className="text-caption text-ink-soft">
            {formatDisplayDate(cmp.previousVisitDate)}
          </span>
        )}
      </div>

      <div className="divide-y divide-line">
        {visibleItems.map((item) => {
          const prevStr = formatVal(
            item.key,
            item.previousValue,
            t.values.yes,
            t.values.no
          );
          const currStr = formatVal(
            item.key,
            item.currentValue,
            t.values.yes,
            t.values.no
          );

          const badgeText =
            item.kind === "changed"
              ? lang === "en"
                ? "Changed"
                : lang === "mr"
                ? "बदलले"
                : "Badla"
              : item.kind === "newly_recorded"
              ? lang === "en"
                ? "New"
                : lang === "mr"
                ? "नवीन"
                : "Naya"
              : item.kind === "unchanged"
              ? lang === "en"
                ? "Unchanged"
                : lang === "mr"
                ? "तेच आहे"
                : "Same"
              : lang === "en"
              ? "Not recorded now"
              : lang === "mr"
              ? "आता नोंद नाही"
              : "Abhi darj nahi";

          const badgeClass =
            item.kind === "changed"
              ? "bg-[var(--amber-soft)] text-[var(--amber-dk)]"
              : item.kind === "newly_recorded"
              ? "bg-[var(--green-soft)] text-[var(--green-dk)]"
              : "bg-bg-deep text-ink-soft";

          return (
            <div
              key={item.key}
              className="py-2.5 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-secondary font-bold text-ink">
                  {t.fields[item.key]}
                </p>
                <p className="text-caption text-ink-soft">
                  {item.kind === "changed" ? (
                    <>
                      {prevStr} → <span className="font-semibold text-ink">{currStr}</span>
                      {item.numericDelta !== undefined && (
                        <span>
                          {" "}
                          ({item.numericDelta > 0 ? `+${item.numericDelta}` : item.numericDelta})
                        </span>
                      )}
                    </>
                  ) : item.kind === "newly_recorded" ? (
                    <span className="font-semibold text-ink">{currStr}</span>
                  ) : (
                    prevStr
                  )}
                </p>
              </div>

              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-caption font-semibold ${badgeClass}`}
              >
                {badgeText}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

