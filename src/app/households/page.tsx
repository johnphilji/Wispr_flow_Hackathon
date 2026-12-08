/**
 * /households – Localized household management with search and responsive cards.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, MapPin, Plus, Users } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { listHouseholds, getHouseholdTimeline, HOUSEHOLDS_STORAGE_KEY } from "@/lib/households";
import { getPendingFollowUps } from "@/lib/followups";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { formatDisplayDate } from "@/lib/dates";
import { getTranslations, useAppLang } from "@/lib/i18n";
import type { HouseholdProfile } from "@/lib/types";
import { householdHref } from "@/lib/routes";
import { avatarTone, initials } from "@/lib/avatarTone";

export default function HouseholdsPage() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [profiles, setProfiles] = useState<HouseholdProfile[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState("");

  function refresh() {
    seedDemoDataIfNeeded();
    setProfiles(listHouseholds());
    setLoaded(true);
  }

  useEffect(() => {
    refresh();
    function onStorage(e: StorageEvent) {
      if (e.key === HOUSEHOLDS_STORAGE_KEY || e.key === null) refresh();
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const filtered = profiles.filter(
    (p) =>
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.village?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell>
      <TopBar
        title={t.households.title}
        search={{
          value: search,
          onChange: setSearch,
          placeholder: t.households.searchPlaceholder,
        }}
        actions={
          <Link href="/visit">
            <button type="button" className="btn-primary text-[13px] px-3 sm:px-4 py-2 min-h-[38px] gap-1">
              <Plus size={16} />
              <span className="hidden sm:inline">{t.nav.visits}</span>
            </button>
          </Link>
        }
      />

      <main className="page-content">
        {loaded && profiles.length > 0 && (
          <div className="mb-4">
            <p className="text-[13px] text-[#71817B]">
              {t.households.showingCount(filtered.length, profiles.length)}
            </p>
          </div>
        )}

        {!loaded ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-24 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-8 sm:p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#EAF4F0] text-[#176B62] flex items-center justify-center mx-auto">
              <Users size={22} />
            </div>
            <h2 className="font-bold text-[18px] text-[#243431]">
              {search ? t.households.emptySearchTitle : t.households.emptyTitle}
            </h2>
            <p className="text-[14px] text-[#71817B] max-w-sm mx-auto">
              {search ? t.households.emptySearchSubtitle : t.households.emptySubtitle}
            </p>
            {!search && (
              <div className="pt-2">
                <Link href="/visit">
                  <button type="button" className="btn-primary">
                    {t.households.startFirstVisit}
                  </button>
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
            {filtered.map((p) => {
              const visits = getHouseholdTimeline(p.id);
              const pending = getPendingFollowUps(p.id);
              const latest = visits[0];
              const lastDate = latest?.values?.visit_date ?? latest?.visit_date;
              const tone = avatarTone(p.name);

              return (
                <Link
                  key={p.id}
                  href={householdHref(p.id)}
                  style={{ textDecoration: "none" }}
                  className="min-w-0"
                >
                  <div className="card card-hover p-4 sm:p-5 flex items-start gap-3.5 min-w-0 h-full">
                    <div
                      className="avatar avatar-lg font-extrabold shrink-0"
                      style={{ background: tone.bg, color: tone.fg }}
                    >
                      {initials(p.name)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-start justify-between gap-1.5 mb-1">
                        <h2 className="font-extrabold tracking-tight text-[16px] text-[#10231F] truncate min-w-0">
                          {p.name}
                        </h2>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {p.is_demo && (
                            <span className="badge badge-grey text-[11px]">
                              {t.dashboard.demoBadge}
                            </span>
                          )}
                          {pending.length > 0 && (
                            <span className="badge badge-orange">
                              {t.households.pendingBadge(pending.length)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[#71817B]">
                        <span>{t.households.visitsCount(visits.length)}</span>
                        {lastDate && (
                          <span>
                            · {t.households.lastPrefix} {formatDisplayDate(lastDate)}
                          </span>
                        )}
                        {p.village && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={12} />
                            {p.village}
                          </span>
                        )}
                      </div>
                    </div>

                    <ChevronRight size={16} className="text-[#9CACA6] shrink-0 mt-1" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </AppShell>
  );
}
