/**
 * /households/[id] – Central Household Continuity Timeline.
 * Shows:
 * 1. Household profile + sample/demo badge if applicable
 * 2. Previous confirmed visit summary & recorded measurements
 * 3. Pending & completed follow-up actions + speech/manual follow-up creator
 * 4. Primary CTA to record a new visit for this household (/visit?householdId=...)
 * 5. Chronological visit history timeline
 */

"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { FollowUpPanel } from "@/components/FollowUpPanel";
import { InputModeTag } from "@/components/InputModeTag";
import { Avatar, Button, Card, EmptyState } from "@/components/ui";
import {
  getHousehold,
  getHouseholdTimeline,
  getPreviousConfirmedVisit,
} from "@/lib/households";
import { listFollowUps } from "@/lib/followups";
import { formatDisplayDate } from "@/lib/dates";
import { useAppLang } from "@/lib/i18n";
import type { FollowUpAction, HouseholdProfile, VisitRecord } from "@/lib/types";

export default function HouseholdDetailPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";
  const [lang] = useAppLang();

  const [profile, setProfile] = useState<HouseholdProfile | null>(null);
  const [timeline, setTimeline] = useState<VisitRecord[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpAction[]>([]);
  const [loaded, setLoaded] = useState(false);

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

  return (
    <>
      <AppHeader
        title={profile?.name ?? "Household"}
        subtitle="Household timeline"
        showBack
        showHome
      />

      <main className="max-w-[480px] mx-auto px-5 py-6 space-y-6 screen-enter">
        {!loaded ? (
          <Card className="py-10 text-center text-body text-ink-soft">
            Loading…
          </Card>
        ) : !profile ? (
          <EmptyState
            hindiTitle="Parivar nahi mila"
            englishSubtitle="Household profile not found."
            action={
              <Link href="/households" className="block">
                <Button fullWidth>← All households</Button>
              </Link>
            }
          />
        ) : (
          <>
            {/* Profile Header Card */}
            <Card raised className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={profile.name} size="lg" />
                <div className="min-w-0">
                  <h2 className="text-h1 text-ink break-words">
                    {profile.name}
                  </h2>
                  <p className="text-secondary text-ink-soft">
                    {timeline.length}{" "}
                    {timeline.length === 1 ? "visit" : "visits"} recorded
                    {profile.village ? ` · ${profile.village}` : ""}
                  </p>
                </div>
              </div>
              {profile.is_demo && (
                <span className="rounded-full bg-[#FCEFD2] text-[#7A4B00] px-3 py-1 text-caption font-semibold shrink-0">
                  Sample / Demo
                </span>
              )}
            </Card>

            {/* Primary CTA: Record new visit for this household */}
            <Link href={`/visit?householdId=${profile.id}`} className="block">
              <Button size="lg" fullWidth>
                +{" "}
                {lang === "en"
                  ? "Record today's visit"
                  : lang === "mr"
                  ? "आजची भेट नोंदवा"
                  : "Aaj ka naya daura darj karein"}
              </Button>
            </Link>

            {/* Previous Confirmed Visit */}
            {previousVisit && (
              <Card className="space-y-3 bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-h2 font-bold text-ink">
                      {lang === "en"
                        ? "Previous confirmed visit"
                        : lang === "mr"
                        ? "मागील नोंदवलेली भेट"
                        : "Pichhli pakki visit"}
                    </h3>
                    <p className="text-caption text-ink-soft">
                      {formatDisplayDate(
                        previousVisit.values?.visit_date ??
                          previousVisit.visit_date
                      )}
                    </p>
                  </div>
                  <InputModeTag mode={previousVisit.input_mode} size="sm" />
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-secondary">
                  <div className="rounded-input bg-bg p-3">
                    <p className="text-caption text-ink-soft">Month</p>
                    <p className="font-bold text-ink">
                      {previousVisit.values?.pregnancy_month ?? "—"}
                    </p>
                  </div>
                  <div className="rounded-input bg-bg p-3">
                    <p className="text-caption text-ink-soft">Weight</p>
                    <p className="font-bold text-ink">
                      {previousVisit.values?.weight_kg !== undefined
                        ? `${previousVisit.values.weight_kg} kg`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-input bg-bg p-3">
                    <p className="text-caption text-ink-soft">Iron</p>
                    <p className="font-bold text-ink">
                      {previousVisit.values?.iron_given === true
                        ? "Yes"
                        : previousVisit.values?.iron_given === false
                        ? "No"
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-input bg-bg p-3">
                    <p className="text-caption text-ink-soft">Hemoglobin</p>
                    <p className="font-bold text-ink">
                      {previousVisit.values?.hemoglobin === "not_recorded"
                        ? "Not recorded"
                        : previousVisit.values?.hemoglobin !== undefined
                        ? `${previousVisit.values.hemoglobin} g/dL`
                        : "—"}
                    </p>
                  </div>
                </div>
              </Card>
            )}

            {/* Follow-up actions & next-visit creator */}
            <FollowUpPanel
              householdId={profile.id}
              actions={followUps}
              onRefresh={refresh}
            />

            {/* Chronological Visit Timeline */}
            <section className="space-y-3">
              <h3 className="text-h2 font-bold text-ink">
                {lang === "en"
                  ? "Visit timeline"
                  : lang === "mr"
                  ? "भेटींचा इतिहास"
                  : "Visit history"}
              </h3>

              <ul className="space-y-3">
                {timeline.map((rec) => {
                  const date = rec.values?.visit_date ?? rec.visit_date;
                  return (
                    <li key={rec.id}>
                      <Link href={`/registers/${rec.id}`} className="block group">
                        <Card className="space-y-2 group-hover:border-primary transition-colors">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-body font-bold text-ink">
                              {formatDisplayDate(date)}
                            </p>
                            <InputModeTag mode={rec.input_mode} size="sm" />
                          </div>
                          {rec.raw_narration && (
                            <p className="text-caption text-ink-soft line-clamp-2">
                              {rec.raw_narration}
                            </p>
                          )}
                        </Card>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          </>
        )}
      </main>
    </>
  );
}

