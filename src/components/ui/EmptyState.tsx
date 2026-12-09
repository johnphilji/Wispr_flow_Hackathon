/**
 * EmptyState – calm empty-state card with inline SVG illustration (no remote assets).
 */

import React from "react";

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
    <div className="card text-center py-10 px-6 space-y-4 mt-2">
      <div
        aria-hidden="true"
        className="mx-auto w-16 h-16 rounded-full bg-bg-deep border border-line flex items-center justify-center text-ink-soft"
      >
        <svg
          width="40"
          height="40"
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="8" y="6" width="24" height="28" rx="5" stroke="currentColor" strokeWidth="2.5" />
          <path d="M14 15H26M14 20H26M14 25H20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="30" cy="12" r="6" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.5" />
          <path d="M28 12l1.5 1.5L32 10" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="space-y-1.5">
        <h2 className="text-[20px] font-bold text-ink">{hindiTitle}</h2>
        <p className="text-[15px] text-ink-soft leading-snug max-w-[260px] mx-auto">{englishSubtitle}</p>
      </div>

      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

