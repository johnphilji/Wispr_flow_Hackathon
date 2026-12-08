/**
 * Home (/) – ASHA Saathi Dashboard.
 * Clean, human-crafted, localized (HI / EN / MR), mobile-safe from 320px+.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  ShieldAlert,
  Mic,
  User,
  Users,
} from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { PrivacySheet } from "@/components/PrivacySheet";
import { listRecords } from "@/lib/storage";
import { listHouseholds } from "@/lib/households";
import { listFollowUps } from "@/lib/followups";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { addDaysISO, formatDisplayDate, todayISO } from "@/lib/dates";
import { buildDueList, countByBucket } from "@/lib/dueList";
import { getBackupStatus, getLastBackupAt } from "@/lib/backup";
import type { FollowUpAction, VisitRecord, HouseholdProfile } from "@/lib/types";
import { getTranslations, useAppLang, type Translations } from "@/lib/i18n";
import { householdHref, recordHref } from "@/lib/routes";

function getDueBadge(
  dueDate: string | undefined,
  t: Translations
): { label: string; cls: string } {
  if (!dueDate) return { label: t.dashboard.noDate, cls: "badge badge-grey" };
  const today = todayISO();
  if (dueDate < today) return { label: t.dashboard.overdue, cls: "badge badge-red" };
  if (dueDate === today) return { label: t.dashboard.dueToday, cls: "badge badge-red" };
  if (dueDate === addDaysISO(today, 1)) return { label: t.dashboard.dueTomorrow, cls: "badge badge-amber" };
  return {
    label: `${t.dashboard.duePrefix} ${formatDisplayDate(dueDate)}`,
    cls: "badge badge-teal",
  };
}

function getThisWeekCount(records: VisitRecord[]): number {
  const now = new Date();
  const cutoff = addDaysISO(todayISO(now), -7);
  return records.filter((r) => {
    const d = r.values?.visit_date ?? r.visit_date ?? r.created_at;
    return d && d >= cutoff;
  }).length;
}

export default function HomePage() {
  const router = useRouter();
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [records, setRecords] = useState<VisitRecord[]>([]);
  const [households, setHouseholds] = useState<HouseholdProfile[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpAction[]>([]);
  const [search, setSearch] = useState("");
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);

  function refreshData() {
    seedDemoDataIfNeeded();
    setRecords(listRecords());
    setHouseholds(listHouseholds());
    setFollowUps(listFollowUps());
    setLastBackupAt(getLastBackupAt());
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
  const dueCounts = countByBucket(
    buildDueList({ households, records, followUps, todayIso: todayISO() })
  );
  const backupStatus = getBackupStatus(records, lastBackupAt);
  const pendingCount = followUps.filter((f) => f.status === "pending").length;

  return (
    <AppShell>
      <TopBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: t.nav.searchPlaceholder,
        }}
      />

      <main className="page-content space-y-5">
        {/* Welcome */}
        <section className="pt-1">
          <h1 className="text-[24px] sm:text-[28px] font-bold leading-tight text-[#243431]">
            {t.dashboard.welcome}
          </h1>
          <p className="text-[14px] sm:text-[15px] mt-1 text-[#71817B]">
            {t.dashboard.subtitle}
          </p>
        </section>

        {/* Primary Voice CTA */}
        <button
          type="button"
          onClick={() => router.push("/visit")}
          className="voice-card"
          aria-label={t.dashboard.startTitle}
        >
          <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
            <div className="mic-orb">
              <Mic size={24} strokeWidth={2.2} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-[17px] sm:text-[20px] leading-snug text-white">
                {t.dashboard.startTitle}
              </div>
              <div className="text-[13px] sm:text-[14px] text-white/80 mt-0.5 leading-snug">
                {t.dashboard.startSubtitle}
              </div>
            </div>
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white text-[#176B62] flex items-center justify-center shrink-0">
              <ArrowRight size={18} strokeWidth={2.4} />
            </div>
          </div>
        </button>

        {/* Today's due list */}
        <Link href="/due" style={{ textDecoration: "none" }} className="block">
          <div className="card card-hover p-4 flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#FDF2E6] text-[#B8621B] flex items-center justify-center shrink-0">
              <ClipboardList size={22} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-[16px] text-[#243431] truncate">{t.ops.navDueList}</div>
              <div className="text-[13px] text-[#71817B]">
                {t.ops.due.dashboardCard(dueCounts.today, dueCounts.overdue)}
              </div>
            </div>
            <span className="hidden min-[420px]:inline text-[13px] font-semibold text-[#176B62] shrink-0">
              {t.ops.due.dashboardCta}
            </span>
            <ChevronRight size={18} className="text-[#9CACA6] shrink-0" />
          </div>
        </Link>

        {backupStatus.remind && (
          <div className="card p-4 flex flex-col min-[420px]:flex-row min-[420px]:items-center gap-3 border-[#F3C892] bg-[#FFF8EC]">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <ShieldAlert size={20} className="text-[#B8621B] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="font-bold text-[15px] text-[#243431]">{t.ops.backup.reminderTitle}</div>
                <div className="text-[13px] text-[#4B5C57]">
                  {t.ops.backup.reminderBody(backupStatus.unbackedCount)}
                </div>
              </div>
            </div>
            <Link href="/data" className="shrink-0">
              <span className="btn-primary text-[14px] w-full min-[420px]:w-auto min-h-[44px]">
                {t.ops.backup.reminderBtn}
              </span>
            </Link>
          </div>
        )}

        {/* 3 Compact Stat Cards */}
        <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-3">
          <Link href="/households" style={{ textDecoration: "none" }} className="min-w-0">
            <div className="card card-hover p-3.5 sm:p-4 flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#EAF4F0] text-[#176B62] flex items-center justify-center shrink-0">
                <Users size={20} />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-[22px] sm:text-[24px] leading-none text-[#243431]">
                  {households.length}
                </div>
                <div className="text-[12px] font-medium mt-1 text-[#71817B] truncate">
                  {t.dashboard.statHouseholds}
                </div>
              </div>
            </div>
          </Link>

          <Link href="/registers" style={{ textDecoration: "none" }} className="min-w-0">
            <div className="card card-hover p-3.5 sm:p-4 flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#EEF2F7] text-[#35639A] flex items-center justify-center shrink-0">
                <Calendar size={20} />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-[22px] sm:text-[24px] leading-none text-[#243431]">
                  {weekCount}
                </div>
                <div className="text-[12px] font-medium mt-1 text-[#71817B] truncate">
                  {t.dashboard.statVisitsWeek}
                </div>
              </div>
            </div>
          </Link>

          <Link href="/followups" style={{ textDecoration: "none" }} className="min-w-0">
            <div className="card card-hover p-3.5 sm:p-4 flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FDF2E6] text-[#B8621B] flex items-center justify-center shrink-0">
                <CheckCircle2 size={20} />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-[22px] sm:text-[24px] leading-none text-[#243431]">
                  {pendingCount}
                </div>
                <div className="text-[12px] font-medium mt-1 text-[#71817B] truncate">
                  {t.dashboard.statFollowups}
                </div>
              </div>
            </div>
          </Link>
        </div>

        {/* Two-column lists: Today's Follow-ups + Recent Visits */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="card p-4 sm:p-5 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h2 className="font-bold text-[16px] text-[#243431] truncate">
                {t.dashboard.todayFollowups}
              </h2>
              <Link
                href="/followups"
                className="text-[13px] font-semibold inline-flex items-center gap-1 text-[#176B62] shrink-0"
                style={{ textDecoration: "none" }}
              >
                <span>{t.dashboard.viewAll}</span>
                <ChevronRight size={15} />
              </Link>
            </div>

            <div className="space-y-2.5">
              {todayFollowUps.length === 0 ? (
                <div className="rounded-xl border border-[#E8EAE6] bg-[#FAFAF5] p-5 text-center">
                  <p className="text-[14px] text-[#71817B]">
                    {q ? t.dashboard.noMatchingFollowups : t.dashboard.noFollowups}
                  </p>
                </div>
              ) : (
                todayFollowUps.map((fu) => {
                  const household = householdMap.get(fu.household_id);
                  const { label, cls } = getDueBadge(fu.due_date, t);
                  return (
                    <Link
                      key={fu.id}
                      href={householdHref(fu.household_id)}
                      style={{ textDecoration: "none" }}
                      className="block"
                    >
                      <div className="rounded-xl border border-[#E8EAE6] bg-white px-3.5 py-3 flex items-center gap-3 hover:border-[#269B83] transition-colors min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#EAF4F0] text-[#176B62] flex items-center justify-center shrink-0">
                          <User size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-[14px] text-[#243431] truncate">
                            {household?.name ?? "—"}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="text-[12px] text-[#71817B] truncate max-w-full">
                              {fu.title}
                            </span>
                            <span className={cls}>{label}</span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-[#9CACA6] shrink-0" />
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </section>

          <section className="card p-4 sm:p-5 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h2 className="font-bold text-[16px] text-[#243431] truncate">
                {t.dashboard.recentVisits}
              </h2>
              <Link
                href="/registers"
                className="text-[13px] font-semibold inline-flex items-center gap-1 text-[#176B62] shrink-0"
                style={{ textDecoration: "none" }}
              >
                <span>{t.dashboard.viewAll}</span>
                <ChevronRight size={15} />
              </Link>
            </div>

            <div className="space-y-2.5">
              {recentVisits.length === 0 ? (
                <div className="rounded-xl border border-[#E8EAE6] bg-[#FAFAF5] p-5 text-center space-y-1.5">
                  <p className="text-[14px] text-[#71817B]">
                    {q ? t.dashboard.noMatchingVisits : t.dashboard.noVisits}
                  </p>
                  {!q && (
                    <Link
                      href="/visit"
                      className="text-[13px] font-semibold text-[#176B62] inline-block"
                      style={{ textDecoration: "none" }}
                    >
                      {t.dashboard.startFirstVisit}
                    </Link>
                  )}
                </div>
              ) : (
                recentVisits.map((rec) => {
                  const name = rec.values?.woman_name ?? rec.beneficiary_name ?? "—";
                  const date =
                    rec.values?.visit_date ??
                    rec.visit_date ??
                    rec.created_at.split("T")[0];
                  return (
                    <Link
                      key={rec.id}
                      href={recordHref(rec.id)}
                      style={{ textDecoration: "none" }}
                      className="block"
                    >
                      <div className="rounded-xl border border-[#E8EAE6] bg-white px-3.5 py-3 flex items-center gap-3 hover:border-[#269B83] transition-colors min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#EAF4F0] text-[#176B62] flex items-center justify-center shrink-0">
                          <User size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-[14px] text-[#243431] truncate flex items-center gap-2">
                            <span className="truncate">{name}</span>
                            {rec.input_mode === "simulated" && (
                              <span className="badge badge-grey text-[10px] shrink-0">
                                {t.dashboard.demoBadge}
                              </span>
                            )}
                          </div>
                          <div className="text-[12px] text-[#71817B] mt-0.5">
                            {formatDisplayDate(date)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="badge badge-green">
                            {t.dashboard.completedBadge}
                          </span>
                          <ChevronRight size={16} className="text-[#9CACA6]" />
                        </div>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="pt-2 pb-4 text-center space-y-1.5">
          <p className="text-[12px] text-[#71817B]">
            {t.dashboard.footerNote}
          </p>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="inline-flex items-center justify-center min-h-[44px] px-4 text-[13px] font-semibold underline text-[#176B62] hover:opacity-80"
          >
            {t.dashboard.privacyDeleteBtn}
          </button>
          <div>
            <Link
              href="/data"
              className="inline-flex items-center justify-center min-h-[44px] px-4 text-[13px] font-semibold underline text-[#176B62] hover:opacity-80"
            >
              {t.ops.backup.title}
            </Link>
          </div>
        </footer>
      </main>

      <PrivacySheet
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        onDataDeleted={refreshData}
      />
    </AppShell>
  );
}
