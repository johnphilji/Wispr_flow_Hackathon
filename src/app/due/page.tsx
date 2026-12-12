/**
 * /due – "Aaj kiske ghar jaana hai?" Due list built from follow-ups, scheduled next visits,
 * newborn (HBNC) visits and households not visited recently. Grouped by village for route
 * planning, printable as a monthly due list, and readable aloud for low-literacy use.
 */

"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Check, ClipboardList, MapPin, Mic, Printer, Square, Volume2 } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { WorklistVoice } from "@/components/WorklistVoice";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { listHouseholds } from "@/lib/households";
import { updateFollowUpStatus } from "@/lib/followups";
import { currentWorklist } from "@/lib/worklist";
import { PriorityStrip } from "@/components/PriorityStrip";
import { safetyCopy, spokenReasons } from "@/lib/clinical/copy";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import {
  countByBucket,
  groupByVillage,
  priorityItems,
  type DueBucket,
  type DueItem,
} from "@/lib/dueList";
import { BUCKET_ACCENT, bucketBadge, dueReason } from "@/lib/dueLabels";
import { householdHref } from "@/lib/routes";
import { avatarTone, initials } from "@/lib/avatarTone";
import { useLocalData } from "@/lib/localData";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { canSpeak as speechAvailable, speak, stopSpeaking } from "@/lib/speak";
import type { HouseholdProfile } from "@/lib/types";

type Tab = "today" | "week" | "all";

const TAB_BUCKETS: Record<Tab, readonly DueBucket[]> = {
  today: ["overdue", "today"],
  week: ["overdue", "today", "week"],
  all: ["overdue", "today", "week", "later", "no_date"],
};

export default function DueListPage() {
  return (
    <Suspense fallback={null}>
      <DueListInner />
    </Suspense>
  );
}

function DueListInner() {
  const onlyFirst = useSearchParams()?.get("tab") === "priority";
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const d = t.ops.due;

  const [items, setItems] = useState<DueItem[]>([]);
  const [households, setHouseholds] = useState<HouseholdProfile[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>("today");
  const [search, setSearch] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [today, setToday] = useState("");

  const refresh = useCallback(() => {
    seedDemoDataIfNeeded();
    const now = todayISO();
    setToday(now);
    const all = listHouseholds();
    setHouseholds(all);
    setItems(currentWorklist());
    setLoaded(true);
  }, []);

  useLocalData(refresh);
  useEffect(() => {
    setCanSpeak(speechAvailable());
    return stopSpeaking;
  }, []);

  const counts = useMemo(() => countByBucket(items), [items]);
  const tabCount = (tb: Tab) => TAB_BUCKETS[tb].reduce((n, bk) => n + counts[bk], 0);

  const q = search.trim().toLowerCase();
  const visible = items.filter(
    (it) =>
      TAB_BUCKETS[tab].includes(it.bucket) &&
      (!q ||
        it.household_name.toLowerCase().includes(q) ||
        (it.village ?? "").toLowerCase().includes(q))
  );
  const groups = groupByVillage(visible);

  function handleDone(followUpId: string) {
    updateFollowUpStatus(followUpId, "completed");
    refresh();
  }

  function handleReadAloud() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const todays = items.filter((it) => it.bucket === "overdue" || it.bucket === "today");
    const c = safetyCopy(lang);
    const first = priorityItems(items);
    const lines = [d.readAloudIntro(todays.length)];
    if (first.length) lines.push(`${c.first}.`);
    for (const it of first) {
      lines.push(`${it.household_name}: ${spokenReasons(it.priority!.hits, lang)}. ${it.priority!.referred ? c.notSeen : c.notReferred}.`);
    }
    for (const g of groupByVillage(todays)) {
      if (g.village) lines.push(g.village + ".");
      for (const it of g.items) lines.push(`${it.household_name}: ${dueReason(it, t)}.`);
    }
    setSpeaking(true);
    speak(lines.join(" "), lang, () => setSpeaking(false));
  }

  const monthLabel = today ? formatDisplayDate(today).slice(3) : "";

  return (
    <AppShell>
      <TopBar
        title={t.ops.navDueList}
        search={{ value: search, onChange: setSearch, placeholder: t.nav.searchPlaceholder }}
      />
      <main className="page-content space-y-4">
        <section className="no-print space-y-4">
          <div className="space-y-1">
            <p className="label-caps">{t.ops.ui.todayLabel}<span className="sep">/</span>{formatDisplayDate(today)}</p>
            <h1 className="page-title">
              {d.title}
            </h1>
            <p className="text-[14px] sm:text-[15px] text-ink-soft max-w-2xl">{d.subtitle}</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {(["overdue", "today", "week", "later"] as const).map((bk) => {
              const b = bucketBadge(bk, t);
              return (
                <div key={bk} className="summary-pill">
                  <span className="flex items-center gap-1.5">
                    <i className="agenda-dot" style={{ ["--dot" as string]: b.dot } as React.CSSProperties} aria-hidden="true" />
                    {b.label}
                  </span>
                  <strong
                    style={{
                      color: bk === "overdue" && counts.overdue > 0 ? "var(--red-dk)" : "var(--text-primary)",
                    }}
                  >
                    {counts[bk]}
                  </strong>
                </div>
              );
            })}
          </div>
        </section>

        {loaded && <WorklistVoice items={items} households={households} />}

        {loaded && <PriorityStrip items={items} showEmpty={onlyFirst} />}

        <div className="no-print flex flex-wrap items-center gap-2">
          <div className="seg" role="group">
          {(["today", "week", "all"] as const).map((tb) => (
            <button
              key={tb}
              type="button"
              onClick={() => setTab(tb)}
              aria-pressed={tab === tb}
              className="seg-btn"
            >
              {tb === "today" ? d.tabToday(tabCount(tb)) : tb === "week" ? d.tabWeek(tabCount(tb)) : d.tabAll(tabCount(tb))}
            </button>
          ))}
          </div>
          <div className="ml-auto flex gap-2">
            {canSpeak && (
              <button
                type="button"
                onClick={handleReadAloud}
                className="btn-secondary text-[13px] px-3 py-1.5 min-h-[40px] gap-1.5"
              >
                {speaking ? <Square size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
                <span>{speaking ? d.stopReadingBtn : d.readAloudBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary text-[13px] px-3 py-1.5 min-h-[40px] gap-1.5"
            >
              <Printer size={15} aria-hidden="true" />
              <span>{d.printBtn}</span>
            </button>
          </div>
        </div>

        {!loaded ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-20 w-full" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="no-print card p-8 sm:p-12 text-center space-y-2.5">
            <ClipboardList size={26} className="text-ink-faint mx-auto" aria-hidden="true" />
            <h2 className="font-bold text-[18px] text-ink">{d.emptyTitle}</h2>
            <p className="text-[14px] text-ink-soft">{d.emptySub}</p>
          </div>
        ) : (
          <div className="no-print space-y-5">
            {groups.map((g) => (
              <section key={g.village ?? "__none"} className="space-y-3 min-w-0">
                <h2 className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
                  <MapPin size={14} aria-hidden="true" />
                  <span className="truncate">{g.village ?? d.noVillage}</span>
                  <span className="font-normal text-ink-faint">· {g.items.length}</span>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {g.items.map((it) => {
                  const badge = bucketBadge(it.bucket, t);
                  return (
                    <div key={it.key} className={`card card-hover ${BUCKET_ACCENT[it.bucket]} p-4 sm:p-5 flex flex-col gap-3 min-w-0`}>
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="avatar avatar-md shrink-0"
                          style={{ background: avatarTone(it.household_name).bg, color: avatarTone(it.household_name).fg }}
                        >
                          {initials(it.household_name)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <Link
                              href={householdHref(it.household_id)}
                              className="font-semibold text-[15px] text-ink hover:underline truncate min-w-0"
                            >
                              {it.household_name}
                            </Link>
                            <span className={`${badge.cls} shrink-0`}>
                              {it.due_date ? `${badge.label} · ${formatDisplayDate(it.due_date)}` : badge.label}
                            </span>
                          </div>
                          <p className="text-[14px] text-ink mt-0.5">{dueReason(it, t)}</p>
                          <p className="text-[12px] text-ink-soft mt-0.5 flex flex-wrap gap-x-2">
                            {it.last_visit_date && <span>{d.lastVisit(formatDisplayDate(it.last_visit_date))}</span>}
                            {it.is_demo && <span className="badge badge-grey text-[10px]">{t.dashboard.demoBadge}</span>}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-auto">
                        <Link href={`/visit?householdId=${encodeURIComponent(it.household_id)}`} className="flex-1">
                          <span className="btn-primary w-full text-[14px] gap-1.5 min-h-[44px] !px-3 whitespace-nowrap">
                            <Mic size={15} aria-hidden="true" />
                            <span>{d.startVisitBtn}</span>
                          </span>
                        </Link>
                        {it.follow_up_id && (
                          <button
                            type="button"
                            onClick={() => handleDone(it.follow_up_id!)}
                            className="btn-secondary flex-1 text-[14px] gap-1.5 min-h-[44px] !px-3 whitespace-nowrap"
                          >
                            <Check size={15} aria-hidden="true" />
                            <span>{d.markDoneBtn}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Printable due list (paper register companion) */}
        <section className="print-only register-print-area">
          <h1 style={{ fontSize: "16pt", fontWeight: 700, marginBottom: "4pt" }}>{d.printTitle(monthLabel)}</h1>
          <p style={{ fontSize: "9pt", marginBottom: "8pt" }}>
            {t.nav.userLabel} · {formatDisplayDate(today)} · {d.printNote}
          </p>
          <table>
            <thead>
              <tr>
                <th>{d.colNo}</th>
                <th>{d.colName}</th>
                <th>{d.colVillage}</th>
                <th>{d.colReason}</th>
                <th>{d.colDue}</th>
                <th>{d.colDone}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((it, i) => (
                <tr key={it.key}>
                  <td>{i + 1}</td>
                  <td>{it.household_name}</td>
                  <td>{it.village ?? "—"}</td>
                  <td>{dueReason(it, t)}</td>
                  <td>{it.due_date ? formatDisplayDate(it.due_date) : "—"}</td>
                  <td style={{ width: "40pt" }}></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </AppShell>
  );
}
