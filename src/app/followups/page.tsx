/**
 * /followups – Localized follow-up management (desktop table + mobile cards).
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2 } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { FOLLOWUPS_STORAGE_KEY, listFollowUps, updateFollowUpStatus } from "@/lib/followups";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { listHouseholds } from "@/lib/households";
import { addDaysISO, formatDisplayDate, todayISO } from "@/lib/dates";
import { getTranslations, useAppLang, type Translations } from "@/lib/i18n";
import type { FollowUpAction, HouseholdProfile } from "@/lib/types";
import { householdHref } from "@/lib/routes";
import { avatarTone, initials } from "@/lib/avatarTone";

function getDueStatus(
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

export default function FollowUpsPage() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [followUps, setFollowUps] = useState<FollowUpAction[]>([]);
  const [households, setHouseholds] = useState<HouseholdProfile[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("pending");
  const [loaded, setLoaded] = useState(false);

  function refresh() {
    seedDemoDataIfNeeded();
    setFollowUps(listFollowUps());
    setHouseholds(listHouseholds());
    setLoaded(true);
  }

  useEffect(() => {
    refresh();
    function onStorage(e: StorageEvent) {
      if (e.key === FOLLOWUPS_STORAGE_KEY || e.key === null) refresh();
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function handleMarkDone(id: string) {
    updateFollowUpStatus(id, "completed");
    refresh();
  }

  const householdMap = new Map(households.map((h) => [h.id, h]));

  const filtered = followUps.filter((f) => {
    if (filter === "pending") return f.status === "pending";
    if (filter === "completed") return f.status === "completed";
    return true;
  });

  const pendingCount = followUps.filter((f) => f.status === "pending").length;

  return (
    <AppShell>
      <TopBar title={t.followups.title} />
      <main className="page-content space-y-5">
        <div className="space-y-1">
          <p className="label-caps">{t.nav.followups}</p>
          <h1 className="page-title">{t.followups.title}</h1>
        </div>

        <div className="seg" role="group" aria-label={t.followups.title}>
          {(["pending", "all", "completed"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              aria-pressed={filter === tab}
              className="seg-btn"
            >
              {tab === "pending"
                ? t.followups.tabPending(pendingCount)
                : tab === "all"
                ? t.followups.tabAll
                : t.followups.tabCompleted}
            </button>
          ))}
        </div>

        {!loaded ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-20 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-8 sm:p-12 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-[#1C1C20] text-[#F4F4F5] flex items-center justify-center mx-auto">
              <CheckCircle2 size={22} />
            </div>
            <h2 className="font-bold text-[18px] text-[#F4F4F5]">
              {filter === "pending"
                ? t.followups.emptyPendingTitle
                : t.followups.emptyAllTitle}
            </h2>
            <p className="text-[14px] text-[#A1A1AA]">
              {filter === "pending"
                ? t.followups.emptyPendingSub
                : t.followups.emptyAllSub}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table (>= 768px) */}
            <div className="hidden md:block card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className="border-b text-[12px] uppercase tracking-wider"
                      style={{
                        background: "var(--bg-cream)",
                        borderColor: "var(--border)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <th className="py-3.5 px-4 font-semibold">{t.followups.colHousehold}</th>
                      <th className="py-3.5 px-4 font-semibold">{t.followups.colAction}</th>
                      <th className="py-3.5 px-4 font-semibold">{t.followups.colDueDate}</th>
                      <th className="py-3.5 px-4 font-semibold">{t.followups.colStatus}</th>
                      <th className="py-3.5 px-4 font-semibold text-right">{t.followups.colManage}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--border)" }}>
                    {filtered.map((fu) => {
                      const household = householdMap.get(fu.household_id);
                      const { label, cls } = getDueStatus(fu.due_date, t);
                      return (
                        <tr key={fu.id} className="hover:bg-[#1A1A1D]/70 transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-[14px]">
                            <Link
                              href={householdHref(fu.household_id)}
                              className="hover:underline text-[#F4F4F5]"
                              style={{ textDecoration: "none" }}
                            >
                              {household?.name ?? "—"}
                            </Link>
                          </td>
                          <td className="py-3.5 px-4 text-[14px] text-[#A1A1AA]">
                            {fu.title}
                          </td>
                          <td className="py-3.5 px-4 text-[14px] text-[#A1A1AA]">
                            {formatDisplayDate(fu.due_date)}
                          </td>
                          <td className="py-3.5 px-4">
                            {fu.status === "completed" ? (
                              <span className="badge badge-green">{t.followups.doneBadge}</span>
                            ) : (
                              <span className={cls}>{label}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {fu.status === "pending" && (
                              <button
                                type="button"
                                onClick={() => handleMarkDone(fu.id)}
                                className="btn-secondary text-[13px] px-3 py-1.5 min-h-[36px] gap-1.5"
                              >
                                <Check size={15} />
                                <span>{t.followups.markDone}</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards (< 768px) */}
            <div className="md:hidden space-y-3">
              {filtered.map((fu) => {
                const household = householdMap.get(fu.household_id);
                const { label, cls } = getDueStatus(fu.due_date, t);
                const displayName = household?.name ?? fu.household_id;
                const tone = avatarTone(displayName);

                return (
                  <div key={fu.id} className="card p-4 space-y-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className="avatar avatar-md shrink-0 font-bold"
                        style={{ background: tone.bg, color: tone.fg }}
                      >
                        {initials(displayName)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                          <Link
                            href={householdHref(fu.household_id)}
                            className="font-semibold text-[15px] text-[#F4F4F5] hover:underline truncate min-w-0"
                          >
                            {household?.name ?? "—"}
                          </Link>
                          {fu.status === "completed" ? (
                            <span className="badge badge-green shrink-0">
                              {t.followups.doneBadge}
                            </span>
                          ) : (
                            <span className={`${cls} shrink-0`}>{label}</span>
                          )}
                        </div>
                        <p className="text-[14px] text-[#A1A1AA]">{fu.title}</p>
                        {fu.note && (
                          <p className="text-[13px] mt-1 italic text-[#75757F]">
                            {fu.note}
                          </p>
                        )}
                      </div>
                    </div>

                    {fu.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => handleMarkDone(fu.id)}
                        className="btn-secondary w-full text-[14px]"
                      >
                        <Check size={16} />
                        <span>{t.followups.markDone}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>
    </AppShell>
  );
}
