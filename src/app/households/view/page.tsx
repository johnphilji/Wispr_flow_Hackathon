/**
 * /households/view?id=… – Localized Household Profile (Overview, Visit History, Follow-ups).
 * Query-string id (not a path segment) so one cached page works offline for every household.
 */

"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MapPin, Mic, Plus, UserPlus, Users } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { BottomSheet } from "@/components/ui";
import { FollowUpPanel } from "@/components/FollowUpPanel";
import { DeliveryCard } from "@/components/DeliveryCard";
import { ContinuityCard } from "@/components/ContinuityCard";
import { InputModeTag } from "@/components/InputModeTag";
import {
  getHousehold,
  getHouseholdTimeline,
} from "@/lib/households";
import { listFollowUps } from "@/lib/followups";
import { createMember, listMembers } from "@/lib/members";
import { listActivities } from "@/lib/activities";
import { listReferrals } from "@/lib/referrals";
import { getProgrammeDef, PROGRAMMES } from "@/lib/programmes";
import { buildContinuity, getVisitBefore } from "@/lib/continuity";
import { formatDisplayDate } from "@/lib/dates";
import { useGuideActions } from "@/lib/guide/bus";
import { useLocalData } from "@/lib/localData";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { recordHref } from "@/lib/routes";
import { avatarTone, initials } from "@/lib/avatarTone";
import type {
  ActivityModule,
  FollowUpAction,
  HouseholdProfile,
  MemberProfile,
  ReferralRecord,
  UniversalActivity,
  VisitRecord,
} from "@/lib/types";

type ProfileTab = "overview" | "members" | "history" | "followups";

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
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [activities, setActivities] = useState<UniversalActivity[]>([]);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [mName, setMName] = useState("");
  const [mAge, setMAge] = useState("");
  const [mSex, setMSex] = useState<"F" | "M" | "Other">("F");
  const [mRelation, setMRelation] = useState("");
  const [mTag, setMTag] = useState<ActivityModule>("maternal");
  const [mVuln, setMVuln] = useState("");

  const refresh = useCallback(() => {
    if (!id) return;
    setProfile(getHousehold(id));
    setTimeline(getHouseholdTimeline(id));
    setFollowUps(listFollowUps(id));
    setMembers(listMembers(id));
    setActivities(listActivities({ householdId: id }));
    setReferrals(listReferrals({ householdId: id }));
    setLoaded(true);
  }, [id]);

  function handleCreateMember(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !mName.trim()) return;
    createMember({
      household_id: id,
      name: mName,
      age: mAge ? Number(mAge) : undefined,
      sex: mSex,
      relation: mRelation,
      programme_tags: [mTag],
      vulnerability_notes: mVuln,
    });
    setMName("");
    setMAge("");
    setMRelation("");
    setMVuln("");
    setAddMemberOpen(false);
    refresh();
  }

  useEffect(refresh, [refresh]);
  useLocalData(refresh);
  useGuideActions({ householdId: id });

  const latestVisit = timeline.find((r) => r.confirmed !== false);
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
            <div className="w-12 h-12 rounded-full bg-bg-deep text-ink flex items-center justify-center mx-auto">
              <Users size={22} />
            </div>
            <h2 className="font-bold text-[18px] text-ink">
              {t.households.notFoundTitle}
            </h2>
            <p className="text-[14px] text-ink-soft">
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
                  <p className="text-[13px] sm:text-[14px] mt-1 text-ink-soft flex flex-wrap items-center gap-x-2 gap-y-0.5">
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
                  { id: "members", label: `${lang === "en" ? "Members" : "Sadasya"} (${members.length})` },
                  { id: "history", label: t.households.tabHistory(timeline.length + activities.length) },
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
              <div className="space-y-5">
                {(profile.household_code || profile.head_name || profile.address || profile.vulnerability_notes) && (
                  <div className="card p-4 text-[13.5px] text-ink-soft flex flex-wrap gap-x-4 gap-y-1.5">
                    {profile.household_code && <span><strong className="text-ink">ID:</strong> {profile.household_code}</span>}
                    {profile.head_name && <span><strong className="text-ink">Head:</strong> {profile.head_name}</span>}
                    {profile.address && <span><strong className="text-ink">Address:</strong> {profile.address}</span>}
                    {profile.vulnerability_notes && (
                      <span className="text-[var(--amber-dk)]">Note: {profile.vulnerability_notes}</span>
                    )}
                  </div>
                )}

                {latestVisit ? (
                  <ContinuityCard
                    continuity={buildContinuity(
                      latestVisit,
                      getVisitBefore(timeline, latestVisit),
                      followUps
                    )}
                    showRecordLink
                  />
                ) : (
                  <p className="card p-5 text-[14px] text-ink-soft">{t.finale.cont.noVisit}</p>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                  <FollowUpPanel
                    householdId={profile.id}
                    actions={followUps}
                    onRefresh={refresh}
                  />
                  <DeliveryCard profile={profile} onScheduled={refresh} />
                </div>

                {referrals.length > 0 && (
                  <div className="card p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <h2 className="font-bold text-[15px] text-ink">Referrals ({referrals.length})</h2>
                      <Link href="/referrals" className="link-more">Manage</Link>
                    </div>
                    {referrals.slice(0, 3).map((r) => (
                      <div key={r.id} className="text-[13px] text-ink-soft flex justify-between gap-2 border-t border-line pt-2">
                        <span>{r.person_name} — {r.facility}</span>
                        <span className="badge badge-grey">{r.status.replace(/_/g, " ")}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Family Members */}
            {activeTab === "members" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-[16px] text-ink">Family Folder Members ({members.length})</h2>
                  <button type="button" onClick={() => setAddMemberOpen(true)} className="btn-accent min-h-[44px] text-[13.5px]">
                    <UserPlus size={16} />
                    <span>Add Member</span>
                  </button>
                </div>

                {members.length === 0 ? (
                  <div className="card p-6 text-center text-[14px] text-ink-soft">
                    No family members added yet. Add members to log NCD/CBAC, Immunisation, TB, or Elderly activities per person.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {members.map((m) => (
                      <div key={m.id} className="card p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-[15.5px] text-ink">{m.name}</h3>
                            <p className="text-[13px] text-ink-soft">
                              {[m.relation, m.age !== undefined ? `${m.age} yrs` : "", m.sex].filter(Boolean).join(" · ")}
                            </p>
                          </div>
                          {m.is_demo && <span className="badge badge-grey">Demo</span>}
                        </div>
                        {m.programme_tags && m.programme_tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {m.programme_tags.map((tag) => (
                              <span key={tag} className="badge badge-teal">{getProgrammeDef(tag).label[lang]}</span>
                            ))}
                          </div>
                        )}
                        {m.vulnerability_notes && (
                          <p className="text-[12.5px] text-[var(--amber-dk)]">{m.vulnerability_notes}</p>
                        )}
                        <div className="pt-1">
                          <Link
                            href={`/programmes?householdId=${encodeURIComponent(profile.id)}&record=1`}
                            className="btn-secondary min-h-[40px] text-[13px]"
                            style={{ textDecoration: "none" }}
                          >
                            Log Programme Activity
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Visit History Timeline */}
            {activeTab === "history" && (
              <div className="space-y-4">
                {timeline.length === 0 ? (
                  <div className="card p-8 text-center">
                    <p className="text-[14px] text-ink-soft">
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
                            className="absolute -left-[22px] top-5 w-3 h-3 rounded-full border-2 border-[var(--bg-white)] bg-[var(--slate)]"
                          />
                          <Link href={recordHref(rec.id)} style={{ textDecoration: "none" }}>
                            <div className="card card-hover p-4 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-[15px] text-ink">
                                  {formatDisplayDate(date)}
                                </span>
                                <InputModeTag mode={rec.input_mode} size="sm" />
                              </div>
                              {rec.raw_narration && (
                                <p className="text-[14px] line-clamp-2 text-ink-soft">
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

      <BottomSheet open={addMemberOpen} onClose={() => setAddMemberOpen(false)} title="Add Family Member">
        <form onSubmit={handleCreateMember} className="space-y-3.5">
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Full Name</span>
            <input className="input-field" value={mName} onChange={(e) => setMName(e.target.value)} required placeholder="e.g. Ramesh Sharma" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Age (years)</span>
              <input type="number" min={0} max={120} className="input-field" value={mAge} onChange={(e) => setMAge(e.target.value)} />
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Sex</span>
              <select className="input-field" value={mSex} onChange={(e) => setMSex(e.target.value as "F" | "M" | "Other")}>
                <option value="F">Female</option>
                <option value="M">Male</option>
                <option value="Other">Other</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Relation in household</span>
            <input className="input-field" value={mRelation} onChange={(e) => setMRelation(e.target.value)} placeholder="e.g. Son / Mother-in-law / Head" />
          </label>
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Primary Focus Programme</span>
            <select className="input-field" value={mTag} onChange={(e) => setMTag(e.target.value as ActivityModule)}>
              {PROGRAMMES.map((p) => (
                <option key={p.module} value={p.module}>{p.label[lang]}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Vulnerability / Access note (optional)</span>
            <input className="input-field" value={mVuln} onChange={(e) => setMVuln(e.target.value)} placeholder="e.g. Mobility assistance needed" />
          </label>
          <button type="submit" className="btn-accent w-full min-h-[52px]">Save Member</button>
        </form>
      </BottomSheet>
    </AppShell>
  );
}
