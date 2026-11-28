/**
 * DialogueBubble – shows the app's current question/message to the worker.
 */

"use client";

import React from "react";

interface DialogueBubbleProps {
  message: string;
  phase: string;
  isTypoCheck?: boolean;
}

export function DialogueBubble({ message, phase, isTypoCheck }: DialogueBubbleProps) {
  if (!message) return null;

  const isWarning = isTypoCheck || phase === "typo_check";
  const isConfirm = phase === "awaiting_confirmation";

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        "rounded-2xl px-5 py-4 text-[18px] leading-relaxed border",
        isWarning
          ? "bg-amber-50 border-amber-300 text-amber-900"
          : isConfirm
          ? "bg-teal-50 border-teal-300 text-teal-900"
          : "bg-white border-brand-border text-brand-text",
      ].join(" ")}
    >
      {isWarning && (
        <span className="block text-xs font-bold uppercase tracking-wide mb-1 text-amber-700">
          Typo Check / Jaanch
        </span>
      )}
      <p>{message}</p>
    </div>
  );
}

