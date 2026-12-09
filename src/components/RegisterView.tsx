/**
 * RegisterView – warm paper-style Card on phones (< 768px),
 * full traditional register table at 768px+ and in print, localized.
 */

"use client";

import React from "react";
import type { VisitRecord } from "@/lib/types";
import { toRegisterRow } from "@/lib/record";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { InputModeTag } from "./InputModeTag";
import { Card } from "./ui";

interface RegisterViewProps {
  record: VisitRecord;
}

export function RegisterView({ record }: RegisterViewProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const row = toRegisterRow(record);

  const mobileRows: Array<{ label: string; value: string }> = [
    { label: t.fields.visit_date, value: row.date },
    { label: t.fields.woman_name, value: row.beneficiary },
    { label: t.fields.pregnancy_month, value: row.pregnancyMonth },
    { label: t.fields.weight_kg, value: row.weightKg },
    { label: t.fields.iron_given, value: row.ironTablets },
    { label: t.fields.hemoglobin, value: row.hemoglobin },
    { label: t.fields.blood_pressure, value: row.bp },
    { label: t.fields.next_visit, value: row.nextVisit },
  ];

  return (
    <section
      aria-label="Register-style view"
      className="register-print-area space-y-3"
    >
      <div className="print:hidden flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-h2 font-bold text-ink">
            {t.registers.registerViewTitle}
          </h3>
          <p className="text-caption text-ink-soft">
            {t.registers.registerCaption}
          </p>
        </div>
        {row.isSimulated && <InputModeTag mode="simulated" size="sm" />}
      </div>

      {/* Mobile (<768px): Paper-style ruled Card */}
      <Card className="md:hidden print:hidden p-0 overflow-hidden bg-surface">
        <div className="divide-y divide-line">
          {mobileRows.map((item) => (
            <div
              key={item.label}
              className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3"
            >
              <span className="text-secondary font-semibold text-ink-soft">
                {item.label}
              </span>
              <span className="text-body font-semibold text-ink text-right break-words min-w-0">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Desktop (768px+) & Print: Full register table */}
      <div className="hidden md:block print:block overflow-x-auto rounded-card border border-line bg-surface shadow-soft">
        <table className="w-full text-left border-collapse text-caption">
          <caption className="sr-only">{t.registers.registerCaption}</caption>
          <thead>
            <tr className="bg-primary text-[var(--brand-text)]">
              <th className="px-3 py-3 font-bold border-b border-primary-press whitespace-nowrap">
                {t.fields.visit_date}
              </th>
              <th className="px-3 py-3 font-bold border-b border-primary-press">
                {t.fields.woman_name}
              </th>
              <th className="px-3 py-3 font-bold border-b border-primary-press whitespace-nowrap">
                {t.fields.pregnancy_month}
              </th>
              <th className="px-3 py-3 font-bold border-b border-primary-press whitespace-nowrap">
                {t.fields.weight_kg}
              </th>
              <th className="px-3 py-3 font-bold border-b border-primary-press whitespace-nowrap">
                {t.fields.iron_given}
              </th>
              <th className="px-3 py-3 font-bold border-b border-primary-press whitespace-nowrap">
                {t.fields.hemoglobin}
              </th>
              <th className="px-3 py-3 font-bold border-b border-primary-press whitespace-nowrap">
                {t.fields.blood_pressure}
              </th>
              <th className="px-3 py-3 font-bold border-b border-primary-press whitespace-nowrap">
                {t.fields.next_visit}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="text-ink">
              <td className="px-3 py-3 border-r border-line whitespace-nowrap">
                {row.date}
              </td>
              <td className="px-3 py-3 border-r border-line font-semibold break-words max-w-[180px]">
                {row.beneficiary}
              </td>
              <td className="px-3 py-3 border-r border-line">
                {row.pregnancyMonth}
              </td>
              <td className="px-3 py-3 border-r border-line whitespace-nowrap">
                {row.weightKg}
              </td>
              <td className="px-3 py-3 border-r border-line">
                {row.ironTablets}
              </td>
              <td className="px-3 py-3 border-r border-line">
                {row.hemoglobin}
              </td>
              <td className="px-3 py-3 border-r border-line whitespace-nowrap">
                {row.bp}
              </td>
              <td className="px-3 py-3 whitespace-nowrap">{row.nextVisit}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {record.corrections && record.corrections.length > 0 && (
        <Card className="print:hidden space-y-2">
          <h4 className="text-secondary font-bold text-ink">Corrections</h4>
          <ul className="space-y-1 text-caption text-ink-soft">
            {record.corrections.map((c, idx) => (
              <li key={`${c.field}-${idx}`}>
                <span className="font-semibold text-ink">{c.field}:</span>{" "}
                <del>{String(c.from)}</del> →{" "}
                <strong className="text-ink">{String(c.to)}</strong>{" "}
                <span className="opacity-80">(&ldquo;{c.cue}&rdquo;)</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}
