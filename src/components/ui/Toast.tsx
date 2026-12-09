/**
 * Toast – calm, accessible status notification pill.
 */

import React from "react";
import { Icon } from "./Icon";

interface ToastProps {
  message: string;
  tone?: "success" | "warning" | "error";
  className?: string;
}

const TONE_CLASSES = {
  success: "bg-primary-tint text-primary-ink border-primary/30",
  warning: "bg-[#2A1C0E] text-[#F5B454] border-[#F5B454]/30",
  error: "bg-[#2E1512] text-[#FF8A70] border-[#FF8A70]/30",
};

const TONE_ICONS = {
  success: "check",
  warning: "warning",
  error: "warning",
} as const;

export function Toast({
  message,
  tone = "success",
  className = "",
}: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        "inline-flex items-center gap-2.5 rounded-full border px-4 py-3 text-secondary font-semibold shadow-soft",
        TONE_CLASSES[tone],
        className,
      ].join(" ")}
    >
      <Icon name={TONE_ICONS[tone]} size={18} />
      <span>{message}</span>
    </div>
  );
}

