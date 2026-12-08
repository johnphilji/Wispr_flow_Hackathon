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
  warning: "bg-[#FDF1E0] text-[#7A4B00] border-[#7A4B00]/30",
  error: "bg-[#FBE0D8] text-[#8A2E14] border-[#8A2E14]/30",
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

