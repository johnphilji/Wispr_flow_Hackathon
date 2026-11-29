/**
 * /households – Persistent household profiles list with visit & pending follow-up counts.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { Avatar, Button, EmptyState } from "@/components/ui";
import { useAppLang } from "@/lib/i18n";
import {
  getHouseholdTimeline,
  listHouseholds,
  HOUSEHOLDS_STORAGE_KEY,
} from "@/lib/households";
import { getPendingFollowUps } from "@/lib/followups";
import { formatDisplayDate } from "@/lib/dates";
import type { HouseholdProfile } from "@/lib/types";

export default function HouseholdsPage() {
  const [lang] = useAppLang();
  const [profiles, setProfiles] = useState<HouseholdProfile[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setProfiles(listHouseholds());
    setLoaded(true);

    function onStorage(e: StorageEvent) {
      if (e.key === HOUSEHOLDS_STORAGE_KEY || e.key === null) {
        setProfiles(listHouseholds());
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const title =
    lang === "en"
      ? "Households"
      : lang === "mr"
      ? "कुटुंबे (Households)"
      : "Parivar / Households";

  return (
    <>
      <AppHeader title={title} showBack showHome />

      <main className="max-w-[480px] mx-auto px-5 py-5 screen-enter">
        {!loaded ? (
          <div className="space-y-3 mt-2">
            {[1,2,3].map(i => (
              <div key={i} className="rounded-[20px] border border-line bg-surface-raised h-24 animate-pulse" />
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <EmptyState
            hindiTitle={
              lang === "en" ? "No households yet" : "Abhi koi parivar darj nahi"
            }
            englishSubtitle={
              lang === "en"
                ? "Record your first visit to create a household timeline."
                : "Pehla daura darj karein."
            }
            action={
              <Link href="/visit" className="block">
                <Button size="lg" fullWidth>
                  {lang === "en" ? "Start first visit" : "Pehla daura shuru karein"}
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                <p className="text-[17px] font-bold text-ink">
                  {profiles.length} {profiles.length === 1 ? "household" : "households"}
                </p>
                <p className="text-caption text-ink-soft">Tap to view visit history</p>
              </div>
              <Link href="/visit">
                <Button size="md">+ New visit</Button>
              </Link>
            </div>

            <ul className="space-y-3" aria-label="Household profiles">
              {profiles.map((p) => {
                const visits = getHouseholdTimeline(p.id);
                const latest = visits[0];
                const pending = getPendingFollowUps(p.id);
                const latestDate =
                  latest?.values?.visit_date ?? latest?.visit_date;

                return (
                  <li key={p.id}>
                    <Link href={`/households/${p.id}`} className="block group">
                      <div className="rounded-[20px] border border-line bg-surface-raised shadow-card group-hover:border-primary group-hover:shadow-warm transition-all duration-150 p-4">
                        <div className="flex items-start gap-3.5">
                          <Avatar name={p.name} />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                              <h2 className="text-[17px] font-bold text-ink break-words">{p.name}</h2>
                              {p.is_demo && (
                                <span className="rounded-full bg-[#FCEFD2] text-[#7A4B00] px-2.5 py-0.5 text-[12px] font-semibold">
                                  Demo
                                </span>
                              )}
                            </div>
                            <p className="text-[14px] text-ink-soft">
                              {visits.length} {visits.length === 1 ? "visit" : "visits"}
                              {latestDate ? ` · Last: ${formatDisplayDate(latestDate)}` : ""}
                            </p>
                            {pending.length > 0 && (
                              <div className="mt-2">
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#FCEFD2] border border-[#F0D89A] text-[#7A4B00] px-3 py-1 text-[12px] font-semibold">
                                  <span>⏳</span>
                                  {pending.length} pending follow-up{pending.length === 1 ? "" : "s"}
                                </span>
                              </div>
                            )}
                          </div>
                          <span className="text-ink-faint group-hover:text-primary transition-colors mt-1 shrink-0">›</span>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </main>
    </>
  );
}

