/**
 * PageShell – centred mobile-first layout container (max 480px on desktop),
 * with header (back, centred title, language chip), scrollable content,
 * and optional sticky ActionBar respecting safe-area-inset-*.
 */

"use client";

import React from "react";
import Link from "next/link";
import { Icon } from "./Icon";
import { useAppLang } from "@/lib/i18n";
import { ui } from "@/lib/uiWords";

interface PageShellProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  langLabel?: string;
  actionBar?: React.ReactNode;
  children: React.ReactNode;
}

export function PageShell({
  title,
  subtitle,
  showBack = false,
  onBack,
  langLabel,
  actionBar,
  children,
}: PageShellProps) {
  const [lang] = useAppLang();
  return (
    <div className="min-h-dvh flex flex-col bg-bg text-ink">
      {/* Sticky header */}
      <header
        className="sticky top-0 z-20 bg-surface/95 border-b border-line"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="max-w-[480px] mx-auto px-4 py-2.5 flex items-center justify-between gap-2 min-h-[56px]">
          <div className="w-12 flex items-center justify-start">
            {showBack ? (
              <button
                type="button"
                onClick={() => (onBack ? onBack() : window.history.back())}
                aria-label={ui(lang, "Go back")}
                className="inline-flex items-center justify-center rounded-full min-w-[48px] min-h-[48px] text-ink hover:bg-bg-deep press-feedback"
              >
                <Icon name="back" size={22} />
              </button>
            ) : (
              <Link
                href="/dashboard"
                aria-label={ui(lang, "Home")}
                className="inline-flex items-center justify-center rounded-full min-w-[48px] min-h-[48px] text-ink hover:bg-bg-deep press-feedback"
              >
                <Icon name="home" size={20} />
              </Link>
            )}
          </div>

          <div className="flex-1 text-center min-w-0">
            <h1 className="text-h2 font-bold text-ink truncate">{title}</h1>
            {subtitle && (
              <p className="text-caption text-ink-soft truncate">{subtitle}</p>
            )}
          </div>

          <div className="min-w-[48px] flex items-center justify-end">
            {langLabel && (
              <span className="inline-flex items-center gap-1 rounded-full bg-bg-deep border border-line px-3 py-1.5 text-caption font-semibold text-ink-soft">
                <Icon name="globe" size={14} />
                <span>{langLabel}</span>
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main centred content */}
      <main className="flex-1 w-full max-w-[480px] mx-auto px-5 py-6 screen-enter">
        {children}
      </main>

      {/* Optional sticky ActionBar */}
      {actionBar && (
        <div
          className="sticky bottom-0 z-20 bg-surface/95 border-t border-line px-5 py-3"
          style={{
            paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
          }}
        >
          <div className="max-w-[480px] mx-auto">{actionBar}</div>
        </div>
      )}
    </div>
  );
}

