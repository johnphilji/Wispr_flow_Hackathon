/**
 * activities.ts – Universal Activity Engine (Phase 5).
 * One reusable recording, persistence, follow-up creation, and continuity-lookup system
 * shared across maternal, newborn/child, immunisation, family planning, CBAC/NCD,
 * communicable diseases, adolescent/social, and nutrition/WASH modules.
 */

import { newId } from "./ids";
import { readCompanionAll, removeCompanion, upsertCompanion } from "./db/localStore";
import { createFollowUp } from "./followups";
import { maskIfSensitive, SENSITIVE_MODULES } from "./programmes";
import type { ActivityModule, InputMode, UniversalActivity } from "./types";

export function isValidActivity(item: unknown): item is UniversalActivity {
  if (!item || typeof item !== "object") return false;
  const a = item as Record<string, unknown>;
  return (
    typeof a.id === "string" &&
    a.id.trim().length > 0 &&
    typeof a.household_id === "string" &&
    typeof a.module === "string" &&
    typeof a.subtype === "string" &&
    typeof a.occurred_at === "string"
  );
}

export function listActivities(filters?: {
  householdId?: string;
  memberId?: string;
  module?: ActivityModule;
}): UniversalActivity[] {
  let all = readCompanionAll("activity", isValidActivity);
  if (filters?.householdId) all = all.filter((a) => a.household_id === filters.householdId);
  if (filters?.memberId) all = all.filter((a) => a.member_id === filters.memberId);
  if (filters?.module) all = all.filter((a) => a.module === filters.module);
  return [...all].sort((a, b) => b.occurred_at.localeCompare(a.occurred_at) || b.created_at.localeCompare(a.created_at));
}

export function getActivity(id: string): UniversalActivity | null {
  if (!id) return null;
  return readCompanionAll("activity", isValidActivity).find((a) => a.id === id) ?? null;
}

export function recordActivity(input: {
  module: ActivityModule;
  subtype: string;
  household_id: string;
  member_id?: string;
  member_name?: string;
  occurred_at: string;
  location_note?: string;
  input_mode: InputMode;
  fields: Record<string, string | number | boolean | undefined>;
  notes?: string;
  follow_up_required?: boolean;
  follow_up_date?: string;
  follow_up_title?: string;
  referral_id?: string;
  confirmed: boolean;
  private_sensitive?: boolean;
  is_demo?: boolean;
  correction_history?: UniversalActivity["correction_history"];
}): UniversalActivity {
  if (!input.confirmed) {
    throw new Error("Activity must be explicitly confirmed before saving");
  }
  const previous = listActivities({
    householdId: input.household_id,
    memberId: input.member_id,
    module: input.module,
  })[0];

  const isPrivate =
    input.private_sensitive ?? SENSITIVE_MODULES.has(input.module);
  const now = new Date().toISOString();
  const activity: UniversalActivity = {
    id: newId(),
    module: input.module,
    subtype: input.subtype,
    household_id: input.household_id,
    member_id: input.member_id || undefined,
    member_name: input.member_name?.trim() || undefined,
    occurred_at: input.occurred_at,
    location_note: input.location_note?.trim() || undefined,
    input_mode: input.input_mode,
    fields: input.fields,
    notes: input.notes?.trim() || undefined,
    previous_activity_id: previous?.id,
    follow_up_required: input.follow_up_required || undefined,
    follow_up_date: input.follow_up_date || undefined,
    referral_id: input.referral_id || undefined,
    confirmed: true,
    private_sensitive: isPrivate || undefined,
    is_demo: input.is_demo || undefined,
    correction_history: input.correction_history?.length ? input.correction_history : undefined,
    created_at: now,
    updated_at: now,
  };
  upsertCompanion("activity", activity, isValidActivity);

  if (input.follow_up_required) {
    const rawTitle =
      input.follow_up_title?.trim() ||
      `${input.subtype.replace(/_/g, " ")}${input.member_name ? ` – ${input.member_name}` : ""}`;
    createFollowUp({
      household_id: input.household_id,
      title: maskIfSensitive(rawTitle, isPrivate, false),
      due_date: input.follow_up_date,
      note: isPrivate ? undefined : input.notes?.slice(0, 120),
    });
  }

  return activity;
}

export function deleteActivity(id: string): boolean {
  return removeCompanion("activity", id, isValidActivity);
}
