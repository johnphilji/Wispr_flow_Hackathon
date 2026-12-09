/**
 * AppHeader – warm notebook top navigation bar with back, centred title, and home button.
 */

"use client";

import React from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showHome?: boolean;
}

export function AppHeader({
  title = "ASHA Voice Register",
  subtitle,
  showBack = false,
  showHome = true,
}: AppHeaderProps) {
  return (
    <header
      className="sticky top-0 z-20 bg-surface/95 backdrop-blur-sm border-b border-line shadow-soft"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 max-w-[480px] mx-auto min-h-[56px]">
        <div className="w-12 flex items-center justify-start">
          {showBack && (
            <button
              type="button"
              onClick={() => window.history.back()}
              aria-label="Wapas / Go back"
              className="flex items-center justify-center rounded-full min-w-[44px] min-h-[44px] text-ink-soft hover:text-ink hover:bg-bg-deep press-feedback shrink-0 transition-colors"
            >
              <Icon name="back" size={22} />
            </button>
          )}
        </div>

        <div className="flex-1 text-center min-w-0">
          <h1 className="text-[17px] font-bold text-ink leading-tight truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-caption text-ink-soft truncate">{subtitle}</p>
          )}
        </div>

        <div className="w-12 flex items-center justify-end">
          {showHome && (
            <Link
              href="/dashboard"
              aria-label="Home"
              className="flex items-center justify-center rounded-full min-w-[44px] min-h-[44px] text-ink-soft hover:text-ink hover:bg-bg-deep press-feedback shrink-0 transition-colors"
            >
              <Icon name="home" size={20} />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
