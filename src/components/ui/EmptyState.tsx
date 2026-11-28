/**
 * EmptyState – calm empty-state card with inline SVG illustration (no remote assets).
 */

import React from "react";
import { Card } from "./Card";

interface EmptyStateProps {
  hindiTitle: string;
  englishSubtitle: string;
  action?: React.ReactNode;
}

export function EmptyState({
  hindiTitle,
  englishSubtitle,
  action,
}: EmptyStateProps) {
  return (
    <Card className="text-center py-8 px-5 space-y-4">
      <div
        aria-hidden="true"
        className="mx-auto w-16 h-16 rounded-full bg-bg-deep flex items-center justify-center"
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="6"
            y="4"
            width="20"
            height="24"
            rx="4"
            stroke="#2C7A6E"
            strokeWidth="2.2"
          />
          <path
            d="M11 11H21M11 16H21M11 21H17"
            stroke="#5E554C"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="space-y-1">
        <h2 className="text-h2 font-bold text-ink">{hindiTitle}</h2>
        <p className="text-secondary text-ink-soft">{englishSubtitle}</p>
      </div>

      {action && <div className="pt-2">{action}</div>}
    </Card>
  );
}

