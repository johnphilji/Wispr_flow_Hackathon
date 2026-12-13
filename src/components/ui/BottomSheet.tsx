/**
 * BottomSheet – accessible modal sheet with focus trap, Esc key, backdrop tap,
 * and safe-area-inset-bottom padding.
 */

"use client";

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { useAppLang } from "@/lib/i18n";
import { ui } from "@/lib/uiWords";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: BottomSheetProps) {
  const [lang] = useAppLang();
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Kept in a ref: a new onClose on every render must not move the focus out of a field in use.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const sheetEl = sheetRef.current;
    const focusables = sheetEl?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusables?.[0]?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key === "Tab" && sheetEl) {
        const list = Array.from(
          sheetEl.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (list.length === 0) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open]);

  if (!open) return null;

  // On the body: inside an animated card, "fixed" would be fixed to the card, under the mic bar.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bottom-sheet-title"
        className="w-full max-w-[480px] max-h-[85dvh] overflow-y-auto rounded-t-sheet sm:rounded-sheet bg-surface-raised border border-line shadow-warm p-5 space-y-4 screen-enter"
        style={{
          paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="bottom-sheet-title" className="text-h2 font-bold text-ink">
              {title}
            </h2>
            {subtitle && (
              <p className="text-secondary text-ink-soft">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui(lang, "Close")}
            className="inline-flex items-center justify-center rounded-full min-w-[48px] min-h-[48px] text-ink-soft hover:bg-bg-deep press-feedback"
          >
            <Icon name="close" size={22} />
          </button>
        </div>

        <div>{children}</div>
      </div>
    </div>,
    document.body
  );
}

