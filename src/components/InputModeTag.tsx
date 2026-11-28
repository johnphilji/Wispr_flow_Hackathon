/**
 * InputModeTag – shows whether input was microphone, typed, or simulated.
 * Simulated records always show a prominent badge.
 */

"use client";

import React from "react";
import type { InputMode } from "@/lib/types";
import { inputModeLabel } from "@/lib/utils";

interface InputModeTagProps {
  mode: InputMode;
  size?: "sm" | "md";
}

const modeStyles: Record<InputMode, string> = {
  microphone: "bg-teal-50 text-teal-800 border-teal-300",
  microphone_edited: "bg-blue-50 text-blue-800 border-blue-300",
  typed: "bg-gray-100 text-gray-700 border-gray-300",
  simulated: "bg-amber-100 text-amber-800 border-amber-400",
};

const modeIcons: Record<InputMode, string> = {
  microphone: "🎤",
  microphone_edited: "🎤✏️",
  typed: "⌨️",
  simulated: "⚠️",
};

export function InputModeTag({ mode, size = "md" }: InputModeTagProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1 border rounded-full font-medium",
        modeStyles[mode],
        size === "sm" ? "text-xs px-2 py-0.5" : "text-sm px-3 py-1",
      ].join(" ")}
      aria-label={`Input mode: ${inputModeLabel(mode)}`}
    >
      <span aria-hidden="true">{modeIcons[mode]}</span>
      {inputModeLabel(mode)}
    </span>
  );
}

