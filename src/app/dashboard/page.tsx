/**
 * Dashboard (/dashboard) – the main workspace after logging in from the landing page (/).
 * Clean editorial Today panel matching the home page design language, agenda, key figures,
 * follow-ups and recent visits.
 * Localized (HI / EN / MR); Light & Dark mode ready; responsive from 320px phones to laptops.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Mic,
  ShieldAlert,
  Users,
} from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { PrivacySheet } from "@/components/PrivacySheet";
import { Ribbon } from "@/components/Ribbon";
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
    <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-3 border-b border-line">
      <h2 className="section-title truncate">{title}</h2>
      <Link href={href} className="link-more">
        {more}
        <ChevronRight size={15} aria-hidden="true" />
      </Link>
    </div>
  );
}

export default function DashboardPage() {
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

  const [greetHead, ...greetRest] = greeting.split(" ");
  const greetTail = greetRest.join(" ");

  const stats = [
    { href: "/households", value: households.length, label: t.dashboard.statHouseholds, icon: <Users size={17} /> },
    { href: "/registers", value: weekCount, label: t.dashboard.statVisitsWeek, icon: <Calendar size={17} /> },
    { href: "/followups", value: pendingCount, label: t.dashboard.statFollowups, icon: <CheckCircle2 size={17} /> },
    { href: "/due", value: dueCounts.overdue, label: t.ops.due.bucketOverdue, icon: <AlertCircle size={17} /> },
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
        {backupStatus.remind && (
          <div className="card p-4 flex flex-col min-[480px]:flex-row min-[480px]:items-center gap-3 !border-[var(--amber-dk)]/30 !bg-[var(--amber-soft)]">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <ShieldAlert size={20} className="text-[var(--amber-dk)] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <div className="font-semibold text-[15px] text-ink">{t.ops.backup.reminderTitle}</div>
                <div className="text-[13.5px] text-ink-soft">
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

        {/* Today panel + agenda (matches / hero ribbon & editorial display scale in Light + Dark) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section
            className="hero lg:col-span-7 p-5 sm:p-8 min-h-[340px] sm:min-h-[400px] flex min-w-0"
            aria-label={ui.todayLabel}
          >
            <Ribbon />
            <div className="relative z-10 flex flex-col justify-between gap-7 min-w-0 w-full">
              <p className="label-caps min-h-[18px]">
                {ui.todayLabel}
                {today && (
                  <>
                    <span className="sep">/</span>
                    {formatDisplayDate(today)}
                  </>
                )}
                {newbornCount > 0 && (
                  <>
                    <span className="sep">/</span>HBNC {newbornCount}
                  </>
                )}
              </p>

              <div className="min-w-0">
                <h1 className="display text-[44px] min-[400px]:text-[54px] sm:text-[68px] xl:text-[78px] text-ink min-h-[0.9em] break-words">
                  {greetHead}
                  {greetTail && (
                    <>
                      <br />
                      <span className="text-ink-soft">{greetTail}</span>
                    </>
                  )}
                </h1>
                <p className="mt-4 text-[15px] sm:text-[16.5px] text-ink-soft min-h-[24px] max-w-sm leading-relaxed">
                  {!today ? " " : dueNow > 0 ? ui.heroDue(dueNow) : ui.heroAllClear}
                </p>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
                <button type="button" onClick={() => router.push("/visit")} className="btn-accent !min-h-[48px]">
                  <Mic size={18} strokeWidth={2.2} aria-hidden="true" />
                  {ui.heroSpeak}
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
                <div className="flex gap-7">
                  <div className="hero-stat">
                    <strong className="tabular">
                      {doneToday}
                      <span className="text-ink-faint text-[26px]">/{doneToday + dueNow}</span>
                    </strong>
                    <span>{ui.progressCaption}</span>
                  </div>
                  <div className="hero-stat">
                    <strong className="tabular">{dueCounts.week + dueNow}</strong>
                    <span>{t.ops.due.bucketWeek}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="card lg:col-span-5 min-w-0 overflow-hidden flex flex-col">
            <SectionHead title={ui.agendaTitle} href="/due" more={t.dashboard.viewAll} />
            <div className="p-2 flex-1">
              {!today ? (
                <div className="space-y-2 p-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="skeleton h-12 w-full" />
                  ))}
                </div>
              ) : agenda.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-10 gap-2">
                  <CheckCircle2 size={22} className="text-ink-faint" aria-hidden="true" />
                  <p className="text-[14px] text-ink-soft">{ui.agendaEmpty}</p>
                </div>
              ) : (
                <ol>
                  {agenda.map((it, i) => {
                    const b = bucketBadge(it.bucket, t);
                    return (
                      <li key={it.key}>
                        <Link href={householdHref(it.household_id)} className="list-row">
                          <span className="w-6 text-[13px] font-semibold text-ink-faint tabular shrink-0">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <NameAvatar name={it.household_name} />
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-[14.5px] text-ink truncate">{it.household_name}</div>
                            <div className="text-[13px] text-ink-soft truncate">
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
        </div>

        {/* Key figures */}
        <section aria-label={ui.overviewTitle} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {stats.map((s) => (
            <Link
              key={s.href + s.label}
              href={s.href}
              style={{ textDecoration: "none" }}
              className="stat-tile card-hover min-w-0 flex flex-col"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="stat-label truncate">{s.label}</span>
                <span className="text-ink-faint shrink-0">{s.icon}</span>
              </span>
              <span className="stat-value mt-3">{s.value}</span>
            </Link>
          ))}
        </section>

        {/* Follow-ups + recent visits */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="card min-w-0 overflow-hidden">
            <SectionHead title={t.dashboard.todayFollowups} href="/followups" more={t.dashboard.viewAll} />
            <div className="p-2">
              {pendingFollowUps.length === 0 ? (
                <p className="text-[14px] text-ink-soft text-center py-10">
                  {q ? t.dashboard.noMatchingFollowups : t.dashboard.noFollowups}
                </p>
              ) : (
                pendingFollowUps.map((fu) => {
                  const name = householdMap.get(fu.household_id)?.name ?? "—";
                  const { label, cls } = getDueBadge(fu.due_date, t);
                  return (
                    <Link key={fu.id} href={householdHref(fu.household_id)} className="list-row">
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-[14.5px] text-ink truncate">{name}</div>
                        <div className="text-[13px] text-ink-soft truncate">{fu.title}</div>
                      </div>
                      <span className={`${cls} shrink-0`}>{label}</span>
                    </Link>
                  );
                })
              )}
            </div>
          </section>

          <section className="card min-w-0 overflow-hidden">
            <SectionHead title={t.dashboard.recentVisits} href="/registers" more={t.dashboard.viewAll} />
            <div className="p-2">
              {recentVisits.length === 0 ? (
                <div className="text-center py-10 space-y-1.5">
                  <p className="text-[14px] text-ink-soft">
                    {q ? t.dashboard.noMatchingVisits : t.dashboard.noVisits}
                  </p>
                  {!q && (
                    <Link href="/visit" className="link-more">
                      {t.dashboard.startFirstVisit}
                    </Link>
                  )}
                </div>
              ) : (
                recentVisits.map((rec) => {
                  const name = rec.values?.woman_name ?? rec.beneficiary_name ?? "—";
                  return (
                    <Link key={rec.id} href={recordHref(rec.id)} className="list-row">
                      <NameAvatar name={name} />
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-[14.5px] text-ink truncate">{name}</div>
                        <div className="text-[13px] text-ink-soft tabular">{formatDisplayDate(visitDateOf(rec))}</div>
                      </div>
                      {rec.input_mode === "simulated" && (
                        <span className="badge badge-grey shrink-0">{t.dashboard.demoBadge}</span>
                      )}
                    </Link>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="pt-3 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-line">
          <p className="text-[12.5px] text-ink-soft max-w-xl">{t.dashboard.footerNote}</p>
          <div className="flex flex-wrap gap-x-1 -ml-3 sm:ml-0">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="inline-flex items-center min-h-[44px] px-3 text-[13px] font-semibold text-[var(--accent-text)] hover:underline underline-offset-2"
            >
              {t.dashboard.privacyDeleteBtn}
            </button>
            <Link
              href="/data"
              className="inline-flex items-center min-h-[44px] px-3 text-[13px] font-semibold text-[var(--accent-text)] hover:underline underline-offset-2"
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
