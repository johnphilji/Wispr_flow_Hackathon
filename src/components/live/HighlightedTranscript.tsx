/**
 * HighlightedTranscript – Renders live ASR text with per-field coloured spans
 * (overlapping spans resolved by priority), muted interim tail, and an editable
 * fallback textarea. Always shows the simulated label when inputMode === "simulated".
 */

"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LiveField, LiveState } from "@/lib/live/types";
import type { InputMode } from "@/lib/types";
import { Card, Icon } from "@/components/ui";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { presentSigns } from "@/lib/clinical/signs";

interface HighlightedTranscriptProps {
  state: LiveState;
  inputMode: InputMode | null;
  onManualTextChange: (text: string) => void;
  /** Increase to open the text box and focus it ("type instead"). */
  editRequest?: number;
}

type Marked = LiveField | "sign";

const FIELD_SPAN_STYLE: Record<Marked, string> = {
  sign: "bg-[var(--red-soft)] text-[var(--red-dk)] underline decoration-2 underline-offset-4",
  woman_name: "bg-[var(--slate-soft)] text-[var(--slate)]",
  pregnancy_month: "bg-[var(--amber-soft)] text-[var(--amber-dk)]",
  weight_kg: "bg-[var(--green-soft)] text-[var(--green-dk)]",
  iron_given: "bg-bg-deep text-ink",
  hemoglobin: "bg-[var(--red-soft)] text-[var(--red-dk)]",
  next_visit: "bg-[var(--accent-soft)] text-[var(--accent-text)]",
  last_visit_date: "bg-bg-deep text-ink-soft",
  blood_pressure: "bg-[var(--lavender)] text-[var(--lavender-dk)]",
  visit_date: "bg-bg-deep text-ink-soft",
};

interface SpanSegment {
  text: string;
  field?: Marked;
  isInterim?: boolean;
}

function buildHighlightedSegments(state: LiveState): SpanSegment[] {
  const full = [state.finalText, state.interimText].filter(Boolean).join(" ");
  if (!full) return [];

  const finalLen = state.finalText.length;

  // Collect active spans sorted by start ascending (longer/settled first on tie)
  const spans: Array<{ field: Marked; start: number; end: number }> = [];
  for (const [field, fs] of Object.entries(state.fields) as Array<
    [LiveField, LiveState["fields"][LiveField]]
  >) {
    if (fs.span && fs.value !== null && fs.status !== "missing") {
      const [s, e] = fs.span;
      if (s >= 0 && e <= full.length && s < e) {
        spans.push({ field, start: s, end: e });
      }
    }
  }
  for (const sign of presentSigns(full)) spans.push({ field: "sign", start: sign.start, end: sign.end });
  spans.sort((a, b) => a.start - b.start || b.end - a.end);

  // Resolve overlaps by priority (earlier/first-sorted wins)
  const nonOverlapping: typeof spans = [];
  for (const sp of spans) {
    const prev = nonOverlapping[nonOverlapping.length - 1];
    if (prev && sp.start < prev.end) continue;
    nonOverlapping.push(sp);
  }

  const segments: SpanSegment[] = [];
  let cursor = 0;

  for (const sp of nonOverlapping) {
    if (sp.start > cursor) {
      segments.push({
        text: full.slice(cursor, sp.start),
        isInterim: cursor >= finalLen && state.interimText.length > 0,
      });
    }
    segments.push({
      text: full.slice(sp.start, sp.end),
      field: sp.field,
      isInterim: sp.start >= finalLen && state.interimText.length > 0,
    });
    cursor = sp.end;
  }

  if (cursor < full.length) {
    segments.push({
      text: full.slice(cursor),
      isInterim: cursor >= finalLen && state.interimText.length > 0,
    });
  }

  return segments;
}

export function HighlightedTranscript({
  state,
  inputMode,
  onManualTextChange,
  editRequest = 0,
}: HighlightedTranscriptProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [editing, setEditing] = useState(false);
  /** What she typed, with the space at the end that the tidied transcript does not keep. */
  const [typed, setTyped] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editRequest > 0) setEditing(true);
  }, [editRequest]);
  useEffect(() => {
    if (editing) textareaRef.current?.focus();
  }, [editing, editRequest]);

  const fullText = [state.finalText, state.interimText]
    .filter(Boolean)
    .join(" ");
  const tidy = (text: string) => text.replace(/\s+/g, " ").trim();
  const segments = buildHighlightedSegments(state);

  return (
    <Card raised className="p-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-line">
        <span className="inline-flex items-center gap-1.5 text-secondary font-bold text-ink">
          <span>{t.visitExtra.liveTranscriptTitle}</span>
        </span>

        <div className="flex items-center gap-2">
          {inputMode === "simulated" && (
            <span className="rounded-full bg-[var(--amber-soft)] text-[var(--amber-dk)] px-2.5 py-0.5 text-caption font-semibold">
              {t.visit.simulatedChip}
            </span>
          )}
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full bg-surface border border-line px-3 py-1 min-h-[40px] text-caption font-semibold text-primary-ink hover:border-primary"
          >
            <Icon name="edit" size={14} />
            <span>{editing ? t.visitExtra.doneEditingBtn : t.visitExtra.editTextBtn}</span>
          </button>
        </div>
      </div>

      {inputMode === "simulated" && (
        <div className="bg-[var(--amber-soft)] border-b border-line px-4 py-2 text-caption font-semibold text-[var(--amber-dk)]">
          Simulated demo narration – not live voice
        </div>
      )}

      {editing ? (
        <textarea
          ref={textareaRef}
          value={tidy(typed) === tidy(fullText) ? typed : fullText}
          onChange={(e) => {
            setTyped(e.target.value);
            onManualTextChange(e.target.value);
          }}
          placeholder={t.visit.transcriptPlaceholder}
          aria-label="Editable visit transcript"
          rows={4}
          className="w-full px-4 py-3 text-[20px] leading-[30px] text-ink bg-surface-raised placeholder:text-ink-faint resize-y focus:outline-none min-h-[140px]"
        />
      ) : (
        <div
          className="px-4 py-3 text-[20px] leading-[32px] min-h-[120px] text-ink break-words"
          onClick={() => setEditing(true)}
          role="region"
          aria-label="Highlighted spoken transcript"
        >
          {segments.length === 0 ? (
            <span className="text-ink-faint">{t.visit.transcriptPlaceholder}</span>
          ) : (
            segments.map((seg, i) =>
              seg.field ? (
                <mark
                  key={i}
                  className={[
                    "rounded px-1.5 py-0.5 font-semibold",
                    FIELD_SPAN_STYLE[seg.field],
                    seg.isInterim ? "opacity-75 italic" : "",
                  ].join(" ")}
                >
                  {seg.text}
                </mark>
              ) : (
                <span
                  key={i}
                  className={seg.isInterim ? "text-ink-soft italic" : undefined}
                >
                  {seg.text}
                </span>
              )
            )
          )}
        </div>
      )}
    </Card>
  );
}

