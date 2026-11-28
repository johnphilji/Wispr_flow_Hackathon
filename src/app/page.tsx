/**
 * Home (/) – Warm notebook home screen, fully localized to the selected language.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LANG_OPTIONS, getLangOption, type AppLang } from "@/lib/lang";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { listRecords } from "@/lib/storage";
import { listHouseholds } from "@/lib/households";
import {
  BottomSheet,
  Button,
  Card,
  Chip,
  Icon,
  Orb,
} from "@/components/ui";

export default function HomePage() {
  const router = useRouter();
  const [lang, setAppLang] = useAppLang();
  const [recordCount, setRecordCount] = useState<number>(0);
  const [householdCount, setHouseholdCount] = useState<number>(0);
  const [langSheetOpen, setLangSheetOpen] = useState(false);
  const [privacySheetOpen, setPrivacySheetOpen] = useState(false);

  useEffect(() => {
    setRecordCount(listRecords().length);
    setHouseholdCount(listHouseholds().length);
  }, []);

  function handleSelectLang(next: AppLang) {
    setAppLang(next);
    setLangSheetOpen(false);
  }

  const currentLang = getLangOption(lang);
  const t = getTranslations(lang);

  return (
    <main className="min-h-[calc(100dvh-44px)] bg-bg text-ink px-5 py-5 max-w-[480px] mx-auto flex flex-col gap-6 screen-enter">
      {/* ── Top row: Logo mark, app name, language chip ───────────────────── */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            aria-hidden="true"
            className="w-10 h-10 rounded-[12px] bg-primary flex items-center justify-center shrink-0 shadow-soft"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect x="9" y="4" width="6" height="10" rx="3" fill="#FFFDF9" />
              <path
                d="M6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3M9.5 20h5"
                stroke="#FFFDF9"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M17.5 4.5c2 0 3.5 1.5 3.5 3.5-2 0-3.5-1.5-3.5-3.5Z"
                fill="#E3F0EC"
              />
            </svg>
          </div>
          <span className="text-h2 font-bold text-ink truncate">
            ASHA Saathi
          </span>
        </div>

        <Chip
          onClick={() => setLangSheetOpen(true)}
          aria-label={`Change language: ${currentLang.label}`}
          className="shrink-0"
        >
          <Icon name="globe" size={16} />
          <span className="uppercase">{lang}</span>
          <Icon name="chevron-down" size={16} />
        </Chip>
      </header>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="space-y-1.5 pt-2 text-center">
        <h1 className="text-display text-ink">{t.home.greeting}</h1>
        <p className="text-body font-semibold text-ink">{t.home.heroLine}</p>
      </section>

      {/* ── Dominant 168px Orb CTA ────────────────────────────────────────── */}
      <section className="flex flex-col items-center gap-4 py-2">
        <div className="relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute w-[232px] h-[232px] rounded-full border border-line bg-primary-tint/20"
          />
          <span
            aria-hidden="true"
            className="absolute w-[200px] h-[200px] rounded-full border border-primary/20 bg-primary-tint/35"
          />
          <Orb
            size={168}
            state="idle"
            onClick={() => router.push("/visit")}
            ariaLabel={t.home.startVisit}
          />
        </div>

        <Link
          href="/visit"
          className="text-center rounded-card px-4 py-2 min-h-[48px] inline-flex items-center hover:bg-bg-deep transition-colors"
        >
          <span className="text-h2 font-bold text-primary-ink">
            {t.home.startVisit}
          </span>
        </Link>
      </section>

      {/* ── Households & Saved registers cards ───────────────────────────── */}
      <div className="space-y-3">
        <Link href="/households" className="block group">
          <Card
            raised
            className="flex items-center justify-between gap-3 min-h-[72px] group-hover:border-primary transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-primary-tint text-primary-ink flex items-center justify-center shrink-0">
                <Icon name="home" size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-body font-bold text-ink truncate">
                  {lang === "en"
                    ? "Households & Timelines"
                    : lang === "mr"
                    ? "कुटुंबे आणि इतिहास"
                    : "Parivar aur Visit History"}
                </p>
                <p className="text-secondary text-ink-soft truncate">
                  {householdCount}{" "}
                  {householdCount === 1 ? "household" : "households"}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center justify-center rounded-full bg-bg-deep text-ink font-bold px-3 py-1 text-caption shrink-0">
              {householdCount} →
            </span>
          </Card>
        </Link>

        <Link href="/registers" className="block group">
          <Card
            raised
            className="flex items-center justify-between gap-3 min-h-[72px] group-hover:border-primary transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-primary-tint text-primary-ink flex items-center justify-center shrink-0">
                <Icon name="file" size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-body font-bold text-ink truncate">
                  {t.home.savedRegisters}
                </p>
                <p className="text-secondary text-ink-soft truncate">
                  {recordCount}{" "}
                  {recordCount === 1
                    ? t.home.recordSingular
                    : t.home.recordPlural}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center justify-center rounded-full bg-bg-deep text-ink font-bold px-3 py-1 text-caption shrink-0">
              {recordCount} →
            </span>
          </Card>
        </Link>
      </div>

      {/* ── 3-step How it works ───────────────────────────────────────────── */}
      <Card className="space-y-3">
        <p className="text-caption font-bold text-ink-soft uppercase tracking-wide">
          {t.home.howItWorks}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:text-center">
          <div className="rounded-input bg-bg p-3 flex sm:flex-col items-center gap-3 sm:gap-1">
            <div className="w-9 h-9 rounded-full bg-primary-tint text-primary-ink flex items-center justify-center shrink-0">
              <Icon name="mic" size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-secondary font-bold text-ink">
                {t.home.step1Title}
              </p>
              <p className="text-caption text-ink-soft leading-snug">
                {t.home.step1Desc}
              </p>
            </div>
          </div>
          <div className="rounded-input bg-bg p-3 flex sm:flex-col items-center gap-3 sm:gap-1">
            <div className="w-9 h-9 rounded-full bg-primary-tint text-primary-ink flex items-center justify-center shrink-0">
              <Icon name="help" size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-secondary font-bold text-ink">
                {t.home.step2Title}
              </p>
              <p className="text-caption text-ink-soft leading-snug">
                {t.home.step2Desc}
              </p>
            </div>
          </div>
          <div className="rounded-input bg-bg p-3 flex sm:flex-col items-center gap-3 sm:gap-1">
            <div className="w-9 h-9 rounded-full bg-primary-tint text-primary-ink flex items-center justify-center shrink-0">
              <Icon name="check" size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-secondary font-bold text-ink">
                {t.home.step3Title}
              </p>
              <p className="text-caption text-ink-soft leading-snug">
                {t.home.step3Desc}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* ── Footer link: Privacy and limitations ──────────────────────────── */}
      <footer className="mt-auto pt-2 pb-4 text-center">
        <button
          type="button"
          onClick={() => setPrivacySheetOpen(true)}
          className="inline-flex items-center justify-center min-h-[48px] px-4 text-secondary font-semibold text-primary-ink underline hover:text-primary-press"
        >
          {t.home.privacyLink}
        </button>
      </footer>

      {/* ── Language BottomSheet ──────────────────────────────────────────── */}
      <BottomSheet
        open={langSheetOpen}
        onClose={() => setLangSheetOpen(false)}
        title={t.home.chooseLangTitle}
      >
        <div className="space-y-3">
          {LANG_OPTIONS.map((opt) => (
            <Button
              key={opt.code}
              variant={opt.code === lang ? "primary" : "secondary"}
              fullWidth
              onClick={() => handleSelectLang(opt.code)}
              className="justify-between"
            >
              <span>{opt.label}</span>
              {opt.code === lang && <Icon name="check" size={20} />}
            </Button>
          ))}
          <p className="text-caption text-ink-soft pt-1">{t.home.langNote}</p>
        </div>
      </BottomSheet>

      {/* ── Privacy & Limitations BottomSheet ─────────────────────────────── */}
      <BottomSheet
        open={privacySheetOpen}
        onClose={() => setPrivacySheetOpen(false)}
        title={t.home.privacyTitle}
      >
        <ul className="space-y-2.5 text-secondary text-ink list-disc list-inside">
          {t.home.privacyPoints.map((pt) => (
            <li key={pt}>{pt}</li>
          ))}
        </ul>
        <div className="pt-4">
          <Button fullWidth onClick={() => setPrivacySheetOpen(false)}>
            {t.home.gotIt}
          </Button>
        </div>
      </BottomSheet>
    </main>
  );
}
