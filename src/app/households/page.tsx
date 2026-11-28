/**
 * /households – Persistent household profiles list with visit & pending follow-up counts.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { Avatar, Button, Card, EmptyState } from "@/components/ui";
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

      <main className="max-w-[480px] mx-auto px-5 py-6 space-y-5 screen-enter">
        {!loaded ? (
          <Card className="py-10 text-center text-body text-ink-soft">
            Loading…
          </Card>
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
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-secondary font-semibold text-ink-soft">
                {profiles.length}{" "}
                {profiles.length === 1 ? "household" : "households"}
              </p>
              <Link href="/visit">
                <Button size="md">+ Naya daura</Button>
              </Link>
            </div>

            <ul className="space-y-3">
              {profiles.map((p) => {
                const visits = getHouseholdTimeline(p.id);
                const latest = visits[0];
                const pending = getPendingFollowUps(p.id);
                const latestDate =
                  latest?.values?.visit_date ?? latest?.visit_date;

                return (
                  <li key={p.id}>
                    <Link href={`/households/${p.id}`} className="block group">
                      <Card
                        raised
                        className="min-h-[64px] flex items-start gap-3.5 group-hover:border-primary transition-colors"
                      >
                        <Avatar name={p.name} />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-h2 font-bold text-ink break-words">
                              {p.name}
                            </h2>
                            {p.is_demo && (
                              <span className="rounded-full bg-[#FCEFD2] text-[#7A4B00] px-2.5 py-0.5 text-caption font-semibold">
                                Demo data
                              </span>
                            )}
                          </div>

                          <p className="text-secondary text-ink-soft">
                            {visits.length}{" "}
                            {visits.length === 1 ? "visit" : "visits"}
                            {latestDate
                              ? ` · Last: ${formatDisplayDate(latestDate)}`
                              : ""}
                          </p>

                          {pending.length > 0 && (
                            <span className="inline-flex items-center rounded-full bg-[#FCEFD2] text-[#7A4B00] px-3 py-1 text-caption font-semibold">
                              {pending.length} pending follow-up
                              {pending.length === 1 ? "" : "s"}
                            </span>
                          )}
                        </div>
                      </Card>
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

