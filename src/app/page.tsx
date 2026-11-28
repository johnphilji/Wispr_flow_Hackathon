/**
 * Home page – ASHA Voice Register
 *
 * One obvious action: start a household visit.
 * Language selector persisted to localStorage under "asha.lang".
 * DisclaimerBanner on every page via layout.
 */

"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  LANG_OPTIONS,
  getLang,
  setLang,
  type AppLang,
} from "@/lib/lang";

export default function HomePage() {
  const [lang, setLangState] = useState<AppLang>("hi");
  const [mounted, setMounted] = useState(false);

  // Read persisted preference after hydration (avoids SSR mismatch)
  useEffect(() => {
    setLangState(getLang());
    setMounted(true);
  }, []);

  function handleLangChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const value = e.target.value as AppLang;
    setLangState(value);
    setLang(value);
  }

  return (
    <main className="flex flex-col items-center min-h-[calc(100dvh-theme(spacing.14))] px-4 pt-10 pb-16 max-w-lg mx-auto w-full">

      {/* ── App identity ─────────────────────────────────────────────── */}
      <div className="text-center mb-10 space-y-2">
        {/* Teal circle avatar */}
        <div
          aria-hidden="true"
          className="mx-auto w-16 h-16 rounded-full bg-teal-700 flex items-center justify-center mb-4"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            width={32}
            height={32}
            aria-hidden="true"
          >
            <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 1 1-8 0V5a4 4 0 0 1 4-4z" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" />
          </svg>
        </div>

        <h1 className="text-[26px] font-bold text-gray-900 leading-tight">
          ASHA Voice Register
        </h1>
        <p className="text-[18px] text-gray-500 leading-snug">
          Ghar ka daura darj karein
          <br />
          <span className="text-[16px]">Record your household visit</span>
        </p>
      </div>

      {/* ── Primary CTA ───────────────────────────────────────────────── */}
      <Link
        href="/visit"
        className={[
          "w-full rounded-2xl bg-teal-700 text-white text-center font-bold leading-snug",
          "px-6 py-5 text-[20px]",
          "min-h-[72px] flex flex-col items-center justify-center gap-0.5",
          "hover:bg-teal-800 active:scale-[0.98] transition-colors",
          "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-teal-700",
          "shadow-sm",
        ].join(" ")}
        aria-label="Start household visit"
      >
        <span>Ghar ka daura shuru karein</span>
        <span className="text-[16px] font-normal opacity-85">
          Start household visit
        </span>
      </Link>

      {/* ── Language selector ─────────────────────────────────────────── */}
      <div className="mt-8 w-full space-y-2">
        <label
          htmlFor="lang-select"
          className="block text-[18px] font-semibold text-gray-700"
        >
          Bhaasha / Language
        </label>

        <div className="relative">
          <select
            id="lang-select"
            value={mounted ? lang : "hi"}
            onChange={handleLangChange}
            className={[
              "w-full appearance-none rounded-xl border border-gray-300 bg-white",
              "px-4 pr-10 text-[18px] text-gray-900 font-medium",
              "min-h-[56px] cursor-pointer",
              "focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700",
            ].join(" ")}
            aria-describedby="lang-note"
          >
            {LANG_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Custom dropdown chevron */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center"
          >
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              width={18}
              height={18}
              className="text-gray-400"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        </div>

        <p id="lang-note" className="text-[15px] text-gray-500 leading-snug">
          Recognition quality varies by language and accent.
          <br />
          Pehchaan ki gunvatta bhaasha aur uchhaaran par nirbhar hai.
        </p>
      </div>

      {/* ── Secondary link ────────────────────────────────────────────── */}
      <div className="mt-auto pt-10 w-full text-center">
        <Link
          href="/registers"
          className={[
            "inline-flex flex-col items-center justify-center",
            "w-full rounded-xl border border-gray-300 bg-white",
            "px-6 py-4 min-h-[56px]",
            "text-[18px] font-medium text-gray-700",
            "hover:border-teal-700 hover:text-teal-800 hover:bg-teal-50",
            "transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700",
          ].join(" ")}
        >
          <span>Purane record dekhein</span>
          <span className="text-[15px] font-normal text-gray-500">
            Saved registers
          </span>
        </Link>
      </div>
    </main>
  );
}
