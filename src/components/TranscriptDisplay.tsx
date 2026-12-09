/**
 * TranscriptDisplay – shows the live and final transcript of voice input.
 */

"use client";

import React from "react";

interface TranscriptDisplayProps {
  transcript: string;
  interimTranscript: string;
  isSimulated?: boolean;
}

export function TranscriptDisplay({
  transcript,
  interimTranscript,
  isSimulated,
}: TranscriptDisplayProps) {
  if (!transcript && !interimTranscript && !isSimulated) return null;

  return (
    <div className="rounded-xl bg-bg-deep border border-line px-4 py-3 text-[16px] leading-relaxed min-h-[56px]">
      {isSimulated && (
        <p className="text-xs font-semibold text-[var(--amber-dk)] mb-1">
          Simulated demo narration – not live voice
        </p>
      )}
      <span className="text-ink">{transcript}</span>
      {interimTranscript && (
        <span className="text-ink-soft italic"> {interimTranscript}</span>
      )}
    </div>
  );
}

