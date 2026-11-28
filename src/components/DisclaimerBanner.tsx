/**
 * DisclaimerBanner – shown at the top of every page.
 * Calm, unobtrusive, but clearly present.
 */

import React from "react";

export function DisclaimerBanner() {
  return (
    <div
      role="note"
      aria-label="Disclaimer"
      className="w-full bg-amber-50 border-b border-amber-200 px-4 py-2 text-center"
    >
      <p className="text-[15px] font-semibold text-amber-950 leading-snug">
        Prototype – demo data only.{" "}
        <span className="font-normal">
          Not an official government register. No real health data should be entered.
        </span>
      </p>
    </div>
  );
}

