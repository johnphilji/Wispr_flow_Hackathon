/**
 * InputModeTag – shows whether input was microphone, typed, or simulated.
 * Simulated records always show a prominent badge.
 */

"use client";

import React from "react";
import { Keyboard, Mic, Pencil, TriangleAlert } from "lucide-react";
import type { InputMode } from "@/lib/types";
import { useAppLang } from "@/lib/i18n";
import { titleIn } from "@/lib/uiWords";
import { inputModeLabel } from "@/lib/utils";

interface InputModeTagProps {
  mode: InputMode;
  size?: "sm" | "md";
}

const modeStyles: Record<InputMode, string> = {
  microphone: "bg-[var(--green-soft)] text-[var(--green-dk)] border-[var(--green-dk)]/25",
  microphone_edited: "bg-[var(--slate-soft)] text-[var(--slate)] border-[var(--slate)]/25",
  typed: "bg-bg-deep text-ink-soft border-line",
  simulated: "bg-[var(--amber-soft)] text-[var(--amber-dk)] border-[var(--amber-dk)]/30",
};

const modeIcons = { microphone: Mic, microphone_edited: Pencil, typed: Keyboard, simulated: TriangleAlert };

export function InputModeTag({ mode, size = "md" }: InputModeTagProps) {
  const [lang] = useAppLang();
  const label = titleIn(lang, inputModeLabel(mode));
  const ModeIcon = modeIcons[mode];
  return (
    <span
      className={[
        "inline-flex items-center gap-1 border rounded-full font-medium",
        modeStyles[mode],
        size === "sm" ? "text-xs px-2 py-0.5" : "text-sm px-3 py-1",
      ].join(" ")}
      aria-label={label}
    >
      <ModeIcon size={size === "sm" ? 13 : 15} aria-hidden="true" />
      {label}
    </span>
  );
}

