/**
 * SimulatedNarrations – demo narrations for testing without a microphone.
 * Always clearly labelled as simulated; never presented as live voice.
 */

"use client";

import React from "react";

interface SimulatedNarrationsProps {
  onSelect: (narration: string) => void;
  disabled?: boolean;
}

export const DEMO_NARRATIONS = [
  {
    label: "ANC visit – Priya, 7th month",
    text: "Aaj mein Priya Devi ke ghar gayi. Wo Rampur gaon mein rehti hain, ward 4 mein. Unki umar 24 saal hai. Wo garbhavati hain, garbh ka saatvan mahina hai. Mulaakat ka uddeshy antenatal check-up tha. IFA tablet di gayi. Next mulaakat 15/01/2025 ko hogi.",
  },
  {
    label: "Child immunisation – Baby Raju, 9 months",
    text: "Aaj Kamla Bai ke beta Raju ko teeka laga. Raju ka vajan 7.8 kg hai. Gaon Sundarpura hai. Penta aur OPV teeka diya gaya. Bachche ki umar 9 mahine hai. Sevaen: immunisation, child weighing.",
  },
  {
    label: "Routine visit – Anita Sharma",
    text: "Anita Sharma se mili, wo Naya Tola mein rehti hain, ward 2. Umar 32 saal, mahila hain. Routine visit tha. Family planning counselling di. Referral nahin kiya.",
  },
];

export function SimulatedNarrations({
  onSelect,
  disabled,
}: SimulatedNarrationsProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold text-[var(--amber-dk)] bg-[var(--amber-soft)] border border-[var(--amber-dk)]/30 rounded-full px-2 py-0.5">
          ⚠️ Demo only
        </span>
        <p className="text-xs text-ink-soft">Simulated narrations – not live voice</p>
      </div>
      <div className="grid gap-2">
        {DEMO_NARRATIONS.map((demo) => (
          <button
            key={demo.label}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(demo.text)}
            className={[
              "text-left rounded-xl border border-line bg-surface px-4 py-3",
              "text-[16px] text-ink hover:border-primary hover:bg-primary-tint/30",
              "min-h-[56px] transition-colors",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
              disabled ? "opacity-40 cursor-not-allowed" : "",
            ].join(" ")}
          >
            <p className="font-semibold text-sm text-primary-ink">{demo.label}</p>
            <p className="text-xs text-ink-soft mt-0.5 line-clamp-2">{demo.text}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

