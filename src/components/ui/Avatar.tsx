/**
 * Avatar – initial letter on one of 5 warm tints picked deterministically by name.
 */

import React from "react";

interface AvatarProps {
  name: string;
  size?: "md" | "lg";
}

const WARM_TINTS = [
  "bg-[#16213A] text-[#F4F4F5]",
  "bg-[#2A1C0E] text-[#FF8A70]",
  "bg-[#2A1C0E] text-[#F5B454]",
  "bg-[#26262B] text-[#F4F4F5]",
  "bg-[#26262B] text-[#F4F4F5]",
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

