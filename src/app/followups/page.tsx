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
import { formatDisplayDate, todayISO } from "@/lib/dates";
import { getTranslations, useAppLang, type Translations } from "@/lib/i18n";
import type { FollowUpAction, HouseholdProfile } from "@/lib/types";

function getDueStatus(
  dueDate: string | undefined,
  t: Translations
): { label: string; cls: string } {
  if (!dueDate) return { label: t.dashboard.noDate, cls: "badge badge-grey" };
  const today = todayISO();
  if (dueDate < today) return { label: t.dashboard.overdue, cls: "badge badge-red" };
  if (dueDate === today) return { label: t.dashboard.dueToday, cls: "badge badge-orange" };
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowISO = tomorrow.toISOString().split("T")[0];
  if (dueDate === tomorrowISO) return { label: t.dashboard.dueTomorrow, cls: "badge badge-amber" };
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
      <main className="page-content">
        <div className="flex flex-wrap gap-2 mb-5">
          {(["pending", "all", "completed"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className="px-4 py-2 rounded-full text-[14px] font-semibold transition-colors"
              style={
                filter === tab
                  ? { background: "var(--teal-800)", color: "#fff" }
                  : { background: "var(--bg-cream)", color: "var(--text-secondary)" }
              }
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
            <div className="w-12 h-12 rounded-full bg-[#EAF4F0] text-[#176B62] flex items-center justify-center mx-auto">
              <CheckCircle2 size={22} />
            </div>
            <h2 className="font-bold text-[18px] text-[#243431]">
              {filter === "pending"
                ? t.followups.emptyPendingTitle
                : t.followups.emptyAllTitle}
            </h2>
            <p className="text-[14px] text-[#71817B]">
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
                        <tr key={fu.id} className="hover:bg-gray-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-[14px]">
                            <Link
                              href={`/households/${fu.household_id}`}
                              className="hover:underline text-[#243431]"
                              style={{ textDecoration: "none" }}
                            >
                              {household?.name ?? "—"}
                            </Link>
                          </td>
                          <td className="py-3.5 px-4 text-[14px] text-[#71817B]">
                            {fu.title}
                          </td>
                          <td className="py-3.5 px-4 text-[14px] text-[#71817B]">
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
                const initials = (household?.name ?? fu.household_id)
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <div key={fu.id} className="card p-4 space-y-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="avatar avatar-md shrink-0 font-bold bg-[#EAF4F0] text-[#176B62]">
                        {initials}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                          <Link
                            href={`/households/${fu.household_id}`}
                            className="font-semibold text-[15px] text-[#243431] hover:underline truncate min-w-0"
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
                        <p className="text-[14px] text-[#71817B]">{fu.title}</p>
                        {fu.note && (
                          <p className="text-[13px] mt-1 italic text-[#9CACA6]">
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
