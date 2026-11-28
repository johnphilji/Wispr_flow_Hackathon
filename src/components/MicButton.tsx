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
}

function formatElapsed(sec: number): string {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export function MicButton({ state, onStart, onStop, disabled }: MicButtonProps) {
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

  return (
    <div className="flex flex-col items-center gap-2.5">
      <Orb
        size={88}
        state={orbState}
        onClick={() => {
          if (disabled) return;
          if (isListening) onStop();
          else onStart();
        }}
      />

      <div className="text-center space-y-0.5" aria-live="polite">
        <p className="text-secondary font-bold text-ink">
          {disabled
            ? t.visit.micUnavailable
            : isListening
            ? `${t.visit.micListening} (${formatElapsed(elapsed)})`
            : state === "error"
            ? t.visit.micRetry
            : t.visit.micIdle}
        </p>
      </div>
    </div>
  );
}
