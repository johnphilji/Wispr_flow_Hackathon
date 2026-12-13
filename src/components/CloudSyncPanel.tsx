/**
 * CloudSyncPanel – sign in, what is still waiting, and choosing between two versions of a record.
 * Without cloud settings it only says so; the rest of the app does not depend on it.
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui";
import { isCompanionType, type CompanionType, type ConflictRow, type Entity } from "@/lib/db/schema";
import { formatDisplayDate, toLocalISO } from "@/lib/dates";
import { getTranslations, useAppLang, type Translations } from "@/lib/i18n";
import { authCopy } from "@/lib/authCopy";
import { sameData } from "@/lib/sync/engine";
import { chooseVersion, signOut, syncNow, useSync, wipeDevice } from "@/lib/sync/manager";
import type { FieldKey, FollowUpAction, HouseholdProfile, VisitRecord } from "@/lib/types";

export function CloudSyncPanel() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const s = t.off.sync;
  const sync = useSync();

  return (
    <section className="card p-4 sm:p-5 space-y-3 min-w-0" aria-label={s.title}>
      <h2 className="font-bold text-[17px] text-ink">{sync.configured ? s.title : s.notConfigured}</h2>
      {!sync.configured ? (
        <p className="text-[14px] text-ink-soft">{s.notConfiguredHelp}</p>
      ) : sync.user ? (
        <Account user={sync.user} />
      ) : (
        <SignInInvite />
      )}
      {sync.conflicts.length > 0 && (
        <div className="space-y-3 pt-2">
          <h3 className="font-bold text-[15px] text-ink">{s.conflictsTitle}</h3>
          <p className="text-[14px] text-ink-soft">{s.conflictHelp}</p>
          {sync.conflicts.map((c) => (
            <ConflictCard key={c.id} conflict={c} />
          ))}
        </div>
      )}
    </section>
  );
}

/** One place to sign in: /login. */
function SignInInvite() {
  const [lang] = useAppLang();
  const s = getTranslations(lang).off.sync;
  return (
    <div className="space-y-3 max-w-md">
      <p className="text-[14px] font-semibold text-ink">{s.signedOut}</p>
      <p className="text-[14px] text-ink-soft">{s.signedOutHelp}</p>
      <Link href="/login" className="btn-primary w-full sm:w-auto justify-center !whitespace-normal">
        {authCopy(lang).openLogin}
      </Link>
    </div>
  );
}

function Account({ user }: { user: string }) {
  const [lang] = useAppLang();
  const s = getTranslations(lang).off.sync;
  const sync = useSync();
  const [removing, setRemoving] = useState(false);
  const last = sync.lastSyncAt ? new Date(sync.lastSyncAt) : null;
  const unsent = sync.pending + sync.failed + sync.conflicts.length;

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-bg-deep p-3 text-[14px] space-y-1 break-words">
        <p className="font-semibold text-ink">{s.signedInAs(user)}</p>
        <p className="text-ink-soft" role="status">
          {sync.running
            ? s.syncing
            : last
            ? s.lastSync(
                `${formatDisplayDate(toLocalISO(last))}, ${last.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`
              )
            : s.neverSynced}
        </p>
        {sync.pending > 0 && <p className="text-ink-soft">{s.pendingCount(sync.pending)}</p>}
        {sync.failed > 0 && <p className="font-semibold text-[var(--amber-dk)]">{s.failedCount(sync.failed)}</p>}
        {sync.cloudOutdated && <p className="text-[var(--amber-dk)]">{s.outdated}</p>}
        <p className="text-[12px] text-ink-soft">{s.notGovernment}</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          className="btn-primary w-full sm:w-auto"
          disabled={sync.running}
          onClick={() => void syncNow({ force: true, retryFailed: sync.failed > 0 })}
        >
          {sync.failed > 0 ? s.retryFailed : s.syncNow}
        </button>
        <button type="button" className="btn-secondary w-full sm:w-auto" onClick={() => void signOut()}>
          {s.signOut}
        </button>
      </div>
      <p className="text-[13px] text-ink-soft">{s.signOutKeeps}</p>
      {!removing ? (
        <button
          type="button"
          className="min-h-[44px] text-[13px] font-semibold underline text-ink text-left"
          onClick={() => setRemoving(true)}
        >
          {s.removeToo}
        </button>
      ) : (
        <div className="rounded-xl p-4 space-y-3 bg-[var(--red-soft)] text-[var(--red-dk)]" role="alert">
          <p className="text-[14px] font-semibold">{s.removeWarn(unsent)}</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button variant="danger" onClick={() => void wipeDevice().finally(() => setRemoving(false))}>
              {s.removeConfirm}
            </Button>
            <Button variant="secondary" onClick={() => setRemoving(false)}>
              {s.cancel}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** What to compare for the other kinds of record: symbol, then value. Same order on both sides. */
const COMPARE: Record<CompanionType, Array<[string, string]>> = {
  member: [["👤", "name"], ["🎂", "age"], ["📅", "birth_date"], ["⚥", "sex"], ["🏠", "relation"], ["📝", "vulnerability_notes"]],
  activity: [["👤", "member_name"], ["📅", "occurred_at"], ["📋", "fields"], ["📝", "notes"]],
  referral: [["👤", "person_name"], ["❓", "reason"], ["🏥", "facility"], ["📅", "referral_date"], ["✅", "status"], ["📝", "outcome_notes"]],
  community: [["📋", "title"], ["📅", "date"], ["📍", "location"], ["👥", "attendance_count"], ["☑️", "action_items"], ["📝", "notes"]],
  worklog: [["📋", "title"], ["📅", "date"], ["₹", "incentive_amount_inr"], ["✅", "claim_status"], ["📝", "notes"]],
};
function readable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((v) => (v && typeof v === "object" ? Object.entries(v).filter(([k]) => k !== "id").map(([, x]) => String(x)).join(" ") : String(v))).join(", ");
  if (value && typeof value === "object") {
    return Object.entries(value).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => `${k.replace(/_/g, " ")}: ${String(v)}`).join(", ");
  }
  return value;
}
const nameOf = (data: Entity | null): string | undefined => {
  const d = (data ?? {}) as { name?: string; person_name?: string; member_name?: string; title?: string };
  return d.name ?? d.person_name ?? d.member_name ?? d.title;
};

/** The readable details of a record, as [label, value]. */
function details(type: ConflictRow["entity_type"], data: Entity | null, t: Translations): Array<[string, string]> {
  if (!data) return [];
  const show = (v: unknown) =>
    typeof v === "boolean" ? (v ? "✓" : "✗") : v === undefined || v === null || v === "" ? "—" : String(v);
  if (type === "household") {
    const h = data as HouseholdProfile;
    return [
      [t.fields.woman_name, show(h.name)],
      ["📍", show(h.village)],
    ];
  }
  if (type === "followup") {
    const f = data as FollowUpAction;
    return [
      [f.title, f.status === "pending" ? "…" : f.status === "completed" ? "✓" : "✗"],
      [t.dashboard.duePrefix, show(f.due_date && formatDisplayDate(f.due_date))],
      ["📝", show(f.note)],
    ];
  }
  if (isCompanionType(type)) return COMPARE[type].map(([symbol, key]) => [symbol, show(readable((data as unknown as Record<string, unknown>)[key]))]);
  const v = data as VisitRecord;
  const keys: FieldKey[] = [
    "woman_name",
    "visit_date",
    "pregnancy_month",
    "weight_kg",
    "iron_given",
    "hemoglobin",
    "blood_pressure",
    "next_visit",
  ];
  return [
    ...keys.map((k): [string, string] => [t.fields[k], show(v.values?.[k])]),
    ["📝", show(v.notes ?? v.raw_narration)],
  ];
}

function ConflictCard({ conflict }: { conflict: ConflictRow }) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const s = t.off.sync;
  const [busy, setBusy] = useState(false);
  const mine = details(conflict.entity_type, conflict.local, t);
  const theirs = details(conflict.entity_type, conflict.server, t);
  const differs = (i: number) => !mine[i] || !theirs[i] || !sameData(mine[i], theirs[i]);
  const shown = (mine.length ? mine : theirs).map((_, i) => i).filter(differs);
  const name =
    (conflict.local as VisitRecord | null)?.beneficiary_name ??
    (conflict.server as VisitRecord | null)?.beneficiary_name ??
    nameOf(conflict.local ?? conflict.server);

  async function choose(keep: "mine" | "theirs") {
    setBusy(true);
    await chooseVersion(conflict, keep).finally(() => setBusy(false));
  }

  const column = (title: string, rows: Array<[string, string]>) => (
    <div className="rounded-xl bg-bg-deep p-3 min-w-0">
      <p className="text-[13px] font-bold text-ink">{title}</p>
      {rows.length === 0 ? (
        <p className="text-[14px] text-[var(--red-dk)]">{s.deletedCopy}</p>
      ) : shown.length === 0 ? (
        <p className="text-[14px] text-ink-soft">{s.sameValues}</p>
      ) : (
        <dl className="text-[14px]">
          {shown.map((i) => (
            <div key={i} className="pt-1.5">
              <dt className="text-[12px] text-ink-soft break-words">{rows[i][0]}</dt>
              <dd className="font-semibold text-ink break-words line-clamp-6">{rows[i][1]}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );

  return (
    <div className="rounded-xl border border-line p-3.5 space-y-3 min-w-0">
      {name && <p className="font-bold text-[15px] text-ink break-words">{name}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {column(s.mine, mine)}
        {column(s.theirs, theirs)}
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => void choose("mine")}>
          {s.keepMine}
        </button>
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => void choose("theirs")}>
          {s.keepTheirs}
        </button>
      </div>
    </div>
  );
}
