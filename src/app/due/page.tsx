/**
 * /due – "Aaj kiske ghar jaana hai?" Due list built from follow-ups, scheduled next visits,
 * newborn (HBNC) visits and households not visited recently. Grouped by village for route
 * planning, printable as a monthly due list, and readable aloud for low-literacy use.
 */

"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, ClipboardList, MapPin, Mic, Printer, Square, Volume2 } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { listHouseholds } from "@/lib/households";
import { listRecords } from "@/lib/storage";
import { FOLLOWUPS_STORAGE_KEY, listFollowUps, updateFollowUpStatus } from "@/lib/followups";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import {
  buildDueList,
  countByBucket,
  groupByVillage,
  NO_RECENT_VISIT_DAYS,
  type DueBucket,
  type DueItem,
} from "@/lib/dueList";
import { householdHref } from "@/lib/routes";
import { getTranslations, useAppLang, type Translations } from "@/lib/i18n";
import type { AppLang } from "@/lib/lang";

type Tab = "today" | "week" | "all";

const TAB_BUCKETS: Record<Tab, readonly DueBucket[]> = {
  today: ["overdue", "today"],
  week: ["overdue", "today", "week"],
  all: ["overdue", "today", "week", "later", "no_date"],
};

const SPEECH_LANG: Record<AppLang, string> = { hi: "hi-IN", en: "en-IN", mr: "mr-IN" };

function dueReason(item: DueItem, t: Translations): string {
  const d = t.ops.due;
  switch (item.kind) {
    case "hbnc":
      return item.hbnc_day !== undefined ? d.kindHbnc(item.hbnc_day) : item.title ?? d.kindFollowup;
    case "next_visit":
      return d.kindNextVisit;
    case "no_recent_visit":
      return d.kindNoRecentVisit(NO_RECENT_VISIT_DAYS);
    default:
      return item.title ?? d.kindFollowup;
  }
}

function bucketBadge(bucket: DueBucket, t: Translations): { label: string; cls: string } {
  const d = t.ops.due;
  switch (bucket) {
    case "overdue":
      return { label: d.bucketOverdue, cls: "badge badge-red" };
    case "today":
      return { label: d.bucketToday, cls: "badge badge-orange" };
    case "week":
      return { label: d.bucketWeek, cls: "badge badge-amber" };
    case "later":
      return { label: d.bucketLater, cls: "badge badge-teal" };
    default:
      return { label: d.bucketNoDate, cls: "badge badge-grey" };
  }
}

export default function DueListPage() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const d = t.ops.due;

  const [items, setItems] = useState<DueItem[]>([]);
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
    setItems(
      buildDueList({
        households: listHouseholds(),
        records: listRecords(),
        followUps: listFollowUps(),
        todayIso: now,
      })
    );
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
    setCanSpeak(typeof window !== "undefined" && "speechSynthesis" in window);
    function onStorage(e: StorageEvent) {
      if (e.key === FOLLOWUPS_STORAGE_KEY || e.key === null) refresh();
    }
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [refresh]);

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
    if (!canSpeak) return;
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const todays = items.filter((it) => it.bucket === "overdue" || it.bucket === "today");
    const lines = [d.readAloudIntro(todays.length)];
    for (const g of groupByVillage(todays)) {
      if (g.village) lines.push(g.village + ".");
      for (const it of g.items) lines.push(`${it.household_name}: ${dueReason(it, t)}.`);
    }
    const utter = new SpeechSynthesisUtterance(lines.join(" "));
    utter.lang = SPEECH_LANG[lang];
    utter.rate = 0.9;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    synth.cancel();
    synth.speak(utter);
    setSpeaking(true);
  }

  const monthLabel = today ? formatDisplayDate(today).slice(3) : "";

  return (
    <AppShell>
      <TopBar
        title={t.ops.navDueList}
        search={{ value: search, onChange: setSearch, placeholder: t.nav.searchPlaceholder }}
      />
      <main className="page-content space-y-4">
        <section className="no-print space-y-1">
          <h1 className="text-[20px] sm:text-[24px] font-bold leading-tight text-[#243431]">{d.title}</h1>
          <p className="text-[14px] text-[#71817B]">{d.subtitle}</p>
        </section>

        <div className="no-print flex flex-wrap items-center gap-2">
          {(["today", "week", "all"] as const).map((tb) => (
            <button
              key={tb}
              type="button"
              onClick={() => setTab(tb)}
              aria-pressed={tab === tb}
              className="px-4 py-2 rounded-full text-[14px] font-semibold transition-colors min-h-[40px]"
              style={
                tab === tb
                  ? { background: "var(--teal-800)", color: "#fff" }
                  : { background: "var(--bg-cream)", color: "var(--text-secondary)" }
              }
            >
              {tb === "today" ? d.tabToday(tabCount(tb)) : tb === "week" ? d.tabWeek(tabCount(tb)) : d.tabAll(tabCount(tb))}
            </button>
          ))}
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
            <div className="w-12 h-12 rounded-full bg-[#EAF4F0] text-[#176B62] flex items-center justify-center mx-auto">
              <ClipboardList size={22} />
            </div>
            <h2 className="font-bold text-[18px] text-[#243431]">{d.emptyTitle}</h2>
            <p className="text-[14px] text-[#71817B]">{d.emptySub}</p>
          </div>
        ) : (
          <div className="no-print space-y-5">
            {groups.map((g) => (
              <section key={g.village ?? "__none"} className="space-y-2.5 min-w-0">
                <h2 className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wide text-[#71817B]">
                  <MapPin size={14} aria-hidden="true" />
                  <span className="truncate">{g.village ?? d.noVillage}</span>
                  <span className="font-semibold normal-case">· {g.items.length}</span>
                </h2>
                {g.items.map((it) => {
                  const badge = bucketBadge(it.bucket, t);
                  return (
                    <div key={it.key} className="card p-4 space-y-3 min-w-0">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="avatar avatar-md shrink-0 font-bold bg-[#EAF4F0] text-[#176B62]">
                          {it.household_name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <Link
                              href={householdHref(it.household_id)}
                              className="font-semibold text-[15px] text-[#243431] hover:underline truncate min-w-0"
                            >
                              {it.household_name}
                            </Link>
                            <span className={`${badge.cls} shrink-0`}>
                              {it.due_date ? `${badge.label} · ${formatDisplayDate(it.due_date)}` : badge.label}
                            </span>
                          </div>
                          <p className="text-[14px] text-[#243431] mt-0.5">{dueReason(it, t)}</p>
                          <p className="text-[12px] text-[#71817B] mt-0.5 flex flex-wrap gap-x-2">
                            {it.last_visit_date && <span>{d.lastVisit(formatDisplayDate(it.last_visit_date))}</span>}
                            {it.is_demo && <span className="badge badge-grey text-[10px]">{t.dashboard.demoBadge}</span>}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Link href={`/visit?householdId=${encodeURIComponent(it.household_id)}`} className="flex-1">
                          <span className="btn-primary w-full text-[14px] gap-1.5 min-h-[44px]">
                            <Mic size={15} aria-hidden="true" />
                            <span>{d.startVisitBtn}</span>
                          </span>
                        </Link>
                        {it.follow_up_id && (
                          <button
                            type="button"
                            onClick={() => handleDone(it.follow_up_id!)}
                            className="btn-secondary flex-1 text-[14px] gap-1.5 min-h-[44px]"
                          >
                            <Check size={15} aria-hidden="true" />
                            <span>{d.markDoneBtn}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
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
