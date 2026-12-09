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
  microphone_edited: "bg-[#16213A] text-[#8AB4FF] border-[#2B3F66]",
  typed: "bg-[#1A1A1D] text-[#D4D4D8] border-[#34343A]",
  simulated: "bg-[#2A1F0B] text-[#F5B454] border-[#5A3D14]",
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

