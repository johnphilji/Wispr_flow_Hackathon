/**
 * /followups – Follow-up management page.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell, TopBar } from "@/components/AppShell";
import { FOLLOWUPS_STORAGE_KEY, listFollowUps, updateFollowUpStatus } from "@/lib/followups";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { listHouseholds } from "@/lib/households";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import type { FollowUpAction, HouseholdProfile } from "@/lib/types";

function CheckIcon() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  );
}

function getDueStatus(dueDate?: string): { label: string; cls: string } {
  if (!dueDate) return { label: "No date", cls: "badge badge-grey" };
  const today = todayISO();
  if (dueDate < today) return { label: "Overdue", cls: "badge badge-red" };
  if (dueDate === today) return { label: "Due today", cls: "badge badge-orange" };
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowISO = tomorrow.toISOString().split("T")[0];
  if (dueDate === tomorrowISO) return { label: "Due tomorrow", cls: "badge badge-amber" };
  return { label: `Due ${formatDisplayDate(dueDate)}`, cls: "badge badge-teal" };
}

export default function FollowUpsPage() {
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

  const householdMap = new Map(households.map(h => [h.id, h]));

  const filtered = followUps.filter(f => {
    if (filter === "pending") return f.status === "pending";
    if (filter === "completed") return f.status === "completed";
    return true;
  });

  const pendingCount = followUps.filter(f => f.status === "pending").length;

  return (
    <AppShell>
      <TopBar title="Follow-ups" />
      <main className="page-content">
        {/* Filter tabs */}
        <div className="flex gap-2 mb-6">
          {(["pending", "all", "completed"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 rounded-full text-[14px] font-semibold transition-colors ${
                filter === tab
                  ? "text-white"
                  : "hover:bg-teal-50"
              }`}
              style={filter === tab ? { background: "var(--teal-800)" } : { background: "var(--bg-cream)", color: "var(--text-secondary)" }}
            >
              {tab === "pending" ? `Pending (${pendingCount})` : tab === "all" ? "All" : "Completed"}
            </button>
          ))}
        </div>

        {!loaded ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="skeleton h-20 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center animate-fade-in">
            <div className="text-5xl mb-4">✅</div>
            <h3 className="font-bold text-[18px] mb-2" style={{ color: "var(--text-primary)" }}>
              {filter === "pending" ? "No pending follow-ups!" : "Nothing here yet"}
            </h3>
            <p className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
              {filter === "pending" ? "Great work staying on top of your visits." : "Complete some visits to see follow-ups here."}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table (>= 768px) */}
            <div className="hidden md:block card overflow-hidden animate-fade-in">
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
                      <th className="py-3.5 px-4 font-semibold">Household</th>
                      <th className="py-3.5 px-4 font-semibold">Follow-up</th>
                      <th className="py-3.5 px-4 font-semibold">Due Date</th>
                      <th className="py-3.5 px-4 font-semibold">Status</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--border)" }}>
                    {filtered.map((fu) => {
                      const household = householdMap.get(fu.household_id);
                      const { label, cls } = getDueStatus(fu.due_date);
                      return (
                        <tr key={fu.id} className="hover:bg-gray-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-[14px]">
                            <Link
                              href={`/households/${fu.household_id}`}
                              className="hover:underline"
                              style={{ color: "var(--text-primary)", textDecoration: "none" }}
                            >
                              {household?.name ?? "Unknown household"}
                            </Link>
                          </td>
                          <td className="py-3.5 px-4 text-[14px]" style={{ color: "var(--text-secondary)" }}>
                            {fu.title}
                          </td>
                          <td className="py-3.5 px-4 text-[14px]" style={{ color: "var(--text-secondary)" }}>
                            {formatDisplayDate(fu.due_date)}
                          </td>
                          <td className="py-3.5 px-4">
                            {fu.status === "completed" ? (
                              <span className="badge badge-green">✓ Done</span>
                            ) : (
                              <span className={cls}>{label}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {fu.status === "pending" && (
                              <button
                                onClick={() => handleMarkDone(fu.id)}
                                className="btn-secondary text-[13px] px-3 py-1.5 min-h-[36px] gap-1.5"
                              >
                                <CheckIcon />
                                <span>Done</span>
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
            <div className="md:hidden space-y-3 stagger">
              {filtered.map(fu => {
                const household = householdMap.get(fu.household_id);
                const { label, cls } = getDueStatus(fu.due_date);
                const initials = (household?.name ?? fu.household_id).slice(0, 2).toUpperCase();

                return (
                  <div key={fu.id} className="card p-4 card-hover flex items-start gap-4">
                    <div className="avatar avatar-md shrink-0 font-bold" style={{ background: "var(--teal-50)", color: "var(--teal-800)" }}>
                      {initials}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                        <div>
                          <Link href={`/households/${fu.household_id}`} className="font-semibold text-[15px] hover:underline" style={{ color: "var(--text-primary)" }}>
                            {household?.name ?? "Unknown household"}
                          </Link>
                          <p className="text-[14px] mt-0.5" style={{ color: "var(--text-secondary)" }}>{fu.title}</p>
                        </div>
                        <span className={cls}>{label}</span>
                      </div>

                      {fu.note && (
                        <p className="text-[13px] mt-1 italic" style={{ color: "var(--text-muted)" }}>{fu.note}</p>
                      )}
                    </div>

                    {fu.status === "pending" && (
                      <button
                        onClick={() => handleMarkDone(fu.id)}
                        className="btn-secondary text-[13px] px-3 py-1.5 min-h-[36px] shrink-0 gap-1.5"
                        title="Mark completed"
                      >
                        <CheckIcon />
                        <span className="hidden sm:inline">Done</span>
                      </button>
                    )}

                    {fu.status === "completed" && (
                      <span className="badge badge-green shrink-0">✓ Done</span>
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

