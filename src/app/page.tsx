/**
 * Home (/) – ASHA Saathi Dashboard.
 * "Today" hero with voice orb + progress ring, agenda timeline, stat tiles, follow-ups and recent visits.
 * Localized (HI / EN / MR); responsive from 320px phones to wide laptops.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Baby,
  Calendar,
  CalendarDays,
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

function NameAvatar({ name, size = 40 }: { name: string; size?: number }) {
  const tone = avatarTone(name);
  return (
    <div
      aria-hidden="true"
      className="rounded-full flex items-center justify-center font-extrabold shrink-0"
      style={{ width: size, height: size, background: tone.bg, color: tone.fg, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </div>
  );
}

function ProgressRing({ done, total, caption }: { done: number; total: number; caption: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const pct = total > 0 ? Math.min(done / total, 1) : 0;
  return (
    <div className="flex flex-col items-center shrink-0">
      <div className="relative w-[72px] h-[72px] sm:w-[96px] sm:h-[96px]">
        <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle cx="42" cy="42" r={r} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="8" />
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke="url(#ring-grad)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct)}
            style={{ transition: "stroke-dashoffset 0.8s ease" }}
          />
          <defs>
            <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F9C56A" />
              <stop offset="100%" stopColor="#5ECFB7" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[18px] sm:text-[24px] font-extrabold leading-none tracking-tight">
            {done}
            <span className="text-white/55 text-[12px] sm:text-[15px]">/{total}</span>
          </span>
        </div>
      </div>
      <span className="text-[11.5px] font-semibold text-white/70 mt-1">{caption}</span>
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
    { href: "/households", value: households.length, label: t.dashboard.statHouseholds, icon: <Users size={20} />, bg: "#D4F4ED", fg: "#0D5A51", glow: "rgba(52,184,153,0.14)" },
    { href: "/registers", value: weekCount, label: t.dashboard.statVisitsWeek, icon: <Calendar size={20} />, bg: "#E5EFF8", fg: "#2D5F8C", glow: "rgba(62,124,177,0.12)" },
    { href: "/followups", value: pendingCount, label: t.dashboard.statFollowups, icon: <CheckCircle2 size={20} />, bg: "#FDEFD9", fg: "#8A4E05", glow: "rgba(242,163,58,0.16)" },
    { href: "/due", value: dueCounts.week + dueNow, label: t.ops.due.bucketWeek, icon: <CalendarDays size={20} />, bg: "#EEE8F6", fg: "#5E4389", glow: "rgba(123,94,167,0.12)" },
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

      <main className="page-content space-y-5 sm:space-y-6">
        {backupStatus.remind && (
          <div className="card p-4 flex flex-col min-[480px]:flex-row min-[480px]:items-center gap-3 !border-[#F3C892] !bg-[#FFF8EC] animate-fade-in">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="icon-chip bg-[#FDEFD9] text-[#B8621B]">
                <ShieldAlert size={20} />
              </div>
              <div className="min-w-0">
                <div className="font-extrabold text-[15px] text-[#10231F]">{t.ops.backup.reminderTitle}</div>
                <div className="text-[13px] text-[#4B5C57]">
                  {t.ops.backup.reminderBody(backupStatus.unbackedCount)}
                </div>
              </div>
            </div>
            <Link href="/data" className="shrink-0">
              <span className="btn-accent text-[14px] w-full min-[480px]:w-auto">{t.ops.backup.reminderBtn}</span>
            </Link>
          </div>
        )}

        {/* Hero + agenda */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="hero lg:col-span-7 xl:col-span-8 p-5 sm:p-7 flex flex-col justify-between gap-6 min-h-[260px] animate-fade-in">
            <div className="flex items-start justify-between gap-3">
            <div className="space-y-3 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {today ? (
                  <span className="hero-chip">
                    <CalendarDays size={13} aria-hidden="true" />
                    {formatDisplayDate(today)}
                  </span>
                ) : (
                  <span className="hero-chip opacity-0" aria-hidden="true">&nbsp;</span>
                )}
                {newbornCount > 0 && (
                  <span className="hero-chip">
                    <Baby size={13} aria-hidden="true" />
                    HBNC · {newbornCount}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <h1 className="text-[28px] min-[400px]:text-[32px] sm:text-[40px] font-extrabold leading-[1.05] tracking-[-0.03em]">
                  {greeting || " "}
                  {greeting && <span className="text-[#F9C56A]">.</span>}
                </h1>
                <p className="mt-2 text-[15px] sm:text-[17px] text-white/80 font-medium">
                  {!today ? " " : dueNow > 0 ? ui.heroDue(dueNow) : ui.heroAllClear}
                </p>
              </div>
            </div>
            <ProgressRing done={doneToday} total={doneToday + dueNow} caption={ui.progressCaption} />
            </div>

            <div className="rounded-[22px] bg-white/[0.07] border border-white/10 p-3 sm:p-4 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => router.push("/visit")}
                className="flex items-center gap-4 text-left group min-w-0 w-full"
                aria-label={ui.heroSpeak}
              >
                <span className="voice-orb !w-[68px] !h-[68px] sm:!w-[84px] sm:!h-[84px]">
                  <Mic size={30} strokeWidth={2.2} />
                </span>
                <span className="min-w-0">
                  <span className="block font-extrabold text-[17px] sm:text-[19px] leading-tight group-hover:underline underline-offset-4">
                    {ui.heroSpeak}
                  </span>
                  <span className="block text-[13px] sm:text-[14px] text-white/70 mt-0.5">{ui.heroSpeakSub}</span>
                </span>
              </button>
            </div>
          </section>

          {/* Agenda timeline */}
          <section className="card lg:col-span-5 xl:col-span-4 p-5 sm:p-6 flex flex-col min-w-0 animate-fade-in">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="min-w-0">
                <p className="eyebrow">{ui.todayLabel}</p>
                <h2 className="section-title truncate">{ui.agendaTitle}</h2>
              </div>
              <Link
                href="/due"
                className="text-[13px] font-bold inline-flex items-center gap-1 text-[#176B62] shrink-0"
                style={{ textDecoration: "none" }}
              >
                {t.dashboard.viewAll}
                <ChevronRight size={15} />
              </Link>
            </div>

            {!today ? (
              <div className="space-y-3 flex-1">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-12 w-full" />
                ))}
              </div>
            ) : agenda.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6 gap-2">
                <div className="icon-chip bg-[#D4F4ED] text-[#0D5A51]">
                  <CheckCircle2 size={20} />
                </div>
                <p className="text-[14px] text-[#71817B]">{ui.agendaEmpty}</p>
              </div>
            ) : (
              <ol className="space-y-3.5 flex-1">
                {agenda.map((it) => {
                  const b = bucketBadge(it.bucket, t);
                  return (
                    <li
                      key={it.key}
                      className="agenda-item"
                      style={{ ["--dot" as string]: b.dot } as React.CSSProperties}
                    >
                      <span className="agenda-dot" aria-hidden="true" />
                      <Link
                        href={householdHref(it.household_id)}
                        style={{ textDecoration: "none" }}
                        className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-[#F6F3EC] transition-colors min-w-0"
                      >
                        <NameAvatar name={it.household_name} size={36} />
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-[14px] text-[#10231F] truncate">{it.household_name}</div>
                          <div className="text-[12.5px] text-[#71817B] truncate">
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
          </section>
        </div>

        {/* Stat tiles */}
        <section aria-label={ui.overviewTitle} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {stats.map((s) => (
            <Link key={s.href + s.label} href={s.href} style={{ textDecoration: "none" }} className="min-w-0">
              <div
                className="stat-tile card-hover h-full flex flex-col gap-3 min-w-0"
                style={{ ["--tile-glow" as string]: s.glow } as React.CSSProperties}
              >
                <div className="icon-chip" style={{ background: s.bg, color: s.fg }}>
                  {s.icon}
                </div>
                <div className="min-w-0">
                  <div className="stat-value">{s.value}</div>
                  <div className="text-[12.5px] font-semibold mt-1.5 text-[#71817B] truncate">{s.label}</div>
                </div>
              </div>
            </Link>
          ))}
        </section>

        {/* Follow-ups + Recent visits */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section className="card p-5 sm:p-6 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="section-title truncate">{t.dashboard.todayFollowups}</h2>
              <Link
                href="/followups"
                className="text-[13px] font-bold inline-flex items-center gap-1 text-[#176B62] shrink-0"
                style={{ textDecoration: "none" }}
              >
                <span>{t.dashboard.viewAll}</span>
                <ChevronRight size={15} />
              </Link>
            </div>

            <div className="space-y-1">
              {pendingFollowUps.length === 0 ? (
                <div className="rounded-2xl bg-[#F6F3EC] p-6 text-center">
                  <p className="text-[14px] text-[#71817B]">
                    {q ? t.dashboard.noMatchingFollowups : t.dashboard.noFollowups}
                  </p>
                </div>
              ) : (
                pendingFollowUps.map((fu) => {
                  const name = householdMap.get(fu.household_id)?.name ?? "—";
                  const { label, cls } = getDueBadge(fu.due_date, t);
                  return (
                    <Link
                      key={fu.id}
                      href={householdHref(fu.household_id)}
                      style={{ textDecoration: "none" }}
                      className="flex items-center gap-3 rounded-2xl px-2.5 py-2.5 hover:bg-[#F6F3EC] transition-colors min-w-0"
                    >
                      <NameAvatar name={name} />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-[14px] text-[#10231F] truncate">{name}</div>
                        <div className="text-[12.5px] text-[#71817B] truncate">{fu.title}</div>
                      </div>
                      <span className={`${cls} shrink-0`}>{label}</span>
                    </Link>
                  );
                })
              )}
            </div>
          </section>

          <section className="card p-5 sm:p-6 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="section-title truncate">{t.dashboard.recentVisits}</h2>
              <Link
                href="/registers"
                className="text-[13px] font-bold inline-flex items-center gap-1 text-[#176B62] shrink-0"
                style={{ textDecoration: "none" }}
              >
                <span>{t.dashboard.viewAll}</span>
                <ChevronRight size={15} />
              </Link>
            </div>

            <div className="space-y-1">
              {recentVisits.length === 0 ? (
                <div className="rounded-2xl bg-[#F6F3EC] p-6 text-center space-y-1.5">
                  <p className="text-[14px] text-[#71817B]">
                    {q ? t.dashboard.noMatchingVisits : t.dashboard.noVisits}
                  </p>
                  {!q && (
                    <Link
                      href="/visit"
                      className="text-[13px] font-bold text-[#176B62] inline-block"
                      style={{ textDecoration: "none" }}
                    >
                      {t.dashboard.startFirstVisit}
                    </Link>
                  )}
                </div>
              ) : (
                recentVisits.map((rec) => {
                  const name = rec.values?.woman_name ?? rec.beneficiary_name ?? "—";
                  return (
                    <Link
                      key={rec.id}
                      href={recordHref(rec.id)}
                      style={{ textDecoration: "none" }}
                      className="flex items-center gap-3 rounded-2xl px-2.5 py-2.5 hover:bg-[#F6F3EC] transition-colors min-w-0"
                    >
                      <NameAvatar name={name} />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-[14px] text-[#10231F] truncate flex items-center gap-2">
                          <span className="truncate">{name}</span>
                          {rec.input_mode === "simulated" && (
                            <span className="badge badge-grey text-[10px] shrink-0">{t.dashboard.demoBadge}</span>
                          )}
                        </div>
                        <div className="text-[12.5px] text-[#71817B]">{formatDisplayDate(visitDateOf(rec))}</div>
                      </div>
                      <span className="badge badge-green shrink-0">{t.dashboard.completedBadge}</span>
                    </Link>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="pt-2 pb-4 text-center space-y-1">
          <p className="text-[12px] text-[#71817B] max-w-xl mx-auto">{t.dashboard.footerNote}</p>
          <div className="flex flex-wrap justify-center gap-x-2">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="inline-flex items-center justify-center min-h-[44px] px-3 text-[13px] font-bold underline underline-offset-2 text-[#176B62] hover:opacity-80"
            >
              {t.dashboard.privacyDeleteBtn}
            </button>
            <Link
              href="/data"
              className="inline-flex items-center justify-center min-h-[44px] px-3 text-[13px] font-bold underline underline-offset-2 text-[#176B62] hover:opacity-80"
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
