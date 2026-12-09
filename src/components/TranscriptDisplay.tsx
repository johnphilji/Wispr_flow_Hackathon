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
    <div className="rounded-xl bg-[#1A1A1D] border border-brand-border px-4 py-3 text-[16px] leading-relaxed min-h-[56px]">
      {isSimulated && (
        <p className="text-xs font-semibold text-[#F5B454] mb-1">
          Simulated demo narration – not live voice
        </p>
      )}
      <span className="text-brand-text">{transcript}</span>
      {interimTranscript && (
        <span className="text-[#A1A1AA] italic"> {interimTranscript}</span>
      )}
    </div>
  );
}

