/**
 * /referrals – Universal Referral Management across all ASHA programmes.
 * Supports transport/escort flags, authorised urgency labels, confidential masking,
 * and explicit attendance confirmation before closing or marking attended.
 */

"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRightLeft, CheckCircle2, Eye, EyeOff, FileText, Plus, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { safetyCopy } from "@/lib/clinical/copy";
import { referralSlipHref } from "@/lib/routes";
import { AppShell, TopBar } from "@/components/AppShell";
import { BottomSheet } from "@/components/ui";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { listHouseholds } from "@/lib/households";
import { listMembers } from "@/lib/members";
import { useLocalData } from "@/lib/localData";
import { getProgrammeDef, PROGRAMMES, SENSITIVE_MODULES } from "@/lib/programmes";
import { createReferral, displayReferralReason, listReferrals, updateReferralStatus } from "@/lib/referrals";
import type { ActivityModule, HouseholdProfile, MemberProfile, ReferralRecord, ReferralStatus, ReferralUrgency } from "@/lib/types";
import { useAppLang } from "@/lib/i18n";

const STATUS_BADGE: Record<ReferralStatus, string> = {
  draft: "badge-grey",
  referred: "badge-orange",
  visit_pending: "badge-amber",
  attended: "badge-green",
  follow_up_required: "badge-red",
  closed: "badge-teal",
  unable_to_contact: "badge-grey",
};

function ReferralsInner() {
  const searchParams = useSearchParams();
  const [lang] = useAppLang();
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [households, setHouseholds] = useState<HouseholdProfile[]>([]);
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [filter, setFilter] = useState<"all" | "open" | "attended" | "closed">("all");
  const [revealPrivate, setRevealPrivate] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  // Create form state
  const [householdId, setHouseholdId] = useState("");
  const [memberId, setMemberId] = useState("");
  const [personName, setPersonName] = useState("");
  const [mod, setMod] = useState<ActivityModule>("maternal");
  const [reason, setReason] = useState("");
  const [facility, setFacility] = useState("SHC / AAM");
  const [urgency, setUrgency] = useState<ReferralUrgency>("routine");
  const [transport, setTransport] = useState(false);
  const [escort, setEscort] = useState(false);
  const [followUpDate, setFollowUpDate] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);

  // Attendance confirmation sheet
  const [confirmTarget, setConfirmTarget] = useState<ReferralRecord | null>(null);
  const [outcomeNotes, setOutcomeNotes] = useState("");
  const [attendanceConfirmed, setAttendanceConfirmed] = useState(false);

  function refresh() {
    seedDemoDataIfNeeded();
    setReferrals(listReferrals());
    const hs = listHouseholds();
    setHouseholds(hs);
    setMembers(listMembers());
    if (!householdId && hs[0]) {
      setHouseholdId(hs[0].id);
      setPersonName(hs[0].name);
    }
  }

  useLocalData(refresh);

  useEffect(() => {
    if (searchParams.get("new") === "1") setCreateOpen(true);
  }, [searchParams]);

  const hhMembers = members.filter((m) => m.household_id === householdId);
  const visible = referrals.filter((r) => {
    if (filter === "open") return r.status === "referred" || r.status === "visit_pending" || r.status === "follow_up_required" || r.status === "draft";
    if (filter === "attended") return r.status === "attended";
    if (filter === "closed") return r.status === "closed" || r.status === "unable_to_contact";
    return true;
  });

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!householdId || !personName.trim() || !reason.trim()) return;
    createReferral({
      household_id: householdId,
      member_id: memberId || undefined,
      person_name: personName,
      module: mod,
      reason,
      referral_date: todayISO(),
      facility: facility || "PHC / HWC",
      referring_worker: "ASHA Worker",
      urgency,
      transport_needed: transport,
      escort_needed: escort,
      follow_up_date: followUpDate || undefined,
      private_sensitive: isPrivate || SENSITIVE_MODULES.has(mod),
    });
    setReason("");
    setFollowUpDate("");
    setTransport(false);
    setEscort(false);
    setCreateOpen(false);
    refresh();
  }

  function handleConfirmAttendance(nextStatus: ReferralStatus) {
    if (!confirmTarget) return;
    if ((nextStatus === "attended" || nextStatus === "closed") && !attendanceConfirmed) return;
    updateReferralStatus(confirmTarget.id, nextStatus, {
      attendance_confirmed: attendanceConfirmed,
      outcome_notes: outcomeNotes.trim() || undefined,
    });
    setConfirmTarget(null);
    setOutcomeNotes("");
    setAttendanceConfirmed(false);
    refresh();
  }

  return (
    <AppShell>
      <TopBar
        title={lang === "en" ? "Referrals" : lang === "mr" ? "संदर्भ (Referrals)" : "Referrals"}
        showBack
      />

      <main className="page-content space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="page-title text-[24px] sm:text-[30px]">
              {lang === "en" ? "Universal Referral Tracker" : lang === "mr" ? "संदर्भ व्यवस्थापन" : "Referral Register"}
            </h1>
            <p className="text-[13.5px] text-ink-soft mt-1">
              {lang === "en"
                ? "Track facility referrals, transport/escort support & attendance confirmation. Referrals never close automatically."
                : "Hospital/AAM referral, gadi/saathi madad aur check-up confirmation yahan rakhein."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setRevealPrivate((v) => !v)}
              className="btn-secondary min-h-[44px] text-[13px] px-3"
              aria-pressed={revealPrivate}
            >
              {revealPrivate ? <EyeOff size={15} /> : <Eye size={15} />}
              <span>{revealPrivate ? "Hide private" : "Reveal private"}</span>
            </button>
            <button type="button" onClick={() => setCreateOpen(true)} className="btn-accent min-h-[48px]">
              <Plus size={17} />
              <span>{lang === "en" ? "New Referral" : "Naya Referral"}</span>
            </button>
          </div>
        </div>

        <div className="seg" role="group" aria-label="Filter referrals">
          {(["all", "open", "attended", "closed"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className="seg-btn capitalize"
            >
              {f}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="card p-8 text-center space-y-2">
            <ArrowRightLeft size={24} className="mx-auto text-ink-faint" />
            <p className="font-semibold text-ink">No referrals in this view</p>
            <p className="text-[13px] text-ink-soft">Tap &ldquo;New Referral&rdquo; to log a referral with facility and transport details.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((r) => (
              <div key={r.id} className="card p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-[16px] text-ink">{r.person_name}</h2>
                      <span className={`badge ${STATUS_BADGE[r.status]}`}>{r.status.replace(/_/g, " ")}</span>
                      {r.private_sensitive && <span className="badge badge-grey">Discreet</span>}
                      {r.is_demo && <span className="badge badge-amber">Demo</span>}
                    </div>
                    <p className="text-[14px] text-ink mt-1">{displayReferralReason(r, revealPrivate)}</p>
                    <p className="text-[12.5px] text-ink-soft mt-1">
                      {getProgrammeDef(r.module).label[lang]} · {r.facility} · {formatDisplayDate(r.referral_date)}
                      {r.follow_up_date ? ` · Follow-up: ${formatDisplayDate(r.follow_up_date)}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    {r.transport_needed && <span className="badge badge-teal">Transport</span>}
                    {r.escort_needed && <span className="badge badge-teal">Escort</span>}
                    {r.urgency !== "routine" && <span className="badge badge-orange">{r.urgency.replace("_", " ")}</span>}
                  </div>
                </div>

                {r.outcome_notes && (
                  <p className="text-[13px] rounded-xl bg-bg-deep px-3 py-2 text-ink-soft">
                    Outcome: {r.private_sensitive && !revealPrivate ? "Hidden in discreet mode" : r.outcome_notes}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmTarget(r);
                      setAttendanceConfirmed(Boolean(r.attendance_confirmed));
                      setOutcomeNotes(r.outcome_notes ?? "");
                    }}
                    className="btn-secondary min-h-[44px] text-[13.5px]"
                  >
                    <CheckCircle2 size={15} />
                    <span>Update / Confirm Attendance</span>
                  </button>
                  <Link href={referralSlipHref(r.id)} className="btn-secondary min-h-[44px] text-[13.5px] gap-1.5" style={{ textDecoration: "none" }}>
                    <FileText size={15} />
                    <span>{safetyCopy(lang).slipTitle}</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title="Create Referral">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="rounded-xl bg-[var(--amber-soft)] text-[var(--amber-dk)] p-3 text-[12.5px] flex items-start gap-2">
            <ShieldAlert size={16} className="shrink-0 mt-0.5" />
            <span>Referrals log coordination only. Clinical urgency must follow ANM/CHO/authorised triage guidance.</span>
          </div>

          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Household</span>
            <select
              className="input-field"
              value={householdId}
              onChange={(e) => {
                const id = e.target.value;
                setHouseholdId(id);
                setMemberId("");
                const h = households.find((x) => x.id === id);
                if (h) setPersonName(h.name);
              }}
            >
              {households.map((h) => (
                <option key={h.id} value={h.id}>{h.name}{h.village ? ` (${h.village})` : ""}</option>
              ))}
            </select>
          </label>

          {hhMembers.length > 0 && (
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Individual Member (optional)</span>
              <select
                className="input-field"
                value={memberId}
                onChange={(e) => {
                  const id = e.target.value;
                  setMemberId(id);
                  const m = hhMembers.find((x) => x.id === id);
                  if (m) setPersonName(m.name);
                }}
              >
                <option value="">Household / enter person below</option>
                {hhMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} {m.age ? `(${m.age}y)` : ""}</option>
                ))}
              </select>
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Person Name</span>
            <input className="input-field" value={personName} onChange={(e) => setPersonName(e.target.value)} required />
          </label>

          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Programme</span>
            <select
              className="input-field"
              value={mod}
              onChange={(e) => {
                const next = e.target.value as ActivityModule;
                setMod(next);
                if (SENSITIVE_MODULES.has(next)) setIsPrivate(true);
              }}
            >
              {PROGRAMMES.map((p) => (
                <option key={p.module} value={p.module}>{p.label[lang]}</option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Reason for referral</span>
            <input className="input-field" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. HWC BP check / Sputum microscopy" required />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Facility</span>
              <input className="input-field" value={facility} onChange={(e) => setFacility(e.target.value)} required />
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Follow-up Date</span>
              <input type="date" className="input-field" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Urgency (per authorised protocol)</span>
            <select className="input-field" value={urgency} onChange={(e) => setUrgency(e.target.value as ReferralUrgency)}>
              <option value="routine">Routine</option>
              <option value="priority">Priority</option>
              <option value="urgent_authorised">Urgent (ANM/MO advised)</option>
            </select>
          </label>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-[14px] text-ink min-h-[44px]">
              <input type="checkbox" checked={transport} onChange={(e) => setTransport(e.target.checked)} className="w-5 h-5" />
              <span>Transport needed</span>
            </label>
            <label className="flex items-center gap-2 text-[14px] text-ink min-h-[44px]">
              <input type="checkbox" checked={escort} onChange={(e) => setEscort(e.target.checked)} className="w-5 h-5" />
              <span>Escort needed</span>
            </label>
            <label className="flex items-center gap-2 text-[14px] text-ink min-h-[44px]">
              <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="w-5 h-5" />
              <span>Mask sensitive details</span>
            </label>
          </div>

          <button type="submit" className="btn-accent w-full min-h-[52px]">Save Referral</button>
        </form>
      </BottomSheet>

      <BottomSheet
        open={confirmTarget !== null}
        onClose={() => setConfirmTarget(null)}
        title="Confirm Referral Status"
      >
        {confirmTarget && (
          <div className="space-y-4">
            <p className="text-[14px] text-ink-soft">
              {confirmTarget.person_name} — {confirmTarget.facility}
            </p>
            <label className="flex items-start gap-2.5 text-[14px] text-ink rounded-xl border border-line p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={attendanceConfirmed}
                onChange={(e) => setAttendanceConfirmed(e.target.checked)}
                className="w-5 h-5 mt-0.5"
              />
              <span>I confirmed with the beneficiary or ANM/facility that the person attended.</span>
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Outcome / Notes</span>
              <textarea
                rows={3}
                className="input-field"
                value={outcomeNotes}
                onChange={(e) => setOutcomeNotes(e.target.value)}
                placeholder="Visited facility, ANM advice noted..."
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!attendanceConfirmed}
                onClick={() => handleConfirmAttendance("attended")}
                className="btn-primary min-h-[48px] disabled:opacity-40"
              >
                Mark Attended
              </button>
              <button
                type="button"
                disabled={!attendanceConfirmed}
                onClick={() => handleConfirmAttendance("closed")}
                className="btn-secondary min-h-[48px] disabled:opacity-40"
              >
                Close Referral
              </button>
              <button
                type="button"
                onClick={() => handleConfirmAttendance("follow_up_required")}
                className="btn-secondary min-h-[48px]"
              >
                Follow-up Needed
              </button>
              <button
                type="button"
                onClick={() => handleConfirmAttendance("unable_to_contact")}
                className="btn-secondary min-h-[48px]"
              >
                Unable to Contact
              </button>
            </div>
          </div>
        )}
      </BottomSheet>
    </AppShell>
  );
}

export default function ReferralsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-ink-soft">Loading referrals…</div>}>
      <ReferralsInner />
    </Suspense>
  );
}
