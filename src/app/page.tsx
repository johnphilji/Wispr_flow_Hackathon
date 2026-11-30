/**
 * Home (/) – ASHA Saathi Dashboard matching the warm, nature-inspired design.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell, TopBar } from "@/components/AppShell";
import { PrivacySheet } from "@/components/PrivacySheet";
import { listRecords } from "@/lib/storage";
import { listHouseholds } from "@/lib/households";
import { listFollowUps } from "@/lib/followups";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import type { FollowUpAction, VisitRecord, HouseholdProfile } from "@/lib/types";
import { LANG_OPTIONS } from "@/lib/lang";
import { useAppLang } from "@/lib/i18n";

function MicIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
      <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
      <line x1="12" y1="19" x2="12" y2="23"/>
      <line x1="8" y1="23" x2="16" y2="23"/>
    </svg>
  );
}
function HousePeopleIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#1E8268" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  );
}
function CalIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#3B79B8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/>
      <line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  );
}
function CheckCircleIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#DF8438" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
      <polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  );
}
function ChevronRightIcon() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6"/>
    </svg>
  );
}
function ArrowRightIcon() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#176B62" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12"/>
      <polyline points="12 5 19 12 12 19"/>
    </svg>
  );
}
function GlobeIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  );
}

function getDueBadge(dueDate?: string): { label: string; cls: string } {
  if (!dueDate) return { label: "No date", cls: "badge badge-grey" };
  const today = todayISO();
  if (dueDate < today) return { label: "Overdue", cls: "badge badge-red" };
  if (dueDate === today) return { label: "Due today", cls: "badge badge-red" };
  const tom = new Date();
  tom.setDate(tom.getDate() + 1);
  const tomISO = tom.toISOString().split("T")[0];
  if (dueDate === tomISO) return { label: "Due tomorrow", cls: "badge badge-amber" };
  return { label: `Due ${formatDisplayDate(dueDate)}`, cls: "badge badge-teal" };
}

function getThisWeekCount(records: VisitRecord[]): number {
  const now = new Date();
  const weekAgo = new Date(now);
  weekAgo.setDate(now.getDate() - 7);
  return records.filter((r) => {
    const d = r.values?.visit_date ?? r.visit_date ?? r.created_at;
    return d && d >= weekAgo.toISOString().split("T")[0];
  }).length;
}

/** Soft pastel village & hills backdrop placed behind the top-right greeting */
function VillageBackdropSvg() {
  return (
    <svg
      viewBox="0 0 420 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[340px] md:w-[420px] h-auto pointer-events-none select-none opacity-85"
      aria-hidden="true"
    >
      {/* Distant soft green hills */}
      <path d="M40 130 Q140 55 245 95 T420 72 L420 130 Z" fill="#E3EFE6"/>
      <path d="M110 130 Q210 72 325 102 T420 92 L420 130 Z" fill="#D5E7D9"/>
      {/* Trees */}
      <ellipse cx="265" cy="84" rx="18" ry="16" fill="#A5CEAF"/>
      <rect x="263.5" y="96" width="3" height="14" fill="#9E8B76"/>
      <ellipse cx="386" cy="80" rx="20" ry="18" fill="#98C5A3"/>
      <rect x="384.5" y="94" width="3" height="16" fill="#9E8B76"/>
      {/* Hut 1 */}
      <rect x="285" y="88" width="36" height="24" rx="1.5" fill="#F2DEC8"/>
      <polygon points="280,88 326,88 303,70" fill="#CE9A72"/>
      <rect x="299" y="98" width="8" height="14" rx="1" fill="#A17656"/>
      <rect x="289" y="94" width="6" height="6" rx="1" fill="#FFF8EE"/>
      {/* Hut 2 */}
      <rect x="330" y="92" width="32" height="20" rx="1.5" fill="#EDD4BA"/>
      <polygon points="326,92 366,92 346,76" fill="#C48C64"/>
      <rect x="342" y="100" width="7" height="12" rx="1" fill="#966C4C"/>
      {/* Ground */}
      <path d="M150 130 Q280 105 420 112 L420 130 Z" fill="#C8DFC9"/>
    </svg>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [lang, setLang] = useAppLang();
  const [records, setRecords] = useState<VisitRecord[]>([]);
  const [households, setHouseholds] = useState<HouseholdProfile[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpAction[]>([]);
  const [search, setSearch] = useState("");
  const [langOpen, setLangOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  function refreshData() {
    seedDemoDataIfNeeded();
    setRecords(listRecords());
    setHouseholds(listHouseholds());
    setFollowUps(listFollowUps());
  }

  useEffect(() => {
    refreshData();
  }, []);

  const householdMap = new Map(households.map((h) => [h.id, h]));
  const q = search.trim().toLowerCase();

  const todayFollowUps = followUps
    .filter((f) => f.status === "pending")
    .filter((f) => {
      if (!q) return true;
      const hName = (householdMap.get(f.household_id)?.name ?? "").toLowerCase();
      return hName.includes(q) || f.title.toLowerCase().includes(q);
    })
    .slice(0, 4);

  const recentVisits = records
    .filter((r) => {
      if (!q) return true;
      const name = (r.values?.woman_name ?? r.beneficiary_name ?? "").toLowerCase();
      return name.includes(q);
    })
    .slice(0, 4);

  const weekCount = getThisWeekCount(records);
  const pendingCount = followUps.filter((f) => f.status === "pending").length;

  return (
    <AppShell>
      <TopBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search household or member...",
        }}
        actions={
          <div className="relative">
            <button
              onClick={() => setLangOpen((o) => !o)}
              className="btn-ghost py-1.5 px-2.5 text-[13px] gap-1"
              aria-label="Change language"
            >
              <GlobeIcon />
              <span className="uppercase font-bold">{lang}</span>
            </button>
            {langOpen && (
              <div
                className="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-card border p-1.5 min-w-[175px] z-50 animate-fade-in"
                style={{ borderColor: "var(--border)" }}
              >
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    onClick={() => {
                      setLang(opt.code);
                      setLangOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-[14px] font-medium transition-colors flex items-center justify-between ${
                      lang === opt.code ? "text-teal-800 bg-teal-50" : "hover:bg-gray-50"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {lang === opt.code && <span style={{ color: "var(--teal-800)" }}>✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        }
      />

      <main className="page-content stagger">
        {/* ── Welcome + Soft Village Backdrop ───────────────────────────── */}
        <section className="relative pt-2 pb-5 mb-2 overflow-hidden">
          <div className="hidden sm:block absolute right-0 bottom-0 pointer-events-none">
            <VillageBackdropSvg />
          </div>
          <div className="relative z-10 max-w-xl">
            <h1 className="text-[26px] md:text-[32px] font-bold leading-tight mb-1" style={{ color: "var(--text-primary)" }}>
              Namaste, User! 👋
            </h1>
            <p className="text-[15px] md:text-[16px]" style={{ color: "var(--text-secondary)" }}>
              Let&apos;s continue your household visits.
            </p>
          </div>
        </section>

        {/* ── Start a New Visit (Soft Mint Voice Card) ──────────────────── */}
        <button
          onClick={() => router.push("/visit")}
          className="voice-card mb-6 w-full"
          aria-label="Start a new household visit"
        >
          <div className="flex items-center gap-4 md:gap-5">
            <div className="mic-orb shrink-0">
              <MicIcon size={26} />
            </div>
            <div className="flex-1 text-left min-w-0">
              <div className="font-bold text-[19px] md:text-[22px] leading-tight mb-0.5" style={{ color: "var(--text-primary)" }}>
                Start a New Visit
              </div>
              <div className="text-[14px]" style={{ color: "#4D6962" }}>
                Speak about a household visit
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 shadow-xs">
              <ArrowRightIcon />
            </div>
          </div>
        </button>

        {/* ── 3 Compact Horizontal Stat Cards ───────────────────────────── */}
        <div className="grid grid-cols-3 gap-3 md:gap-4 mb-7">
          <Link href="/households" style={{ textDecoration: "none" }}>
            <div
              className="rounded-2xl p-3.5 md:p-5 flex flex-col sm:flex-row items-center sm:items-center gap-2 sm:gap-4 card-hover cursor-pointer"
              style={{ background: "#E8F6EC", border: "1px solid #D5ECDC" }}
            >
              <div className="shrink-0">
                <HousePeopleIcon size={28} />
              </div>
              <div className="text-center sm:text-left">
                <div className="font-bold text-[24px] md:text-[28px] leading-none" style={{ color: "var(--text-primary)" }}>
                  {households.length}
                </div>
                <div className="text-[12px] md:text-[13px] font-medium mt-1" style={{ color: "var(--text-secondary)" }}>
                  Households
                </div>
              </div>
            </div>
          </Link>

          <Link href="/registers" style={{ textDecoration: "none" }}>
            <div
              className="rounded-2xl p-3.5 md:p-5 flex flex-col sm:flex-row items-center sm:items-center gap-2 sm:gap-4 card-hover cursor-pointer"
              style={{ background: "#EBF1F9", border: "1px solid #DCE5F2" }}
            >
              <div className="shrink-0">
                <CalIcon size={26} />
              </div>
              <div className="text-center sm:text-left">
                <div className="font-bold text-[24px] md:text-[28px] leading-none" style={{ color: "var(--text-primary)" }}>
                  {weekCount}
                </div>
                <div className="text-[12px] md:text-[13px] font-medium mt-1" style={{ color: "var(--text-secondary)" }}>
                  Visits this week
                </div>
              </div>
            </div>
          </Link>

          <Link href="/followups" style={{ textDecoration: "none" }}>
            <div
              className="rounded-2xl p-3.5 md:p-5 flex flex-col sm:flex-row items-center sm:items-center gap-2 sm:gap-4 card-hover cursor-pointer"
              style={{ background: "#FDF1E3", border: "1px solid #F6E2CC" }}
            >
              <div className="shrink-0">
                <CheckCircleIcon size={26} />
              </div>
              <div className="text-center sm:text-left">
                <div className="font-bold text-[24px] md:text-[28px] leading-none" style={{ color: "var(--text-primary)" }}>
                  {pendingCount}
                </div>
                <div className="text-[12px] md:text-[13px] font-medium mt-1" style={{ color: "var(--text-secondary)" }}>
                  Follow-ups pending
                </div>
              </div>
            </div>
          </Link>
        </div>

        {/* ── Two column layout: Today's Follow-ups + Recent Visits ──────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Today's Follow-ups */}
          <section className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-[17px]" style={{ color: "var(--text-primary)" }}>
                Today&apos;s Follow-ups
              </h2>
              <Link
                href="/followups"
                className="text-[13px] font-semibold flex items-center gap-1"
                style={{ color: "#2769B0", textDecoration: "none" }}
              >
                View All <ChevronRightIcon />
              </Link>
            </div>

            <div className="space-y-3">
              {todayFollowUps.length === 0 ? (
                <div className="rounded-xl border p-6 text-center" style={{ borderColor: "var(--border)", background: "var(--bg-base)" }}>
                  <p className="text-[14px] font-medium" style={{ color: "var(--text-secondary)" }}>
                    {q ? "No matching follow-ups." : "No pending follow-ups."}
                  </p>
                </div>
              ) : (
                todayFollowUps.map((fu) => {
                  const household = householdMap.get(fu.household_id);
                  const { label, cls } = getDueBadge(fu.due_date);
                  return (
                    <Link key={fu.id} href={`/households/${fu.household_id}`} style={{ textDecoration: "none" }} className="block">
                      <div
                        className="rounded-2xl border px-4 py-3 flex items-center gap-3 hover:border-teal-300 transition-colors"
                        style={{ borderColor: "var(--border)", background: "#fff" }}
                      >
                        <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: "#E5F5EE", color: "#176B62" }}>
                          <HousePeopleIcon size={18} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-[14px] truncate" style={{ color: "var(--text-primary)" }}>
                            {household?.name ?? "Unknown"}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5">
                            <span className="text-[12px] truncate" style={{ color: "var(--text-secondary)" }}>
                              {fu.title}
                            </span>
                            <span className={cls}>{label}</span>
                          </div>
                        </div>
                        <span style={{ color: "var(--text-muted)" }}>
                          <ChevronRightIcon />
                        </span>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </section>

          {/* Recent Visits */}
          <section className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-[17px]" style={{ color: "var(--text-primary)" }}>
                Recent Visits
              </h2>
              <Link
                href="/registers"
                className="text-[13px] font-semibold flex items-center gap-1"
                style={{ color: "#2769B0", textDecoration: "none" }}
              >
                View All <ChevronRightIcon />
              </Link>
            </div>

            <div className="space-y-3">
              {recentVisits.length === 0 ? (
                <div className="rounded-xl border p-6 text-center" style={{ borderColor: "var(--border)", background: "var(--bg-base)" }}>
                  <p className="text-[14px] font-medium mb-1" style={{ color: "var(--text-secondary)" }}>
                    {q ? "No matching visits." : "No visits recorded yet."}
                  </p>
                  {!q && (
                    <Link href="/visit" className="text-[13px] font-semibold" style={{ color: "var(--teal-800)", textDecoration: "none" }}>
                      Start your first visit →
                    </Link>
                  )}
                </div>
              ) : (
                recentVisits.map((rec) => {
                  const name = rec.values?.woman_name ?? rec.beneficiary_name ?? "Unknown";
                  const date = rec.values?.visit_date ?? rec.visit_date ?? rec.created_at.split("T")[0];
                  return (
                    <Link key={rec.id} href={`/registers/${rec.id}`} style={{ textDecoration: "none" }} className="block">
                      <div
                        className="rounded-2xl border px-4 py-3 flex items-center gap-3 hover:border-teal-300 transition-colors"
                        style={{ borderColor: "var(--border)", background: "#fff" }}
                      >
                        <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: "#E5F5EE", color: "#176B62" }}>
                          <HousePeopleIcon size={18} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-[14px] truncate flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
                            <span>{name}</span>
                            {rec.input_mode === "simulated" && (
                              <span className="badge badge-grey text-[10px]">Demo</span>
                            )}
                          </div>
                          <div className="text-[12px] mt-0.5" style={{ color: "var(--text-secondary)" }}>
                            {formatDisplayDate(date)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="badge badge-green">Completed</span>
                          <span style={{ color: "var(--text-muted)" }}>
                            <ChevronRightIcon />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Subtle Prototype Notice + Privacy & Delete Data */}
        <footer className="mt-8 text-center space-y-2">
          <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
            Prototype – synthetic demo data · Not an official government register · Stored locally on this device
          </p>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="inline-flex items-center justify-center min-h-[44px] px-4 text-[13px] font-semibold underline hover:opacity-80"
            style={{ color: "var(--teal-800)" }}
          >
            Privacy, Limitations &amp; Delete All Data
          </button>
        </footer>
      </main>

      <PrivacySheet
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        onDataDeleted={refreshData}
      />

      {langOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
      )}
    </AppShell>
  );
}
