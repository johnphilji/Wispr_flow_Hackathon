/**
 * Orb – dominant voice microphone button.
 * Sizes: 88 | 168
 * States: idle | listening | disabled
 */

"use client";

import React from "react";
import { Icon } from "./Icon";

export type OrbSize = 88 | 168;
export type OrbState = "idle" | "listening" | "disabled";

interface OrbProps {
  size?: OrbSize;
  state: OrbState;
  onClick: () => void;
  ariaLabel?: string;
}

export function Orb({
  size = 168,
  state,
  onClick,
  ariaLabel,
}: OrbProps) {
  const isListening = state === "listening";
  const isDisabled = state === "disabled";
  const ringSize = size === 168 ? 196 : 108;
  const iconSize = size === 168 ? 48 : 30;

  return (
    <div className="relative inline-flex items-center justify-center">
      {isListening && (
        <span
          aria-hidden="true"
          className="mic-ring absolute rounded-full border-4 border-rec bg-rec-tint/50"
          style={{ width: ringSize, height: ringSize }}
        />
      )}

      <button
        type="button"
        disabled={isDisabled}
        aria-pressed={isListening}
        aria-label={
          ariaLabel ??
          (isListening
            ? "Sunna band karein / Stop listening"
            : "Bolna shuru karein / Start speaking")
        }
        onClick={onClick}
        style={{ width: size, height: size }}
        className={[
          "relative z-10 inline-flex items-center justify-center rounded-full press-feedback shadow-warm",
          isDisabled
            ? "bg-bg-deep text-ink-faint cursor-not-allowed shadow-none"
            : isListening
            ? "bg-rec text-white"
            : "bg-primary text-white hover:bg-primary-press",
        ].join(" ")}
      >
        <Icon name={isListening ? "stop" : "mic"} size={iconSize} />
      </button>
    </div>
  );
}

