/**
 * Ribbon – the iridescent light ribbon behind the landing hero and the dashboard
 * "today" panel. Pure inline SVG (no images, no network), so it renders offline.
 * Built from a handful of parallel spectral strokes over one soft blurred band;
 * a slow drift is disabled for prefers-reduced-motion.
 */

import React, { useId } from "react";

const SPECTRUM = [
  "#FF3D2E", // red
  "#FF6A2B", // orange (brand accent)
  "#FFB23F", // amber
  "#FFE9B0", // warm white
  "#5FE3D0", // teal
  "#3D7BFF", // blue
  "#8B5CFF", // violet
];

/** One S-curve; each band is the same curve, nudged down a little. */
const CURVE =
  "M -160 690 C 120 520, 330 330, 560 430 S 790 780, 1010 620 S 1240 250, 1380 330";
/** A thinner second strand that sweeps across the top, like light catching an edge. */
const CURVE_2 = "M -120 180 C 220 40, 520 120, 700 260 S 1060 520, 1340 470";

export function Ribbon({ className = "" }: { className?: string }) {
  const raw = useId();
  const id = raw.replace(/[^a-zA-Z0-9_-]/g, "");

  return (
    <svg
      className={`ribbon ${className}`}
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {SPECTRUM.map((c, i) => (
          <linearGradient key={c} id={`${id}-g${i}`} x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={c} stopOpacity="0" />
            <stop offset="0.18" stopColor={c} stopOpacity="0.9" />
            <stop offset="0.62" stopColor={c} stopOpacity="1" />
            <stop offset="1" stopColor={c} stopOpacity="0.15" />
          </linearGradient>
        ))}
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0.2" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="0.7" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}-soft`} x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="38" />
        </filter>
        <filter id={`${id}-edge`} x="-5%" y="-10%" width="110%" height="120%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>

      <g className="ribbon-drift">
        {/* Soft coloured haze under the band */}
        <path className="ribbon-haze" d={CURVE} fill="none" stroke={`url(#${id}-g1)`} strokeWidth="190" opacity="0.32" filter={`url(#${id}-soft)`} />
        <path className="ribbon-haze" d={CURVE} transform="translate(0 70)" fill="none" stroke={`url(#${id}-g5)`} strokeWidth="150" opacity="0.28" filter={`url(#${id}-soft)`} />

        {/* Spectral bands */}
        <g filter={`url(#${id}-edge)`} className="ribbon-strokes">
          {SPECTRUM.map((_, i) => (
            <path
              key={i}
              d={CURVE}
              transform={`translate(${i * 4} ${i * 13})`}
              fill="none"
              stroke={`url(#${id}-g${i})`}
              strokeWidth={i === 3 ? 14 : 22}
              strokeLinecap="round"
              opacity={0.92}
            />
          ))}
        </g>

        {/* Second, thinner strand */}
        <g opacity="0.5" filter={`url(#${id}-edge)`} className="ribbon-strokes">
          {[1, 2, 4, 5, 6].map((c, i) => (
            <path
              key={c}
              d={CURVE_2}
              transform={`translate(0 ${i * 7})`}
              fill="none"
              stroke={`url(#${id}-g${c})`}
              strokeWidth="8"
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Specular highlight */}
        <path
          className="ribbon-sheen"
          d={CURVE}
          transform="translate(10 38)"
          fill="none"
          stroke={`url(#${id}-sheen)`}
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.8"
        />
      </g>
    </svg>
  );
}
