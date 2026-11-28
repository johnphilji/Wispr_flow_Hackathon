/**
 * TranscriptBox – editable textarea for the visit narration.
 * Interim speech text is shown in grey while speaking and appended as final text arrives.
 * Includes a Clear button (56px+ touch target).
 */

"use client";

import React from "react";

interface TranscriptBoxProps {
  value: string;
  interimText: string;
  onChange: (newValue: string) => void;
  onClear: () => void;
  isListening?: boolean;
  isSimulated?: boolean;
}

export function TranscriptBox({
  value,
  interimText,
  onChange,
  onClear,
  isListening = false,
  isSimulated = false,
}: TranscriptBoxProps) {
  const hasContent = value.length > 0 || interimText.length > 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="visit-transcript"
          className="block text-[18px] font-bold text-brand-text"
        >
          Vivaran / Transcript
        </label>

        {hasContent && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-xl border border-brand-border bg-white px-4 py-2 min-h-[56px] min-w-[80px] text-[16px] font-semibold text-gray-700 hover:border-brand-error hover:text-brand-error transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
            aria-label="Clear transcript"
          >
            Clear / Saaf karein
          </button>
        )}
      </div>

      {isSimulated && (
        <div
          role="status"
          className="rounded-lg bg-amber-100 border border-amber-400 px-3 py-2 text-[14px] font-semibold text-amber-900"
        >
          ⚠️ Simulated demo narration – not live voice
        </div>
      )}

      <div className="rounded-2xl border border-brand-border bg-white overflow-hidden focus-within:ring-2 focus-within:ring-teal-700 focus-within:border-teal-700">
        <textarea
          id="visit-transcript"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Yahan bolein ya apni mulaakat ka vivaran type karein…"
          rows={5}
          className="w-full px-4 py-3 text-[18px] leading-relaxed text-brand-text bg-white placeholder:text-gray-400 resize-y focus:outline-none min-h-[140px]"
        />

        {/* Interim live text shown in grey while speaking */}
        {(isListening || interimText.length > 0) && (
          <div
            aria-live="polite"
            className="border-t border-brand-border bg-gray-50 px-4 py-2.5 text-[18px] text-gray-500 italic min-h-[44px]"
          >
            {interimText ? interimText : "Sun raha hoon…"}
          </div>
        )}
      </div>
    </div>
  );
}

