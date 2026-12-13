/**
 * Dashboard (/dashboard) – the main workspace after logging in from the landing page (/).
 * Kept short on purpose: talk to Saathi, who to visit first, emergency help, today, last visits.
 * Localized (HI / EN / MR); Light & Dark mode ready; responsive from 320px phones to laptops.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronRight,
  Mic,
  ShieldAlert,
  Siren,
} from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { PrivacySheet } from "@/components/PrivacySheet";
import { listRecords } from "@/lib/storage";
import { listFollowUps } from "@/lib/followups";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import { type DueItem } from "@/lib/dueList";
import { currentWorklist } from "@/lib/worklist";
import { sosCopy } from "@/lib/sosCopy";
import { GuidedTour } from "@/components/GuidedTour";
import { listHouseholds } from "@/lib/households";
import { ui as word } from "@/lib/uiWords";
import { WakeSwitch } from "@/components/WakeWord";
import { PriorityStrip } from "@/components/PriorityStrip";
import { bucketBadge, dueReason } from "@/lib/dueLabels";
import { getBackupStatus, getLastBackupAt } from "@/lib/backup";
import { avatarTone, initials } from "@/lib/avatarTone";
import type { FollowUpAction, VisitRecord } from "@/lib/types";
import { SyncStatusLine } from "@/components/SyncStatus";
import { useLocalData } from "@/lib/localData";
import { openGuide } from "@/lib/guide/bus";
import { getLocaleStrings, getTranslations, useAppLang } from "@/lib/i18n";
import { householdHref, recordHref } from "@/lib/routes";

function visitDateOf(r: VisitRecord): string {
  return r.values?.visit_date ?? r.visit_date ?? r.created_at.slice(0, 10);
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
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const loc = getLocaleStrings(lang);
  const ui = t.ops.ui;
  const [records, setRecords] = useState<VisitRecord[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpAction[]>([]);
  const [homes, setHomes] = useState(0);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [today, setToday] = useState("");

  function refreshData() {
    seedDemoDataIfNeeded();
    setRecords(listRecords());
    setFollowUps(listFollowUps());
    setHomes(listHouseholds().length);
    setLastBackupAt(getLastBackupAt());
  }

  useLocalData(refreshData);
  useEffect(() => {
    setToday(todayISO());
  }, []);

  const recentVisits = records.slice(0, 3);

  const dueItems: DueItem[] = today ? currentWorklist() : [];
  const agenda = dueItems.filter((it) => it.bucket === "overdue" || it.bucket === "today").slice(0, 5);


  const newbornCount = followUps.filter((f) => f.status === "pending" && f.kind === "hbnc").length;
  const backupStatus = getBackupStatus(records, lastBackupAt);

  return (
    <AppShell>
      <TopBar />

      <main className="page-content space-y-6">
        <SyncStatusLine />
        {/* Voice first: in sight without scrolling */}
        <div className="rounded-[24px] bg-[var(--accent)] text-[var(--accent-ink)] p-5 sm:p-6 shadow-warm flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2 min-w-0">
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
            </div>
            <WakeSwitch />
          </div>
        </div>
        {/* Counted from the saved records each time one changes, here or on her other phone */}
        <div className="grid grid-cols-3 gap-2.5" role="group" aria-label={ui.todayLabel}>
          {([
            [word(lang, "Visits today"), records.filter((r) => today && visitDateOf(r) === today).length, "/registers"],
            [t.nav.households, homes, "/households"],
            [word(lang, "Pending"), followUps.filter((f) => f.status === "pending").length, "/due"],
          ] as const).map(([label, count, href]) => (
            <Link key={href} href={href} className="card p-3.5 min-w-0" style={{ textDecoration: "none" }}>
              <span className="block font-display text-[26px] font-bold leading-none text-ink tabular">{count}</span>
              <span className="block mt-1.5 text-[13px] leading-tight text-ink-soft break-words">{label}</span>
            </Link>
          ))}
        </div>
        <PriorityStrip items={dueItems} />
        <Link href="/sos" data-tour="/sos" className="card p-4 flex items-center gap-3 min-h-[60px] min-w-0">
          <Siren size={21} className="shrink-0 text-[var(--red-dk)]" aria-hidden="true" />
          <span className="flex-1 min-w-0">
            <span className="block font-semibold text-[16px] text-ink">{sosCopy(lang).title}</span>
            <span className="block text-[13.5px] text-ink-soft">{sosCopy(lang).call} · {sosCopy(lang).sms}</span>
          </span>
        </Link>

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

        {/* Welcome + today's work */}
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
              </div>
              <h1 className="font-display text-[28px] sm:text-[36px] font-bold tracking-[-0.025em] text-ink leading-tight">
                {loc.dashboard.greeting}
              </h1>
              <p className="text-[15px] text-ink-soft leading-relaxed">
                {loc.dashboard.subtitle}
              </p>
              <GuidedTour />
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

          <section className="card min-w-0 overflow-hidden">
            <SectionHead title={t.dashboard.recentVisits} href="/registers" more={t.dashboard.viewAll} />
            <div className="p-2">
              {recentVisits.length === 0 ? (
                <div className="text-center py-10 space-y-1.5">
                  <p className="text-[14px] text-ink-soft">
                    {t.dashboard.noVisits}
                  </p>
                  <Link href="/visit" className="link-more">
                    {t.dashboard.startFirstVisit}
                  </Link>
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
