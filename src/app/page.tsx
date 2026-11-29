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
    <main className="min-h-[calc(100dvh-44px)] bg-bg text-ink max-w-[480px] mx-auto flex flex-col screen-enter">
      {/* ── Top bar ───────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between gap-2 px-5 pt-5 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            aria-hidden="true"
            className="w-10 h-10 rounded-[14px] bg-primary flex items-center justify-center shrink-0 shadow-warm"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="9" y="4" width="6" height="10" rx="3" fill="#FFFDF9" />
              <path d="M6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3M9.5 20h5" stroke="#FFFDF9" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M17.5 4.5c2 0 3.5 1.5 3.5 3.5-2 0-3.5-1.5-3.5-3.5Z" fill="#E3F0EC" />
            </svg>
          </div>
          <div>
            <span className="text-[18px] font-bold text-ink leading-tight block">ASHA Saathi</span>
            <span className="text-caption text-ink-soft leading-none">Community Health Register</span>
          </div>
        </div>

        <Chip
          onClick={() => setLangSheetOpen(true)}
          aria-label={`Change language: ${currentLang.label}`}
          className="shrink-0"
        >
          <Icon name="globe" size={16} />
          <span className="uppercase font-bold">{lang}</span>
          <Icon name="chevron-down" size={16} />
        </Chip>
      </header>

      {/* ── Hero banner with decorative shapes ──────────────────────────── */}
      <section className="relative mx-5 mb-2 rounded-[24px] bg-primary overflow-hidden" style={{minHeight: 220}}>
        {/* Decorative circles */}
        <span aria-hidden="true" className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/5" />
        <span aria-hidden="true" className="absolute top-6 -right-6 w-28 h-28 rounded-full bg-white/8" />
        <span aria-hidden="true" className="absolute -bottom-8 -left-8 w-32 h-32 rounded-full bg-primary-press/60" />

        <div className="relative z-10 flex flex-col items-center justify-center gap-6 px-6 py-8">
          <div className="text-center">
            <h1 className="text-[28px] font-bold text-white leading-tight">{t.home.greeting}</h1>
            <p className="text-[15px] text-white/75 mt-1 leading-snug max-w-[260px] mx-auto">{t.home.heroLine}</p>
          </div>

          {/* Orb */}
          <div className="relative flex items-center justify-center">
            <span aria-hidden="true" className="absolute w-[138px] h-[138px] rounded-full border border-white/20" />
            <span aria-hidden="true" className="absolute w-[116px] h-[116px] rounded-full bg-white/10" />
            <Orb
              size={88}
              state="idle"
              onClick={() => router.push("/visit")}
              ariaLabel={t.home.startVisit}
            />
          </div>

          <Link
            href="/visit"
            className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-white/15 hover:bg-white/25 transition-colors px-7 min-h-[52px] border border-white/20"
          >
            <span className="text-[16px] font-bold text-white">{t.home.startVisit}</span>
            <span aria-hidden="true" className="text-white/60">→</span>
          </Link>
        </div>
      </section>

      {/* ── Stats row ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 px-5 pt-4">
        <Link href="/households" className="block group">
          <div className="rounded-[20px] border border-line bg-surface-raised shadow-warm p-4 flex flex-col gap-2.5 group-hover:border-primary transition-colors min-h-[88px]">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-full bg-primary-tint flex items-center justify-center">
                <Icon name="home" size={18} className="text-primary-ink" />
              </div>
              <span className="text-caption font-bold text-ink-soft">→</span>
            </div>
            <div>
              <p className="text-[26px] font-bold text-ink leading-none">{householdCount}</p>
              <p className="text-caption text-ink-soft mt-0.5">
                {lang === "en" ? "Households" : lang === "mr" ? "कुटुंबे" : "Parivar"}
              </p>
            </div>
          </div>
        </Link>

        <Link href="/registers" className="block group">
          <div className="rounded-[20px] border border-line bg-surface-raised shadow-warm p-4 flex flex-col gap-2.5 group-hover:border-primary transition-colors min-h-[88px]">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-full bg-primary-tint flex items-center justify-center">
                <Icon name="file" size={18} className="text-primary-ink" />
              </div>
              <span className="text-caption font-bold text-ink-soft">→</span>
            </div>
            <div>
              <p className="text-[26px] font-bold text-ink leading-none">{recordCount}</p>
              <p className="text-caption text-ink-soft mt-0.5">{t.home.savedRegisters}</p>
            </div>
          </div>
        </Link>
      </div>

      {/* ── 3-step How it works ──────────────────────────────────────────── */}
      <section className="mx-5 mt-4">
        <p className="text-caption font-bold text-ink-soft uppercase tracking-widest mb-3">{t.home.howItWorks}</p>
        <div className="space-y-2">
          {[
            { icon: "mic" as const, step: "1", title: t.home.step1Title, desc: t.home.step1Desc },
            { icon: "help" as const, step: "2", title: t.home.step2Title, desc: t.home.step2Desc },
            { icon: "check" as const, step: "3", title: t.home.step3Title, desc: t.home.step3Desc },
          ].map(({ icon, step, title, desc }) => (
            <div key={step} className="flex items-center gap-4 rounded-[16px] bg-surface-raised border border-line px-4 py-3.5 shadow-soft">
              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-full bg-primary-tint flex items-center justify-center">
                  <Icon name={icon} size={18} className="text-primary-ink" />
                </div>
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-white text-[9px] font-bold flex items-center justify-center leading-none">{step}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold text-ink leading-tight">{title}</p>
                <p className="text-caption text-ink-soft leading-snug mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="mt-auto px-5 pt-4 pb-6 text-center">
        <button
          type="button"
          onClick={() => setPrivacySheetOpen(true)}
          className="inline-flex items-center justify-center min-h-[44px] px-4 text-caption font-semibold text-ink-soft hover:text-primary-ink transition-colors"
        >
          <Icon name="help" size={14} />
          <span className="ml-1.5">{t.home.privacyLink}</span>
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
