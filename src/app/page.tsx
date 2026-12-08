/**
 * Home (/) – ASHA Saathi Dashboard.
 * Page header with the voice action, key figures, today's agenda, follow-ups and recent visits.
 * Localized (HI / EN / MR); responsive from 320px phones to wide laptops.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Mic,
  ShieldAlert,
  Users,
} from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { PrivacySheet } from "@/components/PrivacySheet";
import { listRecords } from "@/lib/storage";
import { listHouseholds } from "@/lib/households";
import { listFollowUps } from "@/lib/followups";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { addDaysISO, formatDisplayDate, todayISO } from "@/lib/dates";
import { buildDueList, countByBucket, type DueItem } from "@/lib/dueList";
import { bucketBadge, dueReason } from "@/lib/dueLabels";
import { getBackupStatus, getLastBackupAt } from "@/lib/backup";
import { avatarTone, initials } from "@/lib/avatarTone";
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
  if (dueDate === today) return { label: t.dashboard.dueToday, cls: "badge badge-orange" };
  if (dueDate === addDaysISO(today, 1)) return { label: t.dashboard.dueTomorrow, cls: "badge badge-amber" };
  return {
    label: `${t.dashboard.duePrefix} ${formatDisplayDate(dueDate)}`,
    cls: "badge badge-teal",
  };
}

function visitDateOf(r: VisitRecord): string {
  return r.values?.visit_date ?? r.visit_date ?? r.created_at.slice(0, 10);
}

function getThisWeekCount(records: VisitRecord[]): number {
  const cutoff = addDaysISO(todayISO(), -7);
  return records.filter((r) => visitDateOf(r) >= cutoff).length;
}

function NameAvatar({ name, size = 36 }: { name: string; size?: number }) {
  const tone = avatarTone(name);
  return (
    <div
      aria-hidden="true"
      className="rounded-full flex items-center justify-center font-semibold shrink-0"
      style={{ width: size, height: size, background: tone.bg, color: tone.fg, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </div>
  );
}

function SectionHead({ title, href, more }: { title: string; href: string; more: string }) {
  return (
    <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-3 border-b border-[#E3E7ED]">
      <h2 className="section-title truncate">{title}</h2>
      <Link href={href} className="link-more">
        {more}
        <ChevronRight size={15} aria-hidden="true" />
      </Link>
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const ui = t.ops.ui;
  const [records, setRecords] = useState<VisitRecord[]>([]);
  const [households, setHouseholds] = useState<HouseholdProfile[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpAction[]>([]);
  const [search, setSearch] = useState("");
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const [today, setToday] = useState("");

  function refreshData() {
    seedDemoDataIfNeeded();
    setRecords(listRecords());
    setHouseholds(listHouseholds());
    setFollowUps(listFollowUps());
    setLastBackupAt(getLastBackupAt());
  }

  useEffect(() => {
    refreshData();
    setHour(new Date().getHours());
    setToday(todayISO());
  }, []);

  const householdMap = new Map(households.map((h) => [h.id, h]));
  const q = search.trim().toLowerCase();

  const pendingFollowUps = followUps
    .filter((f) => f.status === "pending")
    .filter((f) => {
      if (!q) return true;
      const hName = (householdMap.get(f.household_id)?.name ?? "").toLowerCase();
      return hName.includes(q) || f.title.toLowerCase().includes(q);
    })
    .sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999"))
    .slice(0, 5);

  const recentVisits = records
    .filter((r) => {
      if (!q) return true;
      const name = (r.values?.woman_name ?? r.beneficiary_name ?? "").toLowerCase();
      return name.includes(q);
    })
    .slice(0, 5);

  const dueItems: DueItem[] = today ? buildDueList({ households, records, followUps, todayIso: today }) : [];
  const dueCounts = countByBucket(dueItems);
  const agenda = dueItems.filter((it) => it.bucket === "overdue" || it.bucket === "today").slice(0, 5);
  const dueNow = dueCounts.today + dueCounts.overdue;
  const doneToday = today ? records.filter((r) => visitDateOf(r) === today).length : 0;

  const weekCount = getThisWeekCount(records);
  const pendingCount = followUps.filter((f) => f.status === "pending").length;
  const newbornCount = followUps.filter((f) => f.status === "pending" && f.kind === "hbnc").length;
  const backupStatus = getBackupStatus(records, lastBackupAt);

  const greeting =
    hour === null ? "" : hour < 12 ? ui.greetMorning : hour < 17 ? ui.greetAfternoon : ui.greetEvening;

  const stats = [
    { href: "/households", value: households.length, label: t.dashboard.statHouseholds, icon: <Users size={17} /> },
    { href: "/registers", value: weekCount, label: t.dashboard.statVisitsWeek, icon: <Calendar size={17} /> },
    { href: "/followups", value: pendingCount, label: t.dashboard.statFollowups, icon: <CheckCircle2 size={17} /> },
  ];

  return (
    <AppShell>
      <TopBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: t.nav.searchPlaceholder,
        }}
      />

      <main className="page-content space-y-6">
        {/* Page header */}
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="min-w-0">
            <p className="page-meta min-h-[20px]">
              {today ? formatDisplayDate(today) : " "}
              {newbornCount > 0 && <span> · HBNC {newbornCount}</span>}
            </p>
            <h1 className="page-title mt-0.5 min-h-[34px]">{greeting || " "}</h1>
            <p className="text-[15px] text-[#5B6576] mt-1 min-h-[22px]">
              {!today ? " " : dueNow > 0 ? ui.heroDue(dueNow) : ui.heroAllClear}
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push("/visit")}
            className="btn-accent w-full sm:w-auto shrink-0"
          >
            <Mic size={18} strokeWidth={2.2} aria-hidden="true" />
            {ui.heroSpeak}
          </button>
        </header>

        {backupStatus.remind && (
          <div className="card p-4 flex flex-col min-[480px]:flex-row min-[480px]:items-center gap-3 !border-[#F1D4A8] !bg-[#FFFAF2]">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <ShieldAlert size={20} className="text-[#B8621B] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <div className="font-semibold text-[15px] text-[#101828]">{t.ops.backup.reminderTitle}</div>
                <div className="text-[13.5px] text-[#4A5566]">
                  {t.ops.backup.reminderBody(backupStatus.unbackedCount)}
                </div>
              </div>
            </div>
            <Link
              href="/data"
              className="btn-secondary text-[14px] w-full min-[480px]:w-auto shrink-0"
              style={{ textDecoration: "none" }}
            >
              {t.ops.backup.reminderBtn}
            </Link>
          </div>
        )}

        {/* Key figures */}
        <section aria-label={ui.overviewTitle} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Link href="/due" style={{ textDecoration: "none" }} className="stat-tile card-hover min-w-0 flex flex-col">
            <span className="stat-label truncate">{ui.progressCaption}</span>
            <span className="stat-value mt-2">
              {doneToday}
              <span className="text-[16px] font-semibold text-[#8A94A3]"> / {doneToday + dueNow}</span>
            </span>
            <span className="mt-3 h-1.5 rounded-full bg-[#ECEEF2] overflow-hidden" aria-hidden="true">
              <span
                className="block h-full rounded-full bg-[#1B3B6F] transition-[width] duration-500"
                style={{
                  width: `${doneToday + dueNow > 0 ? Math.round((doneToday / (doneToday + dueNow)) * 100) : 0}%`,
                }}
              />
            </span>
          </Link>
          {stats.map((s) => (
            <Link
              key={s.href + s.label}
              href={s.href}
              style={{ textDecoration: "none" }}
              className="stat-tile card-hover min-w-0 flex flex-col"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="stat-label truncate">{s.label}</span>
                <span className="text-[#8A94A3] shrink-0">{s.icon}</span>
              </span>
              <span className="stat-value mt-2">{s.value}</span>
            </Link>
          ))}
        </section>

        {/* Agenda + follow-ups */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="card lg:col-span-7 min-w-0 overflow-hidden">
            <SectionHead title={ui.agendaTitle} href="/due" more={t.dashboard.viewAll} />
            <div className="p-2">
              {!today ? (
                <div className="space-y-2 p-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="skeleton h-12 w-full" />
                  ))}
                </div>
              ) : agenda.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-10 gap-2">
                  <CheckCircle2 size={22} className="text-[#8A94A3]" aria-hidden="true" />
                  <p className="text-[14px] text-[#5B6576]">{ui.agendaEmpty}</p>
                </div>
              ) : (
                <ol>
                  {agenda.map((it) => {
                    const b = bucketBadge(it.bucket, t);
                    return (
                      <li key={it.key}>
                        <Link href={householdHref(it.household_id)} className="list-row">
                          <NameAvatar name={it.household_name} />
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-[14.5px] text-[#101828] truncate">{it.household_name}</div>
                            <div className="text-[13px] text-[#5B6576] truncate">
                              {dueReason(it, t)}
                              {it.village ? ` · ${it.village}` : ""}
                            </div>
                          </div>
                          <span className={`${b.cls} shrink-0`}>{b.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </section>

          <section className="card lg:col-span-5 min-w-0 overflow-hidden">
            <SectionHead title={t.dashboard.todayFollowups} href="/followups" more={t.dashboard.viewAll} />
            <div className="p-2">
              {pendingFollowUps.length === 0 ? (
                <p className="text-[14px] text-[#5B6576] text-center py-10">
                  {q ? t.dashboard.noMatchingFollowups : t.dashboard.noFollowups}
                </p>
              ) : (
                pendingFollowUps.map((fu) => {
                  const name = householdMap.get(fu.household_id)?.name ?? "—";
                  const { label, cls } = getDueBadge(fu.due_date, t);
                  return (
                    <Link key={fu.id} href={householdHref(fu.household_id)} className="list-row">
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-[14.5px] text-[#101828] truncate">{name}</div>
                        <div className="text-[13px] text-[#5B6576] truncate">{fu.title}</div>
                      </div>
                      <span className={`${cls} shrink-0`}>{label}</span>
                    </Link>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Recent visits */}
        <section className="card min-w-0 overflow-hidden">
          <SectionHead title={t.dashboard.recentVisits} href="/registers" more={t.dashboard.viewAll} />
          <div className="p-2">
            {recentVisits.length === 0 ? (
              <div className="text-center py-10 space-y-1.5">
                <p className="text-[14px] text-[#5B6576]">
                  {q ? t.dashboard.noMatchingVisits : t.dashboard.noVisits}
                </p>
                {!q && (
                  <Link href="/visit" className="link-more">
                    {t.dashboard.startFirstVisit}
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-2">
                {recentVisits.map((rec) => {
                  const name = rec.values?.woman_name ?? rec.beneficiary_name ?? "—";
                  return (
                    <Link key={rec.id} href={recordHref(rec.id)} className="list-row">
                      <NameAvatar name={name} />
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-[14.5px] text-[#101828] truncate">{name}</div>
                        <div className="text-[13px] text-[#5B6576] tabular">{formatDisplayDate(visitDateOf(rec))}</div>
                      </div>
                      {rec.input_mode === "simulated" && (
                        <span className="badge badge-grey shrink-0">{t.dashboard.demoBadge}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Footer */}
        <footer className="pt-3 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-[#E3E7ED]">
          <p className="text-[12.5px] text-[#5B6576] max-w-xl">{t.dashboard.footerNote}</p>
          <div className="flex flex-wrap gap-x-1 -ml-3 sm:ml-0">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="inline-flex items-center min-h-[44px] px-3 text-[13px] font-semibold text-[#1B3B6F] hover:underline underline-offset-2"
            >
              {t.dashboard.privacyDeleteBtn}
            </button>
            <Link
              href="/data"
              className="inline-flex items-center min-h-[44px] px-3 text-[13px] font-semibold text-[#1B3B6F] hover:underline underline-offset-2"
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
