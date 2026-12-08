/**
 * Avatar – initial letter on one of 5 warm tints picked deterministically by name.
 */

import React from "react";

interface AvatarProps {
  name: string;
  size?: "md" | "lg";
}

const WARM_TINTS = [
  "bg-[#E3EAF5] text-[#244B8A]",
  "bg-[#FBE5D6] text-[#8A2E14]",
  "bg-[#FDF1E0] text-[#7A4B00]",
  "bg-[#E4E7EC] text-[#18212F]",
  "bg-[#E3E7ED] text-[#18212F]",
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

