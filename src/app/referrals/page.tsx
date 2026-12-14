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
import { companionSaved } from "@/lib/db/localStore";
import { useLocalData } from "@/lib/localData";
import { getProgrammeDef, PROGRAMMES, SENSITIVE_MODULES } from "@/lib/programmes";
import { createReferral, displayReferralReason, listReferrals, updateReferralStatus } from "@/lib/referrals";
import type { ActivityModule, HouseholdProfile, MemberProfile, ReferralRecord, ReferralStatus, ReferralUrgency } from "@/lib/types";
import { useAppLang } from "@/lib/i18n";
import { REFERRAL_STATUS_WORD, titleIn, ui, type UiWord } from "@/lib/uiWords";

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
  const [tickFirst, setTickFirst] = useState(false);
  const [notice, setNotice] = useState<"saved" | "updated" | "failed" | null>(null);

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

  /** Says so only once the phone has really kept it. */
  async function keep(write: () => unknown, done: "saved" | "updated") {
    try {
      write();
      await companionSaved();
      setNotice(done);
    } catch {
      setNotice("failed");
    }
    setFilter("all"); // never hide what was just saved
    refresh();
    window.scrollTo({ top: 0 });
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!householdId || !personName.trim() || !reason.trim()) return;
    const write = () => createReferral({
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
    setIsPrivate(false);
    setCreateOpen(false);
    void keep(write, "saved");
  }

  function handleConfirmAttendance(nextStatus: ReferralStatus) {
    if (!confirmTarget) return;
    if ((nextStatus === "attended" || nextStatus === "closed") && !attendanceConfirmed) return setTickFirst(true);
    const id = confirmTarget.id;
    const patch = { attendance_confirmed: attendanceConfirmed, outcome_notes: outcomeNotes.trim() || undefined };
    setConfirmTarget(null);
    setOutcomeNotes("");
    setAttendanceConfirmed(false);
    void keep(() => updateReferralStatus(id, nextStatus, patch), "updated");
  }

  return (
    <AppShell>
      <TopBar
        title={ui(lang, "Referrals")}
        showBack
      />

      <main className="page-content space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="page-title text-[24px] sm:text-[30px]">
              {ui(lang, "Referrals")}
            </h1>
            <p className="text-[13.5px] text-ink-soft mt-1">
              {ui(lang, "Who was sent where, and whether they were seen. Nothing closes by itself.")}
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
              <span>{ui(lang, revealPrivate ? "Hide private" : "Show private")}</span>
            </button>
            <button type="button" onClick={() => setCreateOpen(true)} className="btn-accent min-h-[48px]">
              <Plus size={17} />
              <span>{ui(lang, "New referral")}</span>
            </button>
          </div>
        </div>

        {notice && (
          <p role={notice === "failed" ? "alert" : "status"} className={`card p-4 text-[15px] font-semibold ${notice === "failed" ? "text-[var(--red-dk)]" : "text-ink"}`}>
            {ui(lang, notice === "saved" ? "Referral saved." : notice === "updated" ? "Status updated." : "Not saved. Please try again.")}
          </p>
        )}

        <div className="seg" role="group" aria-label={ui(lang, "Referrals")}>
          {(["all", "open", "attended", "closed"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className="seg-btn capitalize"
            >
              {ui(lang, { all: "All", open: "Open", attended: "Seen", closed: "Closed" }[f] as UiWord)}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="card p-8 text-center space-y-2">
            <ArrowRightLeft size={24} className="mx-auto text-ink-faint" />
            <p className="font-semibold text-ink">{ui(lang, "No referrals here")}</p>
            <p className="text-[13px] text-ink-soft">{ui(lang, "Tap “New referral” to add one.")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((r) => (
              <div key={r.id} className="card p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-[16px] text-ink">{r.person_name}</h2>
                      <span className={`badge ${STATUS_BADGE[r.status]}`}>{ui(lang, REFERRAL_STATUS_WORD[r.status])}</span>
                      {r.private_sensitive && <span className="badge badge-grey">{ui(lang, "Private")}</span>}
                      {r.is_demo && <span className="badge badge-amber">{ui(lang, "Demo")}</span>}
                    </div>
                    <p className="text-[14px] text-ink mt-1">{titleIn(lang, displayReferralReason(r, revealPrivate))}</p>
                    <p className="text-[12.5px] text-ink-soft mt-1">
                      {getProgrammeDef(r.module).label[lang]} · {r.facility} · {formatDisplayDate(r.referral_date)}
                      {r.follow_up_date ? ` · ${ui(lang, "Follow-up")}: ${formatDisplayDate(r.follow_up_date)}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    {r.transport_needed && <span className="badge badge-teal">{ui(lang, "Transport needed")}</span>}
                    {r.escort_needed && <span className="badge badge-teal">{ui(lang, "Escort needed")}</span>}
                    {r.urgency !== "routine" && <span className="badge badge-orange">{ui(lang, r.urgency === "priority" ? "Priority" : "Urgent")}</span>}
                  </div>
                </div>

                {r.outcome_notes && (
                  <p className="text-[13px] rounded-xl bg-bg-deep px-3 py-2 text-ink-soft">
                    {ui(lang, "Outcome")}: {r.private_sensitive && !revealPrivate ? ui(lang, "Hidden") : r.outcome_notes}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmTarget(r);
                      setTickFirst(false);
                      setNotice(null);
                      setAttendanceConfirmed(Boolean(r.attendance_confirmed));
                      setOutcomeNotes(r.outcome_notes ?? "");
                    }}
                    className="btn-secondary min-h-[44px] text-[13.5px]"
                  >
                    <CheckCircle2 size={15} />
                    <span>{ui(lang, "Update status")}</span>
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

      <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title={ui(lang, "New referral")}>
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="rounded-xl bg-[var(--amber-soft)] text-[var(--amber-dk)] p-3 text-[12.5px] flex items-start gap-2">
            <ShieldAlert size={16} className="shrink-0 mt-0.5" />
            <span>{ui(lang, "This only keeps a note. How urgent it is must come from the ANM, CHO or doctor.")}</span>
          </div>

          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">{ui(lang, "Household")}</span>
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
              <span className="text-[13px] font-semibold text-ink">{ui(lang, "Family member (optional)")}</span>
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
                <option value="">{ui(lang, "Write the name below")}</option>
                {hhMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} {m.age ? `(${m.age})` : ""}</option>
                ))}
              </select>
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">{ui(lang, "Person's name")}</span>
            <input className="input-field" value={personName} onChange={(e) => setPersonName(e.target.value)} required />
          </label>

          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">{ui(lang, "Programme")}</span>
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
            <span className="text-[13px] font-semibold text-ink">{ui(lang, "Reason for referral")}</span>
            <input className="input-field" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={ui(lang, "e.g. BP check")} required />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">{ui(lang, "Hospital or centre")}</span>
              <input className="input-field" value={facility} onChange={(e) => setFacility(e.target.value)} required />
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">{ui(lang, "Follow-up date")}</span>
              <input type="date" className="input-field" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">{ui(lang, "How urgent (as the ANM or doctor said)")}</span>
            <select className="input-field" value={urgency} onChange={(e) => setUrgency(e.target.value as ReferralUrgency)}>
              <option value="routine">{ui(lang, "Routine")}</option>
              <option value="priority">{ui(lang, "Priority")}</option>
              <option value="urgent_authorised">{ui(lang, "Urgent")}</option>
            </select>
          </label>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-[14px] text-ink min-h-[44px]">
              <input type="checkbox" checked={transport} onChange={(e) => setTransport(e.target.checked)} className="w-5 h-5" />
              <span>{ui(lang, "Transport needed")}</span>
            </label>
            <label className="flex items-center gap-2 text-[14px] text-ink min-h-[44px]">
              <input type="checkbox" checked={escort} onChange={(e) => setEscort(e.target.checked)} className="w-5 h-5" />
              <span>{ui(lang, "Escort needed")}</span>
            </label>
            <label className="flex items-center gap-2 text-[14px] text-ink min-h-[44px]">
              <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="w-5 h-5" />
              <span>{ui(lang, "Hide private details")}</span>
            </label>
          </div>

          <button type="submit" className="btn-accent w-full min-h-[52px]">{ui(lang, "Save")}</button>
        </form>
      </BottomSheet>

      <BottomSheet
        open={confirmTarget !== null}
        onClose={() => setConfirmTarget(null)}
        title={ui(lang, "Update status")}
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
                onChange={(e) => {
                  setAttendanceConfirmed(e.target.checked);
                  setTickFirst(false);
                }}
                className="w-5 h-5 mt-0.5"
              />
              <span>{ui(lang, "I checked with the person or the ANM: they were seen.")}</span>
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">{ui(lang, "Notes")}</span>
              <textarea
                rows={3}
                className="input-field"
                value={outcomeNotes}
                onChange={(e) => setOutcomeNotes(e.target.value)}
                placeholder={ui(lang, "What did the hospital or ANM say?")}
              />
            </label>
            {tickFirst && (
              <p role="alert" className="text-[14px] font-semibold text-[var(--red-dk)]">
                {ui(lang, "First tick the box above: you checked that they were seen.")}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleConfirmAttendance("attended")}
                className="btn-primary min-h-[48px]"
              >
                {ui(lang, "Seen")}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmAttendance("closed")}
                className="btn-secondary min-h-[48px]"
              >
                {ui(lang, "Close referral")}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmAttendance("follow_up_required")}
                className="btn-secondary min-h-[48px]"
              >
                {ui(lang, "Follow-up needed")}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmAttendance("unable_to_contact")}
                className="btn-secondary min-h-[48px]"
              >
                {ui(lang, "Could not reach")}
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
    <Suspense fallback={null}>
      <ReferralsInner />
    </Suspense>
  );
}
