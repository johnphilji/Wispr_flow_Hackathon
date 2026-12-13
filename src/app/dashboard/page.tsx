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
  ArrowRightLeft,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  HeartPulse,
  Mic,
  ShieldAlert,
  Siren,
  Sparkles,
  UserPlus,
  Users,
  Plus,
  ClipboardPen,
} from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { PrivacySheet } from "@/components/PrivacySheet";
import { listRecords } from "@/lib/storage";
import { listHouseholds } from "@/lib/households";
import { listFollowUps } from "@/lib/followups";
import { listActivities } from "@/lib/activities";
import { getOpenReferrals } from "@/lib/referrals";
import { formCopy } from "@/lib/forms/copy";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { addDaysISO, formatDisplayDate, todayISO } from "@/lib/dates";
import { countByBucket, type DueItem } from "@/lib/dueList";
import { currentWorklist } from "@/lib/worklist";
import { sosCopy } from "@/lib/sosCopy";
import { GuidedTour } from "@/components/GuidedTour";
import { PriorityStrip } from "@/components/PriorityStrip";
import { bucketBadge, dueReason } from "@/lib/dueLabels";
import { getBackupStatus, getLastBackupAt } from "@/lib/backup";
import { avatarTone, initials } from "@/lib/avatarTone";
import type { FollowUpAction, VisitRecord, HouseholdProfile } from "@/lib/types";
import { SyncStatusLine } from "@/components/SyncStatus";
import { useLocalData } from "@/lib/localData";
import { openGuide } from "@/lib/guide/bus";
import { getLocaleStrings, getTranslations, useAppLang, type Translations } from "@/lib/i18n";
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
  const loc = getLocaleStrings(lang);
  const ui = t.ops.ui;
  const [records, setRecords] = useState<VisitRecord[]>([]);
  const [households, setHouseholds] = useState<HouseholdProfile[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpAction[]>([]);
  const [openReferralsCount, setOpenReferralsCount] = useState(0);
  const [activitiesCount, setActivitiesCount] = useState(0);
  const [search, setSearch] = useState("");
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [today, setToday] = useState("");

  function refreshData() {
    seedDemoDataIfNeeded();
    setRecords(listRecords());
    setHouseholds(listHouseholds());
    setFollowUps(listFollowUps());
    setOpenReferralsCount(getOpenReferrals().length);
    setActivitiesCount(listActivities().length);
    setLastBackupAt(getLastBackupAt());
  }

  useLocalData(refreshData);
  useEffect(() => {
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

  const dueItems: DueItem[] = today ? currentWorklist() : [];
  const dueCounts = countByBucket(dueItems);
  const agenda = dueItems.filter((it) => it.bucket === "overdue" || it.bucket === "today").slice(0, 5);
  const dueNow = dueCounts.today + dueCounts.overdue;
  const doneToday = today ? records.filter((r) => visitDateOf(r) === today).length : 0;

  const pendingCount = followUps.filter((f) => f.status === "pending").length;
  const completedFollowUpsCount = followUps.filter((f) => f.status === "completed").length;
  const completedActivities = completedFollowUpsCount + activitiesCount;
  const newbornCount = followUps.filter((f) => f.status === "pending" && f.kind === "hbnc").length;
  const backupStatus = getBackupStatus(records, lastBackupAt);

  const stats = [
    {
      href: "/registers",
      value: doneToday,
      label: loc.dashboard.todayVisits,
      icon: <Calendar size={18} />,
      tintClass: "bg-[var(--mint)] border-[var(--accent)]/40",
      iconClass: "text-[var(--accent-text)]",
    },
    {
      href: "/followups",
      value: pendingCount,
      label: loc.dashboard.followupsDue,
      icon: <AlertCircle size={18} />,
      tintClass: "bg-[var(--lavender)] border-[var(--lavender-dk)]/20",
      iconClass: "text-[var(--lavender-dk)]",
    },
    {
      href: "/referrals",
      value: openReferralsCount,
      label: loc.dashboard.pendingReferrals,
      icon: <ArrowRightLeft size={18} />,
      tintClass: "bg-[var(--peach)] border-[var(--peach-dk)]/20",
      iconClass: "text-[var(--peach-dk)]",
    },
    {
      href: "/programmes",
      value: completedActivities,
      label: loc.dashboard.completedActivities,
      icon: <CheckCircle2 size={18} />,
      tintClass: "bg-surface border-line",
      iconClass: "text-[var(--green-dk)]",
    },
  ];

  const quickActions = [
    { href: "/visit", label: loc.dashboard.startVisit, icon: <Plus size={18} />, tone: "bg-[var(--accent)] text-[var(--accent-ink)]" },
    { href: "/households", label: loc.dashboard.registerHousehold, icon: <UserPlus size={18} />, tone: "bg-[var(--mint)] text-[var(--accent-text)]" },
    { href: "/households", label: loc.dashboard.findPerson, icon: <Users size={18} />, tone: "bg-[var(--lavender)] text-[var(--lavender-dk)]" },
    { href: "/followups", label: loc.dashboard.viewFollowups, icon: <CheckCircle2 size={18} />, tone: "bg-[var(--peach)] text-[var(--peach-dk)]" },
    { href: "/referrals", label: loc.dashboard.createReferral, icon: <ArrowRightLeft size={18} />, tone: "bg-[var(--bg-cream)] text-ink" },
    { href: "/record", label: formCopy(lang).title, icon: <ClipboardPen size={18} />, tone: "bg-[var(--mint)] text-[var(--accent-text)]" },
    { href: "/programmes", label: loc.dashboard.immunisationTasks, icon: <HeartPulse size={18} />, tone: "bg-[var(--mint)] text-[var(--accent-text)]" },
    { href: "/community", label: loc.dashboard.communityActivities, icon: <CalendarDays size={18} />, tone: "bg-[var(--lavender)] text-[var(--lavender-dk)]" },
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
        <SyncStatusLine />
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

        <PriorityStrip items={dueItems} />
        <Link href="/sos" data-tour="/sos" className="card p-4 flex items-center gap-3 min-h-[60px] min-w-0">
          <Siren size={21} className="shrink-0 text-[var(--red-dk)]" aria-hidden="true" />
          <span className="flex-1 min-w-0">
            <span className="block font-semibold text-[16px] text-ink">{sosCopy(lang).title}</span>
            <span className="block text-[13.5px] text-ink-soft">{sosCopy(lang).call} · {sosCopy(lang).sms}</span>
          </span>
        </Link>

        {/* Welcome + Prominent Voice Assistant Card + Today's Work */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section
            className="lg:col-span-7 flex flex-col justify-between gap-5 min-w-0"
            aria-label={ui.todayLabel}
          >
            {/* Welcome header */}
            <div className="surface-card p-5 sm:p-6 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="label-caps">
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
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mint)] text-[var(--accent-text)] px-3 py-1 text-[12px] font-semibold">
                  {households.length} {t.dashboard.statHouseholds}
                </span>
              </div>
              <h1 className="font-display text-[28px] sm:text-[36px] font-bold tracking-[-0.025em] text-ink leading-tight">
                {loc.dashboard.greeting}
              </h1>
              <p className="text-[15px] text-ink-soft leading-relaxed">
                {loc.dashboard.subtitle}
              </p>
              <GuidedTour />
            </div>

            {/* Main Voice Interaction Card */}
            <div className="rounded-[24px] bg-[var(--accent)] text-[var(--accent-ink)] p-5 sm:p-6 shadow-warm flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-2 min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/10 px-2.5 py-1 text-[11.5px] font-bold uppercase tracking-wider">
                  <Sparkles size={12} /> {loc.nav.voice}
                </span>
                <h2 className="font-display text-[22px] sm:text-[26px] font-bold leading-tight">
                  {loc.dashboard.voicePromptTitle}
                </h2>
                <p className="text-[14.5px] font-medium opacity-85">
                  {loc.dashboard.voicePromptExample}
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    data-tour="voice"
                    onClick={() => openGuide()}
                    className="inline-flex items-center gap-2 rounded-full bg-[#101010] text-white px-5 min-h-[48px] text-[14.5px] font-semibold shadow-sm hover:opacity-90 active:scale-[0.98] transition-all"
                  >
                    <Mic size={17} />
                    {loc.dashboard.startVoice}
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push("/visit")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/80 text-[#101010] px-4 min-h-[48px] text-[14px] font-semibold hover:bg-white active:scale-[0.98] transition-all"
                  >
                    {ui.heroSpeak}
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="card lg:col-span-5 min-w-0 overflow-hidden flex flex-col">
            <SectionHead title={loc.dashboard.todaysWork} href="/due" more={t.dashboard.viewAll} />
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

        {/* Today's overview stats */}
        <section aria-label={ui.overviewTitle} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {stats.map((s) => (
            <Link
              key={s.href + s.label}
              href={s.href}
              style={{ textDecoration: "none" }}
              className={`rounded-[20px] border p-4 sm:p-5 card-hover min-w-0 flex flex-col transition-all ${s.tintClass}`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="stat-label truncate font-semibold">{s.label}</span>
                <span className={`${s.iconClass} shrink-0`}>{s.icon}</span>
              </span>
              <span className="stat-value mt-3">{s.value}</span>
            </Link>
          ))}
        </section>

        {/* Quick Actions */}
        <section aria-label={loc.dashboard.quickActions} className="space-y-3">
          <h2 className="font-display text-[17px] font-bold text-ink">{loc.dashboard.quickActions}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {quickActions.map((qa) => (
              <Link
                key={qa.label}
                href={qa.href}
                style={{ textDecoration: "none" }}
                className="surface-card card-hover p-3.5 flex items-center gap-3 min-h-[56px]"
              >
                <span className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${qa.tone}`}>
                  {qa.icon}
                </span>
                <span className="text-[13.5px] font-semibold text-ink leading-snug line-clamp-2">
                  {qa.label}
                </span>
              </Link>
            ))}
          </div>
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
