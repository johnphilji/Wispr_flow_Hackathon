/**
 * DigitalRecordView – structured digital record projection of a VisitRecord.
 * Shows labelled field cards with status, inline "Edit field" action,
 * and a read-only JSON preview with Copy button.
 */

"use client";

import React, { useState } from "react";
import type { FieldKey, Status, VisitRecord } from "@/lib/types";
import { toDigitalRecord } from "@/lib/record";
import { FieldCard } from "./FieldCard";
import { FieldEditor } from "./FieldEditors";
import { InputModeTag } from "./InputModeTag";

interface DigitalRecordViewProps {
  record: VisitRecord;
  onEditField?: (
    key: FieldKey,
    newValue: string | number | boolean | undefined,
    newStatus: Status,
    note?: string
  ) => void;
}

export function DigitalRecordView({
  record,
  onEditField,
}: DigitalRecordViewProps) {
  const digital = toDigitalRecord(record);
  const [editingKey, setEditingKey] = useState<FieldKey | null>(null);
  const [copied, setCopied] = useState(false);

  const jsonText = JSON.stringify(digital.json, null, 2);

  async function handleCopyJson() {
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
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
          <h3 className="text-[20px] font-bold text-brand-text">
            2. Structured Digital Record
          </h3>
          <p className="text-[14px] text-amber-800 font-medium">
            Illustrative structured record – not connected to any government system
          </p>
        </div>
        <InputModeTag mode={digital.input_mode} size="sm" />
      </div>

      {/* Field cards with Edit field action */}
      <div className="space-y-3">
        {digital.fields.map((f) => {
          const isEditing = editingKey === f.key;
          const meta = record.meta?.[f.key] ?? { status: f.status };
          return (
            <div key={f.key}>
              <FieldCard fieldKey={f.key} value={f.value} meta={meta} />
              {onEditField && (
                <div className="px-4 pb-3 -mt-2 bg-white rounded-b-2xl border-x border-b border-brand-border">
                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={() => setEditingKey(f.key)}
                      className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-2 min-h-[56px] text-[16px] font-semibold text-teal-800 hover:bg-teal-50 hover:border-teal-700 transition-colors"
                    >
                      ✏️ Edit field
                    </button>
                  ) : (
                    <FieldEditor
                      fieldKey={f.key}
                      currentValue={f.value}
                      onSave={(val, status, note) => {
                        onEditField(f.key, val, status, note);
                        setEditingKey(null);
                      }}
                      onCancel={() => setEditingKey(null)}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Read-only JSON preview + Copy button */}
      <div className="rounded-2xl border border-brand-border bg-white overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-gray-50 border-b border-brand-border">
          <span className="text-[15px] font-bold text-gray-700">
            JSON Preview (read-only)
          </span>
          <button
            type="button"
            onClick={handleCopyJson}
            className="rounded-xl border border-teal-700 bg-teal-50 px-4 py-2 min-h-[56px] text-[15px] font-semibold text-teal-900 hover:bg-teal-100 transition-colors"
          >
            {copied ? "✓ Copied" : "Copy JSON"}
          </button>
        </div>
        <pre className="p-4 text-[13px] leading-relaxed text-gray-800 overflow-x-auto bg-white">
          {jsonText}
        </pre>
      </div>
    </section>
  );
}
