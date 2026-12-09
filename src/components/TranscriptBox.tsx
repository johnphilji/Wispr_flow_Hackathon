/**
 * TranscriptBox – warm notebook Card with auto-growing 20px editable textarea,
 * localized to the active language.
 */

"use client";

import React, { useEffect, useRef } from "react";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { Card, Icon } from "@/components/ui";

interface TranscriptBoxProps {
  value: string;
  interimText: string;
  onChange: (newValue: string) => void;
  isListening?: boolean;
  isSimulated?: boolean;
  textareaRef?: React.RefObject<HTMLTextAreaElement>;
}

export function TranscriptBox({
  value,
  interimText,
  onChange,
  isListening = false,
  isSimulated = false,
  textareaRef,
}: TranscriptBoxProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const activeRef = textareaRef ?? internalRef;

  useEffect(() => {
    const el = activeRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(140, el.scrollHeight)}px`;
  }, [value, activeRef]);

  return (
    <Card raised className="p-0 overflow-hidden space-y-0">
      <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2 border-b border-line bg-bg/50">
        <label
          htmlFor="visit-transcript"
          className="inline-flex items-center gap-1.5 text-secondary font-bold text-ink"
        >
          <Icon name="edit" size={16} className="text-ink-soft" />
          <span>{t.visit.transcriptLabel}</span>
        </label>

        {isSimulated && (
          <span
            role="status"
            className="inline-flex items-center gap-1 rounded-full bg-[var(--amber-soft)] text-[var(--amber-dk)] px-3 py-1 text-caption font-semibold"
          >
            {t.visit.simulatedChip}
          </span>
        )}
      </div>

      {isSimulated && (
        <div className="bg-[var(--amber-soft)] border-b border-line px-4 py-2 text-caption font-semibold text-[var(--amber-dk)]">
          {t.visit.simulatedBanner}
        </div>
      )}

      <textarea
        ref={activeRef}
        id="visit-transcript"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t.visit.transcriptPlaceholder}
        rows={4}
        className="w-full px-4 py-3 text-[20px] leading-[30px] text-ink bg-surface-raised placeholder:text-ink-faint resize-none focus:outline-none min-h-[140px]"
      />

      {(isListening || interimText.length > 0) && (
        <div
          aria-live="polite"
          className="border-t border-line bg-bg px-4 py-2.5 text-body text-ink-soft italic"
        >
          {interimText || t.visit.listeningShort}
        </div>
      )}
    </Card>
  );
}
