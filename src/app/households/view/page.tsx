/**
 * /households/view?id=… – Localized Household Profile (Overview, Visit History, Follow-ups).
 * Query-string id (not a path segment) so one cached page works offline for every household.
 */

"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MapPin, Mic, Plus, Users } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { FollowUpPanel } from "@/components/FollowUpPanel";
import { DeliveryCard } from "@/components/DeliveryCard";
import { InputModeTag } from "@/components/InputModeTag";
import {
  getHousehold,
  getHouseholdTimeline,
  getPreviousConfirmedVisit,
} from "@/lib/households";
import { listFollowUps } from "@/lib/followups";
import { formatDisplayDate } from "@/lib/dates";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { recordHref } from "@/lib/routes";
import { avatarTone, initials } from "@/lib/avatarTone";
import type { FollowUpAction, HouseholdProfile, VisitRecord } from "@/lib/types";

type ProfileTab = "overview" | "history" | "followups";

export default function HouseholdDetailPage() {
  return (
    <Suspense fallback={null}>
      <HouseholdDetailInner />
    </Suspense>
  );
}

function HouseholdDetailInner() {
  const searchParams = useSearchParams();
  const id = searchParams?.get("id") ?? "";
  const [lang] = useAppLang();
  const t = getTranslations(lang);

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
        title={profile?.name ?? t.households.title}
        showBack
        actions={
          profile ? (
            <Link
              href={`/visit?householdId=${profile.id}`}
              className="btn-accent !min-h-[40px] !py-1.5 !px-3.5 text-[13px] gap-1.5 whitespace-nowrap"
              style={{ textDecoration: "none" }}
            >
              <Plus size={15} aria-hidden="true" />
              <span className="hidden sm:inline">{t.ops.ui.newVisitShort}</span>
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
          <div className="card p-8 sm:p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#1C1C20] text-[#F4F4F5] flex items-center justify-center mx-auto">
              <Users size={22} />
            </div>
            <h2 className="font-bold text-[18px] text-[#F4F4F5]">
              {t.households.notFoundTitle}
            </h2>
            <p className="text-[14px] text-[#A1A1AA]">
              {t.households.notFoundSubtitle}
            </p>
            <div className="pt-2">
              <Link href="/households" className="btn-primary" style={{ textDecoration: "none" }}>
                {t.households.allHouseholdsBtn}
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Profile Header Card */}
            <div className="card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className="avatar avatar-xl shrink-0"
                  style={{ background: avatarTone(profile.name).bg, color: avatarTone(profile.name).fg }}
                >
                  {initials(profile.name)}
                </div>
                <div className="min-w-0">
                  <p className="label-caps mb-1">
                    {t.nav.households}
                    {profile.village && (
                      <>
                        <span className="sep">/</span>
                        {profile.village}
                      </>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="page-title truncate">
                      {profile.name}
                    </h1>
                    {profile.is_demo && (
                      <span className="badge badge-amber">{t.dashboard.demoBadge}</span>
                    )}
                  </div>
                  <p className="text-[13px] sm:text-[14px] mt-1 text-[#A1A1AA] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>{t.households.visitsCount(timeline.length)}</span>
                    {profile.village && (
                      <span className="inline-flex items-center gap-1">
                        · <MapPin size={12} /> {profile.village}
                      </span>
                    )}
                    {pendingCount > 0 && (
                      <span>· {t.households.pendingBadge(pendingCount)}</span>
                    )}
                  </p>
                </div>
              </div>

              <Link
                href={`/visit?householdId=${profile.id}`}
                className="btn-accent w-full sm:w-auto shrink-0"
                style={{ textDecoration: "none" }}
              >
                <Mic size={17} aria-hidden="true" />
                <span>{t.households.startVisitBtn}</span>
              </Link>
            </div>

            {/* Tabs */}
            <div className="seg" role="tablist">
              {(
                [
                  { id: "overview", label: t.households.tabOverview },
                  { id: "history", label: t.households.tabHistory(timeline.length) },
                  { id: "followups", label: t.households.tabFollowups(pendingCount) },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`seg-btn ${activeTab === tab.id ? "active" : ""}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab 1: Overview */}
            {activeTab === "overview" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                <div className="card p-4 sm:p-5 space-y-4 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-bold text-[16px] text-[#F4F4F5]">
                        {t.households.prevVisitTitle}
                      </h2>
                      {previousVisit && (
                        <p className="text-[13px] text-[#A1A1AA]">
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
                    <p className="text-[14px] py-3 text-[#A1A1AA]">
                      {t.households.noPrevVisit}
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-xl p-3 bg-[#1A1A1D]">
                          <p className="text-[12px] text-[#A1A1AA]">{t.fields.pregnancy_month}</p>
                          <p className="font-bold text-[16px] mt-0.5 text-[#F4F4F5]">
                            {previousVisit.values?.pregnancy_month ?? "—"}
                          </p>
                        </div>
                        <div className="rounded-xl p-3 bg-[#1A1A1D]">
                          <p className="text-[12px] text-[#A1A1AA]">{t.fields.weight_kg}</p>
                          <p className="font-bold text-[16px] mt-0.5 text-[#F4F4F5]">
                            {previousVisit.values?.weight_kg !== undefined
                              ? `${previousVisit.values.weight_kg} kg`
                              : "—"}
                          </p>
                        </div>
                        <div className="rounded-xl p-3 bg-[#1A1A1D]">
                          <p className="text-[12px] text-[#A1A1AA]">{t.fields.iron_given}</p>
                          <p className="font-bold text-[16px] mt-0.5 text-[#F4F4F5]">
                            {previousVisit.values?.iron_given === true
                              ? t.values.yes
                              : previousVisit.values?.iron_given === false
                              ? t.values.no
                              : "—"}
                          </p>
                        </div>
                        <div className="rounded-xl p-3 bg-[#1A1A1D]">
                          <p className="text-[12px] text-[#A1A1AA]">{t.fields.hemoglobin}</p>
                          <p className="font-bold text-[16px] mt-0.5 text-[#F4F4F5]">
                            {previousVisit.values?.hemoglobin === "not_recorded"
                              ? t.values.notChecked
                              : previousVisit.values?.hemoglobin !== undefined
                              ? `${previousVisit.values.hemoglobin} g/dL`
                              : "—"}
                          </p>
                        </div>
                      </div>
                      <Link
                        href={recordHref(previousVisit.id)}
                        className="inline-block text-[13px] font-semibold text-[#F4F4F5]"
                        style={{ textDecoration: "none" }}
                      >
                        {t.households.viewFullRecord}
                      </Link>
                    </>
                  )}
                </div>

                <div className="min-w-0 space-y-5">
                  <FollowUpPanel
                    householdId={profile.id}
                    actions={followUps}
                    onRefresh={refresh}
                  />
                  <DeliveryCard profile={profile} onScheduled={refresh} />
                </div>
              </div>
            )}

            {/* Tab 2: Visit History Timeline */}
            {activeTab === "history" && (
              <div className="space-y-4">
                {timeline.length === 0 ? (
                  <div className="card p-8 text-center">
                    <p className="text-[14px] text-[#A1A1AA]">
                      {t.households.noPrevVisit}
                    </p>
                  </div>
                ) : (
                  <div className="relative pl-7 space-y-3.5">
                    <div className="timeline-line" />
                    {timeline.map((rec) => {
                      const date = rec.values?.visit_date ?? rec.visit_date;
                      return (
                        <div key={rec.id} className="relative">
                          <span
                            className="absolute -left-[22px] top-5 w-3 h-3 rounded-full border-2 border-[#131315] bg-[#8AB4FF]"
                          />
                          <Link href={recordHref(rec.id)} style={{ textDecoration: "none" }}>
                            <div className="card card-hover p-4 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-[15px] text-[#F4F4F5]">
                                  {formatDisplayDate(date)}
                                </span>
                                <InputModeTag mode={rec.input_mode} size="sm" />
                              </div>
                              {rec.raw_narration && (
                                <p className="text-[14px] line-clamp-2 text-[#A1A1AA]">
                                  {rec.raw_narration}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-2 text-[12px]">
                                {rec.values?.pregnancy_month && (
                                  <span className="badge badge-teal">
                                    {t.fields.pregnancy_month}: {rec.values.pregnancy_month}
                                  </span>
                                )}
                                {rec.values?.weight_kg !== undefined && (
                                  <span className="badge badge-grey">
                                    {rec.values.weight_kg} kg
                                  </span>
                                )}
                                {rec.values?.next_visit && (
                                  <span className="badge badge-amber">
                                    {t.registers.nextVisitLabel}: {formatDisplayDate(rec.values.next_visit)}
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
