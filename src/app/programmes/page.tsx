/**
 * /programmes – Unified Universal Activity Engine across all ASHA responsibilities:
 * Maternal, HBNC/HBYC, Immunisation, Family Planning, NCD/CBAC, Communicable Diseases,
 * Adolescent & Social/GBV (discreet), Nutrition & WASH.
 *
 * Role boundary: Informational & workflow support only. No clinical diagnoses, no vaccine
 * eligibility decisions, no medicine prescribing, and discreet privacy masking by default.
 */

"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, Mic, MicOff, Plus, ShieldAlert } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { BottomSheet } from "@/components/ui";
import { listActivities, recordActivity } from "@/lib/activities";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { listHouseholds } from "@/lib/households";
import { useAppLang } from "@/lib/i18n";
import { useLocalData } from "@/lib/localData";
import { listMembers } from "@/lib/members";
import {
  buildHbycSchedule,
  CBAC_CHECKLIST_ITEMS,
  getProgrammeDef,
  maskIfSensitive,
  PROGRAMMES,
  SENSITIVE_MODULES,
  UIP_REFERENCE_MILESTONES,
} from "@/lib/programmes";
import { createReferral } from "@/lib/referrals";
import { describeFields, formCopy } from "@/lib/forms/copy";
import { FORMS } from "@/lib/forms/schemas";
import { recordFormHref } from "@/lib/routes";
import { useVoiceSession } from "@/lib/useVoiceSession";
import type { ActivityModule, HouseholdProfile, InputMode, MemberProfile, UniversalActivity } from "@/lib/types";

const MODULE_SET = new Set<string>(PROGRAMMES.map((p) => p.module));

function ProgrammesInner() {
  const searchParams = useSearchParams();
  const [lang] = useAppLang();
  const [activeMod, setActiveMod] = useState<ActivityModule>("ncd_cbac");
  const [activities, setActivities] = useState<UniversalActivity[]>([]);
  const [households, setHouseholds] = useState<HouseholdProfile[]>([]);
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [revealPrivate, setRevealPrivate] = useState(false);

  // Modal state for Universal Activity recorder
  const [sheetOpen, setSheetOpen] = useState(false);
  const [householdId, setHouseholdId] = useState("");
  const [memberId, setMemberId] = useState("");
  const [subtype, setSubtype] = useState("");
  const [occurredAt, setOccurredAt] = useState(todayISO());
  const [notes, setNotes] = useState("");
  const [inputMode, setInputMode] = useState<InputMode>("typed");
  const voice = useVoiceSession({
    lang,
    mode: "single",
    onEvent: (ev) => {
      if (ev.kind === "final" && ev.text.trim()) {
        setNotes((prev) => (prev ? `${prev} ${ev.text.trim()}` : ev.text.trim()));
        setInputMode((m) => (m === "typed" ? "microphone" : m));
      }
    },
  });
  const [cbacFlags, setCbacFlags] = useState<Record<string, boolean>>({});
  const [vaccineRef, setVaccineRef] = useState<string>(UIP_REFERENCE_MILESTONES[0]);
  const [followUpRequired, setFollowUpRequired] = useState(false);
  const [followUpDate, setFollowUpDate] = useState("");
  const [createReferralToo, setCreateReferralToo] = useState(false);
  const [referralFacility, setReferralFacility] = useState("SHC / AAM");
  const [privateSensitive, setPrivateSensitive] = useState(false);
  const [consentChecked, setConsentChecked] = useState(true);
  const [confirmedSave, setConfirmedSave] = useState(false);

  function refresh() {
    seedDemoDataIfNeeded();
    setActivities(listActivities());
    const hs = listHouseholds();
    setHouseholds(hs);
    setMembers(listMembers());
    if (!householdId && hs[0]) setHouseholdId(hs[0].id);
  }

  useLocalData(refresh);

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && MODULE_SET.has(tab)) setActiveMod(tab as ActivityModule);
    const hh = searchParams.get("householdId");
    if (hh) setHouseholdId(hh);
    if (searchParams.get("record") === "1") setSheetOpen(true);
  }, [searchParams]);

  const def = getProgrammeDef(activeMod);
  const voiceForm = FORMS.find((f) => f.module === activeMod);
  useEffect(() => {
    setSubtype(def.subtypes[0]?.id ?? "general");
    setPrivateSensitive(Boolean(def.sensitiveByDefault));
    setConfirmedSave(false);
  }, [activeMod, def]);

  const modActivities = activities.filter((a) => a.module === activeMod);
  const hhMembers = members.filter((m) => m.household_id === householdId);
  const selectedHousehold = households.find((h) => h.id === householdId);
  const hbycPreview =
    activeMod === "hbnc_hbyc" && selectedHousehold?.delivery_date
      ? buildHbycSchedule(selectedHousehold.delivery_date)
      : [];

  function handleDictateNotes() {
    if (!voice.supported) return;
    if (voice.active) voice.stop();
    else voice.start();
  }

  function handleRecordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmedSave || !householdId) return;
    if (SENSITIVE_MODULES.has(activeMod) && !consentChecked) return;

    const chosenMember = hhMembers.find((m) => m.id === memberId);
    const personName = chosenMember?.name ?? selectedHousehold?.name ?? "Household member";
    const isPrivate = privateSensitive || SENSITIVE_MODULES.has(activeMod);

    const fields: Record<string, string | number | boolean | undefined> = {};
    if (activeMod === "ncd_cbac") {
      for (const item of CBAC_CHECKLIST_ITEMS) {
        if (cbacFlags[item.id]) fields[item.id] = true;
      }
    }
    if (activeMod === "immunisation") {
      fields.mcp_milestone_ref = vaccineRef;
    }

    let referralId: string | undefined;
    if (createReferralToo) {
      const ref = createReferral({
        household_id: householdId,
        member_id: chosenMember?.id,
        person_name: personName,
        module: activeMod,
        reason: notes.trim() || `${def.subtypes.find((s) => s.id === subtype)?.label.en ?? subtype} referral`,
        referral_date: occurredAt,
        facility: referralFacility || "SHC / AAM",
        referring_worker: "ASHA Worker",
        follow_up_date: followUpDate || undefined,
        private_sensitive: isPrivate,
      });
      referralId = ref.id;
    }

    recordActivity({
      module: activeMod,
      subtype: subtype || def.subtypes[0]?.id || "visit",
      household_id: householdId,
      member_id: chosenMember?.id,
      member_name: chosenMember?.name,
      occurred_at: occurredAt,
      input_mode: inputMode,
      fields,
      notes,
      follow_up_required: followUpRequired,
      follow_up_date: followUpDate || undefined,
      follow_up_title: isPrivate
        ? "Confidential follow-up check-in"
        : `${def.subtypes.find((s) => s.id === subtype)?.label[lang] ?? subtype} (${personName})`,
      referral_id: referralId,
      confirmed: true,
      private_sensitive: isPrivate,
    });

    setNotes("");
    setCbacFlags({});
    setFollowUpRequired(false);
    setFollowUpDate("");
    setCreateReferralToo(false);
    setConfirmedSave(false);
    setSheetOpen(false);
    refresh();
  }

  return (
    <AppShell>
      <TopBar title={lang === "en" ? "Health Programmes" : lang === "mr" ? "आरोग्य कार्यक्रम" : "Swasthya Programmes"} showBack />

      <main className="page-content space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="page-title text-[24px] sm:text-[30px]">{def.label[lang]}</h1>
            <p className="text-[13.5px] text-ink-soft mt-1">{def.subtitles[lang]}</p>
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
            {voiceForm && (
              <Link href={recordFormHref(voiceForm.id)} className="btn-accent min-h-[48px]" style={{ textDecoration: "none" }}>
                <Mic size={17} aria-hidden="true" />
                <span>{formCopy(lang).title}</span>
              </Link>
            )}
            <button type="button" onClick={() => setSheetOpen(true)} className={`${voiceForm ? "btn-secondary" : "btn-accent"} min-h-[48px]`}>
              <Plus size={17} />
              <span>{lang === "en" ? "Record Activity" : "Activity Darj Karein"}</span>
            </button>
          </div>
        </div>

        {/* Programme Selector Chips */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="ASHA Programmes">
          {PROGRAMMES.map((p) => (
            <button
              key={p.module}
              type="button"
              role="tab"
              aria-selected={activeMod === p.module}
              onClick={() => setActiveMod(p.module)}
              className={`rounded-full px-3.5 py-2 min-h-[44px] text-[13px] font-semibold border transition-colors ${
                activeMod === p.module
                  ? "bg-primary text-[var(--brand-text)] border-primary"
                  : "bg-surface text-ink-soft border-line hover:text-ink"
              }`}
            >
              {p.label[lang]}
            </button>
          ))}
        </div>

        {/* Role & Clinical Boundary Notice */}
        <div className="rounded-xl bg-[var(--amber-soft)] text-[var(--amber-dk)] p-3.5 text-[13px] flex items-start gap-2.5">
          <ShieldAlert size={17} className="shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">{def.boundaryNote[lang]}</p>
            {activeMod === "maternal" && (
              <p>
                Need full voice-extracted Live Register for pregnancy?{" "}
                <Link href="/visit" className="underline font-bold">Open Voice Visit</Link>
              </p>
            )}
          </div>
        </div>

        {/* HBYC schedule helper preview when household has explicit delivery date */}
        {hbycPreview.length > 0 && selectedHousehold && (
          <div className="card p-4 space-y-2">
            <p className="text-[13.5px] font-bold text-ink">
              HBYC Months 3–15 Reference ({selectedHousehold.name})
            </p>
            <div className="flex flex-wrap gap-2">
              {hbycPreview.map((h) => (
                <span key={h.month} className="badge badge-teal">
                  Month {h.month} · {formatDisplayDate(h.due_date)}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Activity Timeline for active programme */}
        {modActivities.length === 0 ? (
          <div className="card p-8 text-center space-y-2">
            <p className="font-bold text-[16px] text-ink">No activities logged under {def.label[lang]} yet</p>
            <p className="text-[13.5px] text-ink-soft">Tap &ldquo;Record Activity&rdquo; to log a visit, checklist, counselling, or referral.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {modActivities.map((act) => {
              const hh = households.find((h) => h.id === act.household_id);
              const subtypeLabel = def.subtypes.find((s) => s.id === act.subtype)?.label[lang] ?? act.subtype;
              const displayTitle = maskIfSensitive(
                `${subtypeLabel}${act.member_name ? ` — ${act.member_name}` : ""}`,
                act.private_sensitive,
                revealPrivate
              );
              const described = describeFields(act, lang);
              const flaggedKeys = Object.entries(act.fields).filter(([, v]) => Boolean(v));
              return (
                <div key={act.id} className="card p-4 sm:p-5 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-bold text-[16px] text-ink">{displayTitle}</h2>
                        {act.private_sensitive && <span className="badge badge-grey">Discreet</span>}
                        {act.is_demo && <span className="badge badge-amber">Demo</span>}
                      </div>
                      <p className="text-[13px] text-ink-soft mt-0.5">
                        {hh?.name ?? act.household_id}
                        {hh?.village ? ` (${hh.village})` : ""} · {formatDisplayDate(act.occurred_at)} · {act.input_mode}
                      </p>
                    </div>
                    {act.follow_up_date && (
                      <span className="badge badge-teal shrink-0">Follow-up: {formatDisplayDate(act.follow_up_date)}</span>
                    )}
                  </div>

                  {described && (
                    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 m-0">
                      {described.map((d) => (
                        <div key={d.id} className="min-w-0">
                          <dt className="text-[12px] text-ink-soft break-words">{d.label}</dt>
                          <dd className="m-0 text-[14.5px] font-semibold text-ink break-words">{d.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {!described && flaggedKeys.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {flaggedKeys.map(([k, v]) => (
                        <span key={k} className="badge badge-grey">
                          {k.replace(/_/g, " ")}: {typeof v === "boolean" ? "Yes" : String(v)}
                        </span>
                      ))}
                    </div>
                  )}

                  {act.notes && (
                    <p className="text-[14px] text-ink-soft bg-bg-deep/50 rounded-xl px-3 py-2">
                      {act.private_sensitive && !revealPrivate ? "Notes hidden in discreet privacy mode." : act.notes}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={`Record: ${def.label[lang]}`}>
        <form onSubmit={handleRecordSubmit} className="space-y-3.5">
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Household</span>
            <select
              className="input-field"
              value={householdId}
              onChange={(e) => {
                setHouseholdId(e.target.value);
                setMemberId("");
              }}
              required
            >
              {households.map((h) => (
                <option key={h.id} value={h.id}>{h.name}{h.village ? ` (${h.village})` : ""}</option>
              ))}
            </select>
          </label>

          {hhMembers.length > 0 && (
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Family Member (optional)</span>
              <select className="input-field" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                <option value="">Household-level / unspecified</option>
                {hhMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} {m.age ? `(${m.age}y)` : ""}</option>
                ))}
              </select>
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Activity Subtype</span>
              <select className="input-field" value={subtype} onChange={(e) => setSubtype(e.target.value)}>
                {def.subtypes.map((s) => (
                  <option key={s.id} value={s.id}>{s.label[lang]}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Date</span>
              <input type="date" className="input-field" value={occurredAt} onChange={(e) => setOccurredAt(e.target.value)} required />
            </label>
          </div>

          {activeMod === "ncd_cbac" && (
            <fieldset className="space-y-2 rounded-xl border border-line p-3">
              <legend className="text-[12.5px] font-bold text-ink px-1">CBAC Mobilisation Checklist (Not a diagnosis)</legend>
              {CBAC_CHECKLIST_ITEMS.map((item) => (
                <label key={item.id} className="flex items-start gap-2.5 text-[13.5px] text-ink min-h-[36px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(cbacFlags[item.id])}
                    onChange={(e) => setCbacFlags((prev) => ({ ...prev, [item.id]: e.target.checked }))}
                    className="w-5 h-5 mt-0.5 shrink-0"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </fieldset>
          )}

          {activeMod === "immunisation" && (
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">MCP Card Reference Window (Verified by ANM)</span>
              <select className="input-field" value={vaccineRef} onChange={(e) => setVaccineRef(e.target.value)}>
                {UIP_REFERENCE_MILESTONES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-ink">Activity Notes (Voice or Typed)</span>
              {voice.supported && (
                <button
                  type="button"
                  onClick={handleDictateNotes}
                  className={`rounded-full px-3 py-1.5 text-[12px] font-semibold inline-flex items-center gap-1.5 min-h-[36px] ${
                    voice.active ? "bg-rec text-white" : "bg-bg-deep text-ink border border-line"
                  }`}
                >
                  {voice.active ? <MicOff size={14} /> : <Mic size={14} />}
                  <span>{voice.active ? "Stop" : "Speak"}</span>
                </button>
              )}
            </div>
            <textarea
              rows={3}
              className="input-field"
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setInputMode((m) => (m === "microphone" ? "microphone_edited" : m));
              }}
              placeholder="Write counselling, adherence, or visit notes..."
            />
          </div>

          <div className="space-y-2 rounded-xl border border-line p-3">
            <label className="flex items-center gap-2.5 text-[14px] text-ink min-h-[40px] cursor-pointer">
              <input type="checkbox" checked={followUpRequired} onChange={(e) => setFollowUpRequired(e.target.checked)} className="w-5 h-5" />
              <span>Create follow-up task</span>
            </label>
            {followUpRequired && (
              <input type="date" className="input-field" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} aria-label="Follow-up due date" />
            )}
            <label className="flex items-center gap-2.5 text-[14px] text-ink min-h-[40px] cursor-pointer">
              <input type="checkbox" checked={createReferralToo} onChange={(e) => setCreateReferralToo(e.target.checked)} className="w-5 h-5" />
              <span>Create facility referral with this activity</span>
            </label>
            {createReferralToo && (
              <input className="input-field" value={referralFacility} onChange={(e) => setReferralFacility(e.target.value)} placeholder="Facility name (e.g. SHC-AAM)" />
            )}
            <label className="flex items-center gap-2.5 text-[14px] text-ink min-h-[40px] cursor-pointer">
              <input type="checkbox" checked={privateSensitive} onChange={(e) => setPrivateSensitive(e.target.checked)} className="w-5 h-5" />
              <span>Keep discreet (mask details in summaries & lists)</span>
            </label>
          </div>

          {SENSITIVE_MODULES.has(activeMod) && (
            <label className="flex items-start gap-2.5 text-[13.5px] text-ink bg-bg-deep rounded-xl p-3 cursor-pointer">
              <input type="checkbox" checked={consentChecked} onChange={(e) => setConsentChecked(e.target.checked)} className="w-5 h-5 mt-0.5 shrink-0" />
              <span>Beneficiary gave explicit verbal consent to record this support activity privately on this device.</span>
            </label>
          )}

          <label className="flex items-start gap-2.5 text-[14px] font-semibold text-ink bg-[var(--green-soft)] text-[var(--green-dk)] rounded-xl p-3 cursor-pointer">
            <input type="checkbox" checked={confirmedSave} onChange={(e) => setConfirmedSave(e.target.checked)} className="w-5 h-5 mt-0.5 shrink-0" />
            <span>I confirm these details are accurate to save to the local register.</span>
          </label>

          <button
            type="submit"
            disabled={!confirmedSave || (SENSITIVE_MODULES.has(activeMod) && !consentChecked)}
            className="btn-accent w-full min-h-[52px] disabled:opacity-40"
          >
            Confirm & Save Activity
          </button>
        </form>
      </BottomSheet>
    </AppShell>
  );
}

export default function ProgrammesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-ink-soft">Loading programmes…</div>}>
      <ProgrammesInner />
    </Suspense>
  );
}
