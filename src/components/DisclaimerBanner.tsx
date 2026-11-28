/**
 * DisclaimerBanner – slim, calm, always-visible, non-dismissible top pill.
 * Dynamically localized to the selected language.
 */

"use client";

import React from "react";
import { getTranslations, useAppLang } from "@/lib/i18n";

export function DisclaimerBanner() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);

  return (
    <div
      role="note"
      aria-label="Disclaimer"
      className="w-full bg-bg-deep border-b border-line px-4 py-2 text-center"
    >
      <p className="inline-flex flex-wrap items-center justify-center gap-x-2 text-caption text-ink-soft leading-snug">
        <span className="font-bold text-ink">{t.disclaimerBold}</span>
        <span>{t.disclaimerRest}</span>
      </p>
    </div>
  );
}
