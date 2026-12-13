/**
 * members.ts – Individual family member profiles linked to a HouseholdProfile.
 * Supports family-folder enumeration, multi-member household continuity, and discreet privacy flags.
 */

import { newId } from "./ids";
import { readCompanionAll, removeCompanion, upsertCompanion } from "./db/localStore";
import type { ActivityModule, MemberProfile } from "./types";

export function isValidMember(item: unknown): item is MemberProfile {
  if (!item || typeof item !== "object") return false;
  const m = item as Record<string, unknown>;
  return (
    typeof m.id === "string" &&
    m.id.trim().length > 0 &&
    typeof m.household_id === "string" &&
    m.household_id.trim().length > 0 &&
    typeof m.name === "string" &&
    m.name.trim().length > 0
  );
}

export function listMembers(householdId?: string): MemberProfile[] {
  const all = readCompanionAll("member", isValidMember);
  const filtered = householdId ? all.filter((m) => m.household_id === householdId) : all;
  return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
}

export function getMember(id: string): MemberProfile | null {
  if (!id) return null;
  return readCompanionAll("member", isValidMember).find((m) => m.id === id) ?? null;
}

export function createMember(input: {
  household_id: string;
  name: string;
  age?: number;
  sex?: "F" | "M" | "Other";
  relation?: string;
  birth_date?: string;
  programme_tags?: ActivityModule[];
  vulnerability_notes?: string;
  discreet_mode?: boolean;
  is_demo?: boolean;
}): MemberProfile {
  const trimmed = input.name.trim();
  if (!trimmed) throw new Error("Member name cannot be empty");
  const now = new Date().toISOString();
  const profile: MemberProfile = {
    id: newId(),
    household_id: input.household_id,
    name: trimmed,
    age: input.age,
    sex: input.sex,
    relation: input.relation?.trim() || undefined,
    birth_date: input.birth_date || undefined,
    programme_tags: input.programme_tags?.length ? input.programme_tags : undefined,
    vulnerability_notes: input.vulnerability_notes?.trim() || undefined,
    discreet_mode: input.discreet_mode || undefined,
    is_demo: input.is_demo || undefined,
    created_at: now,
    updated_at: now,
  };
  upsertCompanion("member", profile, isValidMember);
  return profile;
}

export function updateMember(
  id: string,
  patch: Partial<
    Pick<
      MemberProfile,
      | "name"
      | "age"
      | "sex"
      | "relation"
      | "birth_date"
      | "programme_tags"
      | "vulnerability_notes"
      | "discreet_mode"
      | "check_status"
      | "checked_at"
      | "first_written_name"
    >
  >
): MemberProfile | null {
  const existing = getMember(id);
  if (!existing) return null;
  const updated: MemberProfile = {
    ...existing,
    ...patch,
    name: patch.name !== undefined ? patch.name.trim() || existing.name : existing.name,
    updated_at: new Date().toISOString(),
  };
  upsertCompanion("member", updated, isValidMember);
  return updated;
}

export function deleteMember(id: string): boolean {
  return removeCompanion("member", id, isValidMember);
}

export function findMemberByName(householdId: string, name: string): MemberProfile | null {
  const q = name.trim().toLowerCase();
  if (!q) return null;
  return (
    listMembers(householdId).find((m) => m.name.trim().toLowerCase() === q) ??
    listMembers(householdId).find((m) => m.name.trim().toLowerCase().includes(q)) ??
    null
  );
}
