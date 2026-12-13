"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Baby,
  BookOpen,
  Globe,
  Info,
  PhoneCall,
} from "lucide-react";
import { HealthGuide } from "@/components/HealthGuide";
import { NearbyCare } from "@/components/NearbyCare";
import { ThemeToggle } from "@/components/ThemeToggle";
import { HELPLINES } from "@/lib/emergency";
import { LANG_OPTIONS } from "@/lib/lang";
import { guideCopy, sosCopy } from "@/lib/sosCopy";
import { getLocaleStrings, useAppLang } from "@/lib/i18n";

export default function CitizenGlossaryPage() {
  const [lang, setLang] = useAppLang();
  const C = getLocaleStrings(lang).citizen;
  const [langOpen, setLangOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-bg text-ink flex flex-col">
      {/* Top Bar */}
      <header className="top-bar">
        <div className="mx-auto w-full max-w-[1120px] px-4 sm:px-8 min-h-[60px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/welcome"
              className="btn-ghost px-2.5 py-1.5 text-[13.5px] font-semibold shrink-0"
              style={{ textDecoration: "none" }}
            >
              <ArrowLeft size={16} />
              <span className="hidden min-[420px]:inline">{C.switchRole}</span>
            </Link>
            <div className="h-5 w-px bg-line hidden min-[420px]:block" />
            <div className="flex items-center gap-2 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="ASHA Saathi" width={28} height={28} className="h-7 w-7 rounded-lg object-contain bg-surface p-0.5 border border-line shrink-0" />
              <span className="font-display font-bold text-[15px] sm:text-[17px] text-ink truncate">ASHA Saathi</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeToggle variant="topbar" />
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangOpen((o) => !o)}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] font-semibold text-ink hover:bg-bg-deep min-h-[36px]"
                aria-label="Change language"
              >
                <Globe size={14} className="text-ink-soft" />
                <span className="uppercase">{LANG_OPTIONS.find((o) => o.code === lang)?.short ?? lang}</span>
              </button>
              {langOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                  <div className="absolute right-0 top-full mt-1.5 bg-surface-raised rounded-2xl shadow-warm border border-line p-1.5 min-w-[200px] z-50">
                    {LANG_OPTIONS.map((opt) => (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => {
                          setLang(opt.code);
                          setLangOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-[14px] font-medium flex items-center justify-between ${
                          lang === opt.code ? "bg-[var(--mint)] font-semibold text-ink" : "hover:bg-[var(--row-hover)] text-ink"
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span className="text-[11px] opacity-70">{lang === opt.code ? "✓" : opt.short}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1120px] px-4 sm:px-8 py-6 space-y-6 flex-1">
        {/* Hero Card */}
        <section className="rounded-[24px] bg-surface border border-line p-5 sm:p-7 shadow-xs space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lavender)] text-[var(--lavender-dk)] px-3 py-1 text-[11.5px] font-bold uppercase tracking-wider">
                <BookOpen size={13} /> Citizen Guide
              </span>
              <h1 className="font-display text-[26px] sm:text-[34px] font-bold tracking-[-0.025em] text-ink leading-tight">
                {C.title}
              </h1>
              <p className="text-[15px] text-ink-soft leading-relaxed">{C.subtitle}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--mint)]/70 border border-[var(--accent)]/40 px-4 py-3 text-[13px] text-[var(--accent-text)]">
            <Info size={17} className="shrink-0 mt-0.5" />
            <span>{C.disclaimer}</span>
          </div>
        </section>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {HELPLINES.slice(0, 4).map((n) => (
            <a
              key={n}
              href={`tel:${n}`}
              className={`flex items-center gap-3 min-h-[72px] px-3 py-2 rounded-2xl border min-w-0 ${n === "112" ? "bg-[var(--red-soft)] text-[var(--red-dk)] border-[var(--red-dk)]" : "bg-surface border-line text-ink"}`}
            >
              <PhoneCall size={19} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-[20px] font-bold leading-tight">{n}</span>
                <span className="block text-[12.5px] leading-snug break-words">{sosCopy(lang).lines[n]}</span>
              </span>
            </a>
          ))}
        </div>

        <NearbyCare lang={lang} />

        <HealthGuide lang={lang} first="danger" listen />

        <section className="surface-card p-5 space-y-3">
          <h2 className="text-[18px] font-bold flex items-center gap-2">
            <Baby size={18} className="shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
            {guideCopy(lang).vaccines.title}
          </h2>
          <p className="text-[14px] text-ink-soft">{guideCopy(lang).vaccines.note}</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {guideCopy(lang).vaccines.ages.map((age) => (
              <li key={age} className="rounded-xl bg-bg border border-line px-3.5 py-2.5 text-[15px] font-medium">{age}</li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
