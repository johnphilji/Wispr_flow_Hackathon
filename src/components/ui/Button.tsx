/**
 * Button – warm notebook button primitive.
 * Variants: primary | secondary | ghost | danger
 * Sizes: md (56px) | lg (64px)
 */

"use client";

import React from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-[var(--brand-text)] hover:bg-primary-press shadow-soft disabled:bg-bg-deep disabled:text-ink-faint disabled:shadow-none",
  secondary:
    "bg-surface-raised text-ink border border-line hover:bg-bg-deep shadow-soft disabled:opacity-50",
  ghost:
    "bg-transparent text-primary-ink hover:bg-primary-tint disabled:text-ink-faint",
  danger:
    "bg-[var(--red-soft)] text-[var(--red-dk)] border border-[var(--red-dk)]/30 hover:opacity-90 shadow-soft disabled:opacity-50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-[56px] px-5 py-3 text-body",
  lg: "min-h-[64px] px-6 py-4 text-h2",
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-card font-bold",
        "press-feedback cursor-pointer disabled:cursor-not-allowed",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? "w-full" : "",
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

