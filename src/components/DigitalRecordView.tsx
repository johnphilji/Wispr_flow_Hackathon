/**
 * DigitalRecordView – structured digital record projection, localized.
 */

"use client";

import React, { useState } from "react";
import type { FieldKey, VisitRecord } from "@/lib/types";
import { toDigitalRecord } from "@/lib/record";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { InputModeTag } from "./InputModeTag";
import { Button, Card, Icon, StatusPill, Toast } from "./ui";

interface DigitalRecordViewProps {
  record: VisitRecord;
  onRequestEditField?: (key: FieldKey) => void;
}

export function DigitalRecordView({
  record,
  onRequestEditField,
}: DigitalRecordViewProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const digital = toDigitalRecord(record);
  const [copied, setCopied] = useState(false);

  const jsonText = JSON.stringify(digital.json, null, 2);

  async function handleCopyJson() {
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <section
      aria-label="Structured digital record view"
      className="no-print space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-h2 font-bold text-ink">
            {t.registers.digitalViewTitle}
          </h3>
          <p className="text-caption text-ink-soft">
            {t.registers.digitalCaption}
          </p>
        </div>
        <InputModeTag mode={digital.input_mode} size="sm" />
      </div>

      {/* Grouped field rows */}
      <Card className="p-0 overflow-hidden divide-y divide-line">
        {digital.fields.map((f) => (
          <div key={f.key} className="px-4 py-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <p className="text-body font-bold text-ink leading-tight">
                {t.fields[f.key]}
              </p>
              <StatusPill status={f.status} />
            </div>

            <div className="flex items-center justify-between gap-3">
              <p className="text-h2 font-semibold text-ink break-words min-w-0">
                {f.displayValue}
              </p>

              {onRequestEditField && (
                <button
                  type="button"
                  onClick={() => onRequestEditField(f.key)}
                  aria-label={`Edit ${t.fields[f.key]}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-bg-deep border border-line px-3.5 py-2 min-h-[48px] text-caption font-semibold text-primary-ink hover:border-primary press-feedback shrink-0"
                >
                  <Icon name="edit" size={15} />
                  <span>{t.confirm.editBtn}</span>
                </button>
              )}
            </div>

            {f.source_phrase && (
              <p className="text-caption text-ink-soft bg-bg rounded-input px-3 py-1.5 border border-line">
                <span className="font-semibold">{t.registers.heardLabel}</span>{" "}
                &ldquo;{f.source_phrase}&rdquo;
              </p>
            )}
          </div>
        ))}
      </Card>

      {/* Corrections section */}
      {record.corrections && record.corrections.length > 0 && (
        <Card className="space-y-2">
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

      {/* Collapsible JSON preview + Copy button + Toast */}
      <Card className="space-y-3">
        <details>
          <summary className="cursor-pointer font-bold text-secondary text-ink min-h-[48px] flex items-center justify-between">
            <span>{t.registers.jsonPreview}</span>
          </summary>

          <div className="pt-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button variant="secondary" size="md" onClick={handleCopyJson}>
                <Icon name="copy" size={18} />
                <span>{t.registers.copyJson}</span>
              </Button>
              {copied && <Toast message={t.registers.copiedJson} tone="success" />}
            </div>

            <pre className="p-3 rounded-input bg-bg border border-line text-caption leading-relaxed text-ink overflow-x-auto">
              {jsonText}
            </pre>
          </div>
        </details>
      </Card>
    </section>
  );
}
