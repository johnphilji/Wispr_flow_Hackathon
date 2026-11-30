/**
 * /households/[id] – Household Profile with Overview, Visit History, and Follow-ups tabs.
 */

"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AppShell, TopBar } from "@/components/AppShell";
import { FollowUpPanel } from "@/components/FollowUpPanel";
import { InputModeTag } from "@/components/InputModeTag";
import {
  getHousehold,
  getHouseholdTimeline,
  getPreviousConfirmedVisit,
} from "@/lib/households";
import { listFollowUps } from "@/lib/followups";
import { formatDisplayDate } from "@/lib/dates";
import type { FollowUpAction, HouseholdProfile, VisitRecord } from "@/lib/types";

type ProfileTab = "overview" | "history" | "followups";

export default function HouseholdDetailPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";

  const [profile, setProfile] = useState<HouseholdProfile | null>(null);
  const [timeline, setTimeline] = useState<VisitRecord[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpAction[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");

  const refresh = useCallback(() => {
    if (!id) return;
    setProfile(getHousehold(id));
    setTimeline(getHouseholdTimeline(id));
    setFollowUps(listFollowUps(id));
    setLoaded(true);
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const previousVisit = id ? getPreviousConfirmedVisit(id) : null;
  const pendingCount = followUps.filter((f) => f.status === "pending").length;

  return (
    <AppShell>
      <TopBar
        title={profile?.name ?? "Household Profile"}
        showBack
        actions={
          profile ? (
            <Link href={`/visit?householdId=${profile.id}`}>
              <button className="btn-primary text-[13px] px-4 py-2 min-h-[38px]">
                + New Visit
              </button>
            </Link>
          ) : null
        }
      />

      <main className="page-content">
        {!loaded ? (
          <div className="space-y-4">
            <div className="skeleton h-28 w-full" />
            <div className="skeleton h-48 w-full" />
          </div>
        ) : !profile ? (
          <div className="card p-12 text-center animate-fade-in">
            <div className="text-5xl mb-4">🏠</div>
            <h2 className="font-bold text-[18px] mb-2" style={{ color: "var(--text-primary)" }}>
              Household not found
            </h2>
            <p className="text-[14px] mb-5" style={{ color: "var(--text-secondary)" }}>
              This household profile may have been removed.
            </p>
            <Link href="/households">
              <button className="btn-primary">← All Households</button>
            </Link>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            {/* Profile Header Card */}
            <div className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className="avatar avatar-xl font-bold shrink-0"
                  style={{ background: "var(--teal-50)", color: "var(--teal-800)" }}
                >
                  {profile.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-bold text-[22px] truncate" style={{ color: "var(--text-primary)" }}>
                      {profile.name}
                    </h1>
                    {profile.is_demo && (
                      <span className="badge badge-amber">Demo data</span>
                    )}
                  </div>
                  <p className="text-[14px] mt-0.5" style={{ color: "var(--text-secondary)" }}>
                    {timeline.length} {timeline.length === 1 ? "visit" : "visits"} recorded
                    {profile.village ? ` · 📍 ${profile.village}` : ""}
                    {pendingCount > 0 ? ` · ${pendingCount} pending follow-up${pendingCount === 1 ? "" : "s"}` : ""}
                  </p>
                </div>
              </div>

              <Link href={`/visit?householdId=${profile.id}`} className="shrink-0">
                <button className="btn-primary w-full sm:w-auto">
                  🎙️ Start Visit
                </button>
              </Link>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b pb-3" style={{ borderColor: "var(--border)" }}>
              {(
                [
                  { id: "overview", label: "Overview" },
                  { id: "history", label: `Visit History (${timeline.length})` },
                  { id: "followups", label: `Follow-ups (${pendingCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className="px-4 py-2 rounded-full text-[14px] font-semibold transition-colors"
                  style={
                    activeTab === tab.id
                      ? { background: "var(--teal-800)", color: "#fff" }
                      : { background: "var(--bg-cream)", color: "var(--text-secondary)" }
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab 1: Overview */}
            {activeTab === "overview" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-bold text-[16px]" style={{ color: "var(--text-primary)" }}>
                        Previous Confirmed Visit
                      </h2>
                      {previousVisit && (
                        <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                          {formatDisplayDate(
                            previousVisit.values?.visit_date ?? previousVisit.visit_date
                          )}
                        </p>
                      )}
                    </div>
                    {previousVisit && (
                      <InputModeTag mode={previousVisit.input_mode} size="sm" />
                    )}
                  </div>

                  {!previousVisit ? (
                    <p className="text-[14px] py-4" style={{ color: "var(--text-secondary)" }}>
                      No previous visits recorded yet for this household.
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl p-3" style={{ background: "var(--bg-base)" }}>
                          <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>Pregnancy Month</p>
                          <p className="font-bold text-[16px] mt-0.5" style={{ color: "var(--text-primary)" }}>
                            {previousVisit.values?.pregnancy_month ?? "—"}
                          </p>
                        </div>
                        <div className="rounded-xl p-3" style={{ background: "var(--bg-base)" }}>
                          <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>Weight</p>
                          <p className="font-bold text-[16px] mt-0.5" style={{ color: "var(--text-primary)" }}>
                            {previousVisit.values?.weight_kg !== undefined
                              ? `${previousVisit.values.weight_kg} kg`
                              : "—"}
                          </p>
                        </div>
                        <div className="rounded-xl p-3" style={{ background: "var(--bg-base)" }}>
                          <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>Iron Tablets</p>
                          <p className="font-bold text-[16px] mt-0.5" style={{ color: "var(--text-primary)" }}>
                            {previousVisit.values?.iron_given === true
                              ? "Yes"
                              : previousVisit.values?.iron_given === false
                                ? "No"
                                : "—"}
                          </p>
                        </div>
                        <div className="rounded-xl p-3" style={{ background: "var(--bg-base)" }}>
                          <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>Hemoglobin</p>
                          <p className="font-bold text-[16px] mt-0.5" style={{ color: "var(--text-primary)" }}>
                            {previousVisit.values?.hemoglobin === "not_recorded"
                              ? "Not recorded"
                              : previousVisit.values?.hemoglobin !== undefined
                                ? `${previousVisit.values.hemoglobin} g/dL`
                                : "—"}
                          </p>
                        </div>
                      </div>
                      <Link
                        href={`/registers/${previousVisit.id}`}
                        className="inline-block text-[13px] font-semibold"
                        style={{ color: "var(--teal-800)", textDecoration: "none" }}
                      >
                        View full visit record →
                      </Link>
                    </>
                  )}
                </div>

                <div>
                  <FollowUpPanel
                    householdId={profile.id}
                    actions={followUps}
                    onRefresh={refresh}
                  />
                </div>
              </div>
            )}

            {/* Tab 2: Visit History Timeline */}
            {activeTab === "history" && (
              <div className="space-y-4">
                {timeline.length === 0 ? (
                  <div className="card p-8 text-center">
                    <p className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
                      No visits recorded yet.
                    </p>
                  </div>
                ) : (
                  <div className="relative pl-8 space-y-4">
                    <div className="timeline-line" />
                    {timeline.map((rec) => {
                      const date = rec.values?.visit_date ?? rec.visit_date;
                      return (
                        <div key={rec.id} className="relative">
                          <span
                            className="absolute -left-[23px] top-5 w-3.5 h-3.5 rounded-full border-2 border-white"
                            style={{ background: "var(--teal-600)" }}
                          />
                          <Link href={`/registers/${rec.id}`} style={{ textDecoration: "none" }}>
                            <div className="card card-hover p-4 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-[15px]" style={{ color: "var(--text-primary)" }}>
                                  {formatDisplayDate(date)}
                                </span>
                                <InputModeTag mode={rec.input_mode} size="sm" />
                              </div>
                              {rec.raw_narration && (
                                <p className="text-[14px] line-clamp-2" style={{ color: "var(--text-secondary)" }}>
                                  {rec.raw_narration}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-2 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                                {rec.values?.pregnancy_month && (
                                  <span className="badge badge-teal">Month {rec.values.pregnancy_month}</span>
                                )}
                                {rec.values?.weight_kg && (
                                  <span className="badge badge-grey">{rec.values.weight_kg} kg</span>
                                )}
                                {rec.values?.next_visit && (
                                  <span className="badge badge-amber">
                                    Next: {formatDisplayDate(rec.values.next_visit)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Follow-ups */}
            {activeTab === "followups" && (
              <FollowUpPanel
                householdId={profile.id}
                actions={followUps}
                onRefresh={refresh}
              />
            )}
          </div>
        )}
      </main>
    </AppShell>
  );
}
