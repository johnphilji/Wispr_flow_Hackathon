/**
 * Chip – tappable pill (min 48px tall, full radius).
 */

"use client";

import React from "react";

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

export function Chip({
  selected = false,
  className = "",
  children,
  type = "button",
  ...rest
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={[
        "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5",
        "min-h-[48px] text-secondary font-semibold press-feedback border",
        selected
          ? "bg-primary text-[#0A0A0B] border-primary"
          : "bg-primary-tint text-primary-ink border-primary/30 hover:border-primary",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
}

