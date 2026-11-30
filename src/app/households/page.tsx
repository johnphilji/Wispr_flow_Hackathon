/**
 * /households – Household management with search and rich cards.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell, TopBar } from "@/components/AppShell";
import { listHouseholds, getHouseholdTimeline, HOUSEHOLDS_STORAGE_KEY } from "@/lib/households";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { getPendingFollowUps } from "@/lib/followups";
import { formatDisplayDate } from "@/lib/dates";
import type { HouseholdProfile, VisitRecord } from "@/lib/types";

function PlusIcon() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  );
}
function ChevronRightIcon() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6"/>
    </svg>
  );
}
function SearchIcon() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  );
}

function HouseholdCard({ profile }: { profile: HouseholdProfile }) {
  const visits = getHouseholdTimeline(profile.id);
  const pending = getPendingFollowUps(profile.id);
  const latest = visits[0];
  const lastDate = latest?.values?.visit_date ?? latest?.visit_date;
  const initials = profile.name.slice(0, 2).toUpperCase();

  const avatarColors = [
    { bg: "var(--teal-50)", color: "var(--teal-800)" },
    { bg: "var(--peach)", color: "#92400E" },
    { bg: "var(--lavender)", color: "#4B45A6" },
    { bg: "var(--mint)", color: "var(--teal-800)" },
  ];
  const color = avatarColors[profile.name.charCodeAt(0) % avatarColors.length];

  return (
    <Link href={`/households/${profile.id}`} style={{ textDecoration: "none" }}>
      <div className="card card-hover p-4 flex items-start gap-4">
        {/* Avatar */}
        <div className="avatar avatar-lg font-bold shrink-0" style={{ background: color.bg, color: color.color }}>
          {initials}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h2 className="font-bold text-[16px] truncate" style={{ color: "var(--text-primary)" }}>
              {profile.name}
            </h2>
            <div className="flex items-center gap-2 shrink-0">
              {profile.is_demo && (
                <span className="badge badge-grey text-[11px]">Demo</span>
              )}
              {pending.length > 0 && (
                <span className="badge badge-orange">{pending.length} pending</span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-1">
            <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
              {visits.length} visit{visits.length !== 1 ? "s" : ""}
            </span>
            {lastDate && (
              <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                · Last: {formatDisplayDate(lastDate)}
              </span>
            )}
            {profile.village && (
              <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                📍 {profile.village}
              </span>
            )}
          </div>
        </div>

        <div className="shrink-0 mt-1" style={{ color: "var(--text-muted)" }}>
          <ChevronRightIcon />
        </div>
      </div>
    </Link>
  );
}

export default function HouseholdsPage() {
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

  const filtered = profiles.filter(p =>
    !search || p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.village?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell>
      <TopBar
        title="Households"
        search={{ value: search, onChange: setSearch, placeholder: "Search household or name…" }}
        actions={
          <Link href="/visit">
            <button className="btn-primary text-[14px] px-4 py-2 min-h-[40px] gap-1.5">
              <PlusIcon />
              <span className="hidden sm:inline">New Visit</span>
            </button>
          </Link>
        }
      />

      <main className="page-content">
        {/* Summary */}
        {loaded && profiles.length > 0 && (
          <div className="flex items-center justify-between mb-5">
            <p className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
              {filtered.length} of {profiles.length} household{profiles.length !== 1 ? "s" : ""}
            </p>
          </div>
        )}

        {!loaded ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-24 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center animate-fade-in">
            <div className="text-5xl mb-4">🏠</div>
            <h3 className="font-bold text-[18px] mb-2" style={{ color: "var(--text-primary)" }}>
              {search ? "No households match your search" : "No households yet"}
            </h3>
            <p className="text-[14px] mb-5" style={{ color: "var(--text-secondary)" }}>
              {search ? "Try a different name." : "Start your first visit to automatically create a household profile."}
            </p>
            {!search && (
              <Link href="/visit">
                <button className="btn-primary">Start First Visit</button>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 stagger">
            {filtered.map(p => <HouseholdCard key={p.id} profile={p} />)}
          </div>
        )}
      </main>
    </AppShell>
  );
}
