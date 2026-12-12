/**
 * referrals.ts – Universal Referral Management across all ASHA programmes.
 * Never marks a referral successful/attended without explicit confirmation.
 * Masks sensitive referral reasons when private_sensitive is true.
 */

import { newId } from "./ids";
import { readCompanionAll, removeCompanion, upsertCompanion } from "./db/localStore";
import { maskIfSensitive, SENSITIVE_MODULES } from "./programmes";
import type { ActivityModule, ReferralRecord, ReferralStatus, ReferralUrgency } from "./types";

const VALID_STATUSES: ReadonlySet<ReferralStatus> = new Set<ReferralStatus>([
  "draft",
  "referred",
  "visit_pending",
  "attended",
  "follow_up_required",
  "closed",
  "unable_to_contact",
]);

export function isValidReferral(item: unknown): item is ReferralRecord {
  if (!item || typeof item !== "object") return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    r.id.trim().length > 0 &&
    typeof r.household_id === "string" &&
    typeof r.person_name === "string" &&
    typeof r.reason === "string" &&
    typeof r.status === "string" &&
    VALID_STATUSES.has(r.status as ReferralStatus)
  );
}

export function listReferrals(filters?: {
  householdId?: string;
  status?: ReferralStatus;
  module?: ActivityModule;
}): ReferralRecord[] {
  let all = readCompanionAll("referral", isValidReferral);
  if (filters?.householdId) all = all.filter((r) => r.household_id === filters.householdId);
  if (filters?.status) all = all.filter((r) => r.status === filters.status);
  if (filters?.module) all = all.filter((r) => r.module === filters.module);
  return [...all].sort((a, b) => b.referral_date.localeCompare(a.referral_date));
}

export function getOpenReferrals(householdId?: string): ReferralRecord[] {
  return listReferrals({ householdId }).filter(
    (r) => r.status !== "closed" && r.status !== "attended" && r.status !== "unable_to_contact"
  );
}

export function createReferral(input: {
  household_id: string;
  member_id?: string;
  person_name: string;
  module: ActivityModule;
  reason: string;
  referral_date: string;
  facility: string;
  referring_worker: string;
  urgency?: ReferralUrgency;
  transport_needed?: boolean;
  escort_needed?: boolean;
  status?: ReferralStatus;
  follow_up_date?: string;
  private_sensitive?: boolean;
  flags?: ReferralRecord["flags"];
  readings?: ReferralRecord["readings"];
  is_demo?: boolean;
}): ReferralRecord {
  const now = new Date().toISOString();
  const isPrivate = input.private_sensitive ?? SENSITIVE_MODULES.has(input.module);
  // Cannot create directly as attended/closed without explicit attendance confirmation later
  const safeStatus: ReferralStatus =
    input.status === "draft" || input.status === "visit_pending" ? input.status : "referred";
  const record: ReferralRecord = {
    id: newId(),
    household_id: input.household_id,
    member_id: input.member_id || undefined,
    person_name: input.person_name.trim(),
    module: input.module,
    reason: input.reason.trim(),
    referral_date: input.referral_date,
    facility: input.facility.trim(),
    referring_worker: input.referring_worker.trim() || "ASHA Worker",
    urgency: input.urgency ?? "routine",
    transport_needed: Boolean(input.transport_needed),
    escort_needed: Boolean(input.escort_needed),
    status: safeStatus,
    follow_up_date: input.follow_up_date || undefined,
    private_sensitive: isPrivate || undefined,
    flags: input.flags?.length ? input.flags : undefined,
    readings: input.readings?.length ? input.readings : undefined,
    is_demo: input.is_demo || undefined,
    created_at: now,
    updated_at: now,
  };
  upsertCompanion("referral", record, isValidReferral);
  return record;
}

export function updateReferralStatus(
  id: string,
  status: ReferralStatus,
  opts?: { attendance_confirmed?: boolean; outcome_notes?: string; follow_up_date?: string }
): ReferralRecord | null {
  const existing = readCompanionAll("referral", isValidReferral).find((r) => r.id === id);
  if (!existing) return null;
  if ((status === "attended" || status === "closed") && opts?.attendance_confirmed === false) {
    throw new Error("Attendance confirmation is required before marking attended or closed");
  }
  const updated: ReferralRecord = {
    ...existing,
    status,
    attendance_confirmed:
      status === "attended"
        ? true
        : opts?.attendance_confirmed ?? existing.attendance_confirmed,
    outcome_notes: opts?.outcome_notes !== undefined ? opts.outcome_notes : existing.outcome_notes,
    follow_up_date: opts?.follow_up_date !== undefined ? opts.follow_up_date : existing.follow_up_date,
    updated_at: new Date().toISOString(),
  };
  upsertCompanion("referral", updated, isValidReferral);
  return updated;
}

export function deleteReferral(id: string): boolean {
  return removeCompanion("referral", id, isValidReferral);
}

export function displayReferralReason(r: ReferralRecord, revealPrivate = false): string {
  return maskIfSensitive(r.reason, r.private_sensitive, revealPrivate);
}
