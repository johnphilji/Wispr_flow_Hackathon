"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Baby,
  BookOpen,
  Building2,
  Globe,
  HeartHandshake,
  Info,
  PhoneCall,
  Search,
  ShieldCheck,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LANG_OPTIONS } from "@/lib/lang";
import { getLocaleStrings, useAppLang } from "@/lib/i18n";
import {
  HBYC_MONTH_OFFSETS,
  SCHEME_DIRECTORY,
  UIP_REFERENCE_MILESTONES,
} from "@/lib/programmes";

interface GlossaryEntry {
  id: string;
  term: string;
  fullName: string;
  summary: string;
  category: "maternal" | "child" | "community" | "prevention";
}

const PUBLIC_GLOSSARY: GlossaryEntry[] = [
  {
    id: "anc",
    term: "ANC",
    fullName: "Antenatal Care (Garbhavastha Jaanch)",
    summary:
      "Regular check-ups during pregnancy (weight, blood pressure, hemoglobin, urine, tetanus protection, and IFA tablets) by an ANM or doctor at the health centre or PMSMA clinic.",
    category: "maternal",
  },
  {
    id: "pnc",
    term: "PNC",
    fullName: "Postnatal Care",
    summary:
      "Follow-up care for both mother and newborn during the first 6 weeks after delivery to watch for recovery, feeding, and any warning signs.",
    category: "maternal",
  },
  {
    id: "hbnc",
    term: "HBNC",
    fullName: "Home-Based Newborn Care",
    summary:
      "Scheduled home visits by your ASHA worker after birth (Days 3, 7, 14, 21, 28, and 42 — plus Day 1 for home deliveries) to support breastfeeding, warmth, and timely referral if needed.",
    category: "child",
  },
  {
    id: "hbyc",
    term: "HBYC",
    fullName: "Home-Based Care for Young Child",
    summary:
      `Home visits at Months ${HBYC_MONTH_OFFSETS.join(", ")} supporting complementary feeding after 6 months, growth monitoring with Anganwadi (AWW), and immunisation continuity.`,
    category: "child",
  },
  {
    id: "vhsnd",
    term: "VHSND / UHSND",
    fullName: "Village / Urban Health, Sanitation & Nutrition Day",
    summary:
      "Monthly community health outreach day at your Anganwadi or ward site where ANM, ASHA, and AWW provide immunisation, pregnancy check-ups, and nutrition counselling.",
    category: "community",
  },
  {
    id: "ifa",
    term: "IFA & Hemoglobin (Hb)",
    fullName: "Iron-Folic Acid Support & Anaemia Screening",
    summary:
      "Iron-folic acid tablets and regular hemoglobin testing at the health facility help support maternal energy and healthy pregnancy.",
    category: "maternal",
  },
  {
    id: "cbac",
    term: "CBAC",
    fullName: "Community-Based Assessment Checklist (30+ Years)",
    summary:
      "Simple lifestyle & symptom questionnaire conducted with adults aged 30+ to encourage timely blood pressure, blood sugar, and cancer screening at Ayushman Arogya Mandir.",
    category: "prevention",
  },
  {
    id: "dots",
    term: "NTEP / DOTS",
    fullName: "Tuberculosis Awareness & Adherence Support",
    summary:
      "Free TB sputum testing and treatment support through public centres; ASHA workers help families complete the full course and link nutritional support (Nikshay Poshan).",
    category: "prevention",
  },
];

type TabKey = "all" | "schemes" | "glossary" | "milestones";

export default function CitizenGlossaryPage() {
  const [lang, setLang] = useAppLang();
  const C = getLocaleStrings(lang).citizen;
  const [tab, setTab] = useState<TabKey>("all");
  const [search, setSearch] = useState("");
  const [langOpen, setLangOpen] = useState(false);

  const q = search.trim().toLowerCase();

  const filteredSchemes = useMemo(() => {
    if (!q) return [...SCHEME_DIRECTORY];
    return SCHEME_DIRECTORY.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.source.toLowerCase().includes(q)
    );
  }, [q]);

  const filteredGlossary = useMemo(() => {
    if (!q) return PUBLIC_GLOSSARY;
    return PUBLIC_GLOSSARY.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.fullName.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q)
    );
  }, [q]);

  const showSchemes = tab === "all" || tab === "schemes";
  const showGlossary = tab === "all" || tab === "glossary";
  const showMilestones = tab === "all" || tab === "milestones";

  const nothingFound =
    (showSchemes ? filteredSchemes.length : 0) +
      (showGlossary ? filteredGlossary.length : 0) ===
      0 && !showMilestones;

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

          {/* Search & Tabs */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <div className="flex-1 flex items-center gap-2.5 rounded-full bg-bg border border-line px-4 min-h-[44px] focus-within:border-[var(--accent-text)]">
              <Search size={16} className="text-ink-faint shrink-0" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={C.searchPlaceholder}
                aria-label={C.searchPlaceholder}
                className="flex-1 min-w-0 bg-transparent text-[15px] text-ink placeholder:text-ink-faint focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1.5" role="tablist">
              {(
                [
                  ["all", C.tabAll],
                  ["glossary", C.tabGlossary],
                  ["schemes", C.tabSchemes],
                  ["milestones", C.tabMilestones],
                ] as [TabKey, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`px-3.5 py-2 min-h-[42px] rounded-full text-[13px] font-semibold transition-colors ${
                    tab === key
                      ? "bg-[var(--brand)] text-[var(--brand-text)]"
                      : "bg-bg-deep text-ink hover:bg-surface border border-line"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--mint)]/70 border border-[var(--accent)]/40 px-4 py-3 text-[13px] text-[var(--accent-text)]">
            <Info size={17} className="shrink-0 mt-0.5" />
            <span>{C.disclaimer}</span>
          </div>
        </section>

        {nothingFound && (
          <div className="surface-card p-8 text-center text-[15px] text-ink-soft">
            {C.emptySearch}
          </div>
        )}

        {/* Glossary Cards */}
        {showGlossary && filteredGlossary.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display text-[19px] font-bold text-ink flex items-center gap-2">
              <BookOpen size={18} className="text-[var(--lavender-dk)]" />
              <span>{C.tabGlossary}</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredGlossary.map((item) => (
                <article key={item.id} className="surface-card p-4 sm:p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full bg-[var(--lavender)] text-[var(--lavender-dk)] px-3 py-1 text-[12px] font-bold">
                      {item.term}
                    </span>
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-ink-faint">
                      {item.category}
                    </span>
                  </div>
                  <h3 className="font-display text-[17px] font-bold text-ink leading-snug">
                    {item.fullName}
                  </h3>
                  <p className="text-[14px] text-ink-soft leading-relaxed">{item.summary}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Government Health Schemes */}
        {showSchemes && filteredSchemes.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display text-[19px] font-bold text-ink flex items-center gap-2">
              <Building2 size={18} className="text-[var(--accent-text)]" />
              <span>{C.tabSchemes}</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredSchemes.map((scheme) => (
                <article key={scheme.id} className="surface-card p-4 sm:p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-[17px] font-bold text-ink">{scheme.name}</h3>
                    <ShieldCheck size={16} className="text-[var(--accent-text)] shrink-0" />
                  </div>
                  <p className="text-[14px] text-ink-soft leading-relaxed">{scheme.summary}</p>
                  <p className="text-[12px] font-semibold text-ink-faint pt-1">{scheme.source}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Child & Maternal Schedule Anchor + Public Helplines */}
        {showMilestones && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="surface-card p-5 space-y-3">
              <h2 className="font-display text-[18px] font-bold text-ink flex items-center gap-2">
                <Baby size={18} className="text-[var(--accent-text)]" />
                <span>{C.tabMilestones}</span>
              </h2>
              <p className="text-[13.5px] text-ink-soft">
                Typical child immunisation check-in anchors (always verify on your MCP Card / U-WIN with your ANM):
              </p>
              <ul className="space-y-2">
                {UIP_REFERENCE_MILESTONES.map((m) => (
                  <li key={m} className="rounded-xl bg-bg border border-line px-3.5 py-2.5 text-[14px] font-medium text-ink">
                    {m}
                  </li>
                ))}
              </ul>
            </div>

            <div className="surface-card p-5 space-y-3">
              <h2 className="font-display text-[18px] font-bold text-ink flex items-center gap-2">
                <PhoneCall size={18} className="text-[var(--peach-dk)]" />
                <span>Public Health & Support Helplines (India)</span>
              </h2>
              <div className="space-y-2.5">
                {[
                  ["108", "Emergency Medical Ambulance"],
                  ["102", "Maternal & Newborn Ambulance (JSSK)"],
                  ["104", "State Health Advice Helpline"],
                  ["181", "Women Helpline / Sakhi One Stop Centre"],
                ].map(([num, desc]) => (
                  <div key={num} className="rounded-xl bg-bg border border-line px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <HeartHandshake size={16} className="text-[var(--accent-text)] shrink-0" />
                      <span className="text-[14px] text-ink font-medium truncate">{desc}</span>
                    </div>
                    <span className="rounded-full bg-[var(--peach)] text-[var(--peach-dk)] px-3 py-1 text-[13px] font-bold tabular-nums shrink-0">
                      {num}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
