/**
 * Card – warm surface container (16–20px padding, 20px radius, soft warm shadow).
 */

import React from "react";

interface CardProps {
  children: React.ReactNode;
  raised?: boolean;
  className?: string;
}

export function Card({ children, raised = false, className = "" }: CardProps) {
  return (
    <div
      className={[
        "rounded-card border border-line",
        /(?:^| )p-0(?: |$)/.test(className) ? "" : "p-4 sm:p-5", // both classes at once would keep the padding
        raised ? "bg-surface-raised shadow-warm" : "bg-surface shadow-soft",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}

