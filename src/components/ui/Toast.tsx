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
  success: "bg-[var(--green-soft)] text-[var(--green-dk)] border-[var(--green-dk)]/30",
  warning: "bg-[var(--amber-soft)] text-[var(--amber-dk)] border-[var(--amber-dk)]/30",
  error: "bg-[var(--red-soft)] text-[var(--red-dk)] border-[var(--red-dk)]/30",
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

