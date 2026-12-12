/**
 * MicButton – 88px Orb voice input control with elapsed timer while listening, localized.
 */

"use client";

import React, { useEffect, useState } from "react";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { Orb, type OrbState } from "@/components/ui";

export type MicState = "idle" | "listening" | "error";

interface MicButtonProps {
  state: MicState;
  onStart: () => void;
  onStop: () => void;
  disabled?: boolean;
  /** "row" puts the status (and children, e.g. a Continue button) beside the orb – used in the mobile dock. */
  layout?: "column" | "row";
  children?: React.ReactNode;
}

function formatElapsed(sec: number): string {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export function MicButton({ state, onStart, onStop, disabled, layout = "column", children }: MicButtonProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [elapsed, setElapsed] = useState(0);
  const isListening = state === "listening";

  useEffect(() => {
    if (!isListening) {
      setElapsed(0);
      return;
    }
    const id = setInterval(() => setElapsed((tSec) => tSec + 1), 1000);
    return () => clearInterval(id);
  }, [isListening]);

  const orbState: OrbState = disabled
    ? "disabled"
    : isListening
    ? "listening"
    : "idle";

  const row = layout === "row";

  return (
    <div className={row ? "flex items-center gap-4 w-full" : "flex flex-col items-center gap-2.5"}>
      <Orb
        size={88}
        state={orbState}
        ariaLabel={isListening ? t.finale.chat.stopMic : t.visit.micIdle}
        onClick={() => {
          if (disabled) return;
          if (isListening) onStop();
          else onStart();
        }}
      />

      <div className={row ? "flex-1 min-w-0 space-y-2" : "text-center space-y-0.5"} aria-live="polite">
        <p className={row ? "text-[14px] font-bold text-ink leading-snug" : "text-secondary font-bold text-ink"}>
          {disabled
            ? t.visit.micUnavailable
            : isListening
            ? `${t.visit.micListening} (${formatElapsed(elapsed)})`
            : state === "error"
            ? t.visit.micRetry
            : t.visit.micIdle}
        </p>
        {row && children}
      </div>
    </div>
  );
}
