/**
 * Landing page (/) – public front door for ASHA Saathi.
 *
 * "Log in" currently goes straight to the app at /dashboard: real sign-in is not built yet
 * (see LOGIN_HREF). Everything here is static, local and offline-safe: inline SVG ribbon,
 * bundled fonts, no images, no network calls. Copy lives in i18n.ts (LANDING, hi/en/mr).
 */

"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  ClipboardList,
  DatabaseBackup,
  History,
  Mic,
  WifiOff,
} from "lucide-react";
import { Ribbon } from "@/components/Ribbon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LANG_OPTIONS } from "@/lib/lang";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { registerServiceWorker } from "@/lib/pwa";

/** Where "Log in" leads. Swap for the sign-in route once authentication exists. */
const LOGIN_HREF = "/dashboard";

const FEATURE_ICONS = [Mic, History, ClipboardList, CalendarClock, WifiOff, DatabaseBackup];

function Wordmark() {
  return (
    <span className="flex items-center gap-2.5 min-w-0">
      <span
        aria-hidden="true"
        className="w-8 h-8 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center shrink-0"
      >
        <Mic size={16} strokeWidth={2.4} />
      </span>
      <span className="font-display font-bold uppercase text-[18px] sm:text-[20px] leading-none tracking-[-0.035em] text-ink truncate">
        ASHA Saathi
      </span>
    </span>
  );
}

function LangSwitch() {
  const [lang, setLang] = useAppLang();
  return (
    <div role="group" aria-label="Language" className="flex items-center rounded-full border border-line bg-surface p-0.5">
      {LANG_OPTIONS.map((opt) => (
        <button
          key={opt.code}
          type="button"
          onClick={() => setLang(opt.code)}
          aria-pressed={lang === opt.code}
          title={opt.label}
          className={`!min-h-[30px] px-2.5 rounded-full text-[11.5px] font-semibold tracking-[0.08em] uppercase transition-colors ${
            lang === opt.code
              ? "bg-[var(--brand)] text-[var(--brand-text)]"
              : "text-ink-soft hover:text-ink"
          }`}
        >
          {opt.short}
        </button>
      ))}
    </div>
  );
}

export default function LandingPage() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const L = t.landing;

  // Start caching the app for offline use even before the worker logs in.
  useEffect(() => registerServiceWorker(), []);

  return (
    <div className="landing min-h-dvh">
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="landing-hero relative isolate overflow-hidden">
        <Ribbon className="landing-ribbon" />

        <header className="relative z-10 mx-auto w-full max-w-[1320px] px-4 sm:px-8 lg:px-12 pt-5 sm:pt-7 flex items-center justify-between gap-3">
          <Link href="/" aria-label="ASHA Saathi" className="min-w-0 shrink" style={{ textDecoration: "none" }}>
            <Wordmark />
          </Link>

          <nav aria-label="Page sections" className="hidden md:flex items-center gap-7">
            <a href="#how" className="landing-nav-link whitespace-nowrap">{L.navHow}</a>
            <a href="#features" className="landing-nav-link whitespace-nowrap">{L.navFeatures}</a>
            <a href="#privacy" className="landing-nav-link whitespace-nowrap">{L.navPrivacy}</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <ThemeToggle variant="pill" />
            <div className="hidden sm:block">
              <LangSwitch />
            </div>
            <Link href={LOGIN_HREF} className="btn-primary !min-h-[38px] !py-1.5 !px-4 text-[13.5px] whitespace-nowrap" style={{ textDecoration: "none" }}>
              {L.login}
            </Link>
          </div>
        </header>

        {/* Language switch on phones (<640px) so the header brand never truncates */}
        <div className="relative z-10 sm:hidden mx-auto w-full max-w-[1320px] px-4 pt-3 flex justify-end">
          <LangSwitch />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[1320px] px-4 sm:px-8 lg:px-12 pt-8 sm:pt-20 lg:pt-24 pb-14 sm:pb-24">
          <p className="label-caps">
            {L.eyebrow}
            <span className="sep">/</span>HI · Hinglish · EN · MR
          </p>

          <h1 className="display landing-title text-ink mt-4 sm:mt-6">
            <span className="block">{L.heroLines[0]}</span>
            <span className="block md:pl-[24%]">{L.heroLines[1]}</span>
            <span className="block md:pl-[24%]">{L.heroLines[2]}</span>
          </h1>

          <div className="mt-7 sm:mt-12 md:pl-[24%] max-w-[calc(24%+480px)]">
            <p className="text-[15.5px] sm:text-[17px] leading-relaxed text-ink-soft max-w-[480px]">{L.heroSub}</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href={LOGIN_HREF} className="btn-accent" style={{ textDecoration: "none" }}>
                {L.login}
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a href="#how" className="btn-secondary" style={{ textDecoration: "none" }}>
                {L.ctaSecondary}
              </a>
            </div>
            <p className="mt-4 inline-block rounded-lg bg-[var(--landing-bg)]/75 px-2.5 py-1 text-[12.5px] text-ink-soft max-w-[480px] backdrop-blur-[2px]">
              {L.loginNote}
            </p>
          </div>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────── */}
      <section id="how" className="landing-section scroll-mt-4">
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-8 lg:px-12">
          <h2 className="display landing-h2 text-ink">{L.howTitle}</h2>
          <ol className="mt-10 sm:mt-14 grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-10">
            {L.steps.map((step, i) => (
              <li key={step.title} className="min-w-0 border-t border-line pt-5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-display text-[56px] sm:text-[72px] leading-none font-semibold tracking-[-0.05em] text-ink tabular">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="label-caps !text-[var(--accent-text)]">{step.title}</span>
                </div>
                <p className="mt-5 text-[15.5px] leading-relaxed text-ink-soft max-w-[38ch]">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────── */}
      <section id="features" className="landing-section scroll-mt-4">
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-8 lg:px-12">
          <h2 className="display landing-h2 md:text-right text-ink">{L.featuresTitle}</h2>
          <div className="mt-10 sm:mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[var(--border)] border border-line rounded-[22px] overflow-hidden shadow-soft">
            {L.features.map((f, i) => {
              const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length];
              return (
                <div key={f.title} className="bg-surface p-6 sm:p-7 min-w-0 flex flex-col gap-10">
                  <div className="flex items-center justify-between">
                    <span className="w-10 h-10 rounded-full border border-line bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent-text)]">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <span className="text-[12px] font-semibold tabular text-ink-faint">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <div>
                    <h3 className="font-display text-[22px] font-semibold uppercase tracking-[-0.03em] leading-tight text-ink">
                      {f.title}
                    </h3>
                    <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{f.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Honesty / privacy ────────────────────────────── */}
      <section id="privacy" className="landing-section scroll-mt-4">
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <h2 className="display landing-h2 lg:col-span-5 text-ink">{L.honestyTitle}</h2>
          <ul className="lg:col-span-7 divide-y divide-[var(--hairline)] border-y border-line">
            {L.honestyPoints.map((point) => (
              <li key={point} className="flex items-start gap-4 py-5">
                <span className="mt-0.5 w-6 h-6 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                  <Check size={14} strokeWidth={2.6} aria-hidden="true" />
                </span>
                <span className="text-[16px] leading-relaxed text-ink min-w-0">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Final call to action ─────────────────────────── */}
      <section className="relative isolate overflow-hidden border-t border-line">
        <Ribbon className="landing-ribbon landing-ribbon-final" />
        <div className="relative z-10 mx-auto w-full max-w-[1320px] px-4 sm:px-8 lg:px-12 py-20 sm:py-28">
          <h2 className="display landing-title text-ink">
            <span className="block">{L.finalLines[0]}</span>
            <span className="block md:pl-[24%]">{L.finalLines[1]}</span>
          </h2>
          <div className="mt-10 md:pl-[24%]">
            <Link href={LOGIN_HREF} className="btn-accent !min-h-[52px] !px-7 text-[16px]" style={{ textDecoration: "none" }}>
              {L.login}
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-8 lg:px-12 py-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <Wordmark />
          <p className="text-[12.5px] text-ink-faint max-w-xl">
            <strong className="font-semibold text-ink-soft">{t.disclaimerBold}</strong> {t.disclaimerRest}
          </p>
        </div>
      </footer>
    </div>
  );
}
