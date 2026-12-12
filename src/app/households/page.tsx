/**
 * /households – Localized household management with search and responsive cards.
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronRight, Home, MapPin, Plus, Users } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { BottomSheet } from "@/components/ui";
import { createHousehold, listHouseholds, getHouseholdTimeline } from "@/lib/households";
import { getPendingFollowUps } from "@/lib/followups";
import { listMembers } from "@/lib/members";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { formatDisplayDate } from "@/lib/dates";
import { useLocalData } from "@/lib/localData";
import { getTranslations, useAppLang } from "@/lib/i18n";
import type { HouseholdProfile } from "@/lib/types";
import { householdHref } from "@/lib/routes";
import { avatarTone, initials } from "@/lib/avatarTone";

export default function HouseholdsPage() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [profiles, setProfiles] = useState<HouseholdProfile[]>([]);
  const [memberCounts, setMemberCounts] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [registerOpen, setRegisterOpen] = useState(false);

  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newVillage, setNewVillage] = useState("");
  const [newHead, setNewHead] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newVuln, setNewVuln] = useState("");
  const [newConsent, setNewConsent] = useState(true);

  function refresh() {
    seedDemoDataIfNeeded();
    const list = listHouseholds();
    const counts: Record<string, number> = {};
    for (const m of listMembers()) {
      counts[m.household_id] = (counts[m.household_id] ?? 0) + 1;
    }
    setProfiles(list);
    setMemberCounts(counts);
    setLoaded(true);
  }

  useLocalData(refresh);

  const filtered = profiles.filter(
    (p) =>
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.village?.toLowerCase().includes(search.toLowerCase()) ||
      p.household_code?.toLowerCase().includes(search.toLowerCase()) ||
      p.head_name?.toLowerCase().includes(search.toLowerCase())
  );

  function handleRegisterHousehold(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    createHousehold(newName, newVillage.trim() || undefined, false, {
      household_code: newCode,
      head_name: newHead,
      address: newAddress,
      vulnerability_notes: newVuln,
      consent_given: newConsent,
    });
    setNewName("");
    setNewCode("");
    setNewVillage("");
    setNewHead("");
    setNewAddress("");
    setNewVuln("");
    setRegisterOpen(false);
    refresh();
  }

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
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRegisterOpen(true)}
              className="btn-secondary !min-h-[40px] !py-1.5 !px-3 text-[13px] gap-1 whitespace-nowrap"
            >
              <Home size={15} aria-hidden="true" />
              <span className="hidden sm:inline">{lang === "en" ? "Add Home" : "Naya Ghar"}</span>
            </button>
            <Link
              href="/visit"
              className="btn-accent !min-h-[40px] !py-1.5 !px-3.5 text-[13px] gap-1.5 whitespace-nowrap"
              style={{ textDecoration: "none" }}
            >
              <Plus size={16} aria-hidden="true" />
              <span className="hidden sm:inline">{t.ops.ui.newVisitShort}</span>
            </Link>
          </div>
        }
      />

      <main className="page-content space-y-5">
        <div className="space-y-1">
          <p className="label-caps">{t.nav.households}</p>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="page-title">{t.households.title}</h1>
            {loaded && profiles.length > 0 && (
              <p className="page-meta">
                {t.households.showingCount(filtered.length, profiles.length)}
              </p>
            )}
          </div>
        </div>

        {!loaded ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-24 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-8 sm:p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-bg-deep text-ink flex items-center justify-center mx-auto">
              <Users size={22} />
            </div>
            <h2 className="font-bold text-[18px] text-ink">
              {search ? t.households.emptySearchTitle : t.households.emptyTitle}
            </h2>
            <p className="text-[14px] text-ink-soft max-w-sm mx-auto">
              {search ? t.households.emptySearchSubtitle : t.households.emptySubtitle}
            </p>
            {!search && (
              <div className="pt-2">
                <Link href="/visit" className="btn-accent" style={{ textDecoration: "none" }}>
                  {t.households.startFirstVisit}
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
                      className="avatar avatar-lg shrink-0"
                      style={{ background: tone.bg, color: tone.fg }}
                    >
                      {initials(p.name)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-start justify-between gap-1.5 mb-1">
                        <h2 className="font-semibold tracking-tight text-[16px] text-ink truncate min-w-0">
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

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-ink-soft">
                        {p.household_code && <span className="badge badge-grey">{p.household_code}</span>}
                        {memberCounts[p.id] > 0 && <span>{memberCounts[p.id]} members</span>}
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

                    <ChevronRight size={16} className="text-ink-faint shrink-0 mt-1" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      <BottomSheet
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title={lang === "en" ? "Register Household (Family Folder)" : "Naya Ghar Register Karein"}
      >
        <form onSubmit={handleRegisterHousehold} className="space-y-3.5">
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Primary Name / Household Label</span>
            <input className="input-field" value={newName} onChange={(e) => setNewName(e.target.value)} required placeholder="e.g. Sunita Sharma" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Household ID / Code</span>
              <input className="input-field" value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="e.g. RMP-015" />
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Village / Ward</span>
              <input className="input-field" value={newVillage} onChange={(e) => setNewVillage(e.target.value)} placeholder="e.g. Rampur" />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Head of Household</span>
            <input className="input-field" value={newHead} onChange={(e) => setNewHead(e.target.value)} placeholder="Head of family name" />
          </label>
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Address / Landmark</span>
            <input className="input-field" value={newAddress} onChange={(e) => setNewAddress(e.target.value)} placeholder="e.g. East lane near school" />
          </label>
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Vulnerability / Access-Barrier Notes (optional)</span>
            <input className="input-field" value={newVuln} onChange={(e) => setNewVuln(e.target.value)} placeholder="e.g. Seasonal migrant, transport barrier" />
          </label>
          <label className="flex items-start gap-2.5 text-[13.5px] text-ink bg-bg-deep rounded-xl p-3 cursor-pointer">
            <input type="checkbox" checked={newConsent} onChange={(e) => setNewConsent(e.target.checked)} className="w-5 h-5 mt-0.5 shrink-0" />
            <span>Household consented to local follow-up record keeping on this device.</span>
          </label>
          <button type="submit" className="btn-accent w-full min-h-[52px]">Save Household</button>
        </form>
      </BottomSheet>
    </AppShell>
  );
}
