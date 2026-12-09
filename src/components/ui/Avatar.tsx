/**
 * Avatar – initial letter on one of 5 warm tints picked deterministically by name.
 */

import React from "react";

interface AvatarProps {
  name: string;
  size?: "md" | "lg";
}

const WARM_TINTS = [
  "bg-[var(--av-0-bg)] text-[var(--av-0-fg)]",
  "bg-[var(--av-1-bg)] text-[var(--av-1-fg)]",
  "bg-[var(--av-2-bg)] text-[var(--av-2-fg)]",
  "bg-[var(--av-3-bg)] text-[var(--av-3-fg)]",
  "bg-[var(--av-4-bg)] text-[var(--av-4-fg)]",
];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function Avatar({ name, size = "md" }: AvatarProps) {
  const trimmed = name.trim();
  const initial = trimmed ? trimmed.charAt(0).toUpperCase() : "?";
  const palette = WARM_TINTS[hashName(trimmed || "?") % WARM_TINTS.length];
  const dims = size === "lg" ? "w-14 h-14 text-h2" : "w-11 h-11 text-body";

  return (
    <div
      aria-hidden="true"
      className={[
        "inline-flex items-center justify-center rounded-full font-bold shrink-0 border border-line/60",
        dims,
        palette,
      ].join(" ")}
    >
      {initial}
    </div>
  );
}

