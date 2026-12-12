/**
 * community.ts – VHSND / UHSND sessions, VHSNC / MAS / JAS meetings,
 * awareness campaigns, identified community issues, action items & village resource mapping.
 */

import { newId } from "./ids";
import { readCompanionAll, removeCompanion, upsertCompanion } from "./db/localStore";
import type { CommunityActionItem, CommunityEventKind, CommunityEventRecord } from "./types";

export function isValidCommunityEvent(item: unknown): item is CommunityEventRecord {
  if (!item || typeof item !== "object") return false;
  const e = item as Record<string, unknown>;
  return (
    typeof e.id === "string" &&
    e.id.trim().length > 0 &&
    typeof e.kind === "string" &&
    typeof e.title === "string" &&
    typeof e.date === "string"
  );
}

export function listCommunityEvents(kind?: CommunityEventKind): CommunityEventRecord[] {
  const all = readCompanionAll("community", isValidCommunityEvent);
  const filtered = kind ? all.filter((e) => e.kind === kind) : all;
  return [...filtered].sort((a, b) => b.date.localeCompare(a.date));
}

export function createCommunityEvent(input: {
  kind: CommunityEventKind;
  title: string;
  date: string;
  location: string;
  attendance_count?: number;
  beneficiaries_reached?: string;
  notes?: string;
  issues_identified?: string[];
  action_items?: Omit<CommunityActionItem, "id">[];
  unreached_notes?: string;
  is_demo?: boolean;
}): CommunityEventRecord {
  const now = new Date().toISOString();
  const record: CommunityEventRecord = {
    id: newId(),
    kind: input.kind,
    title: input.title.trim(),
    date: input.date,
    location: input.location.trim(),
    attendance_count: input.attendance_count,
    beneficiaries_reached: input.beneficiaries_reached?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    issues_identified: input.issues_identified?.filter((x) => x.trim()).map((x) => x.trim()),
    action_items: input.action_items?.map((a) => ({ ...a, id: newId() })),
    unreached_notes: input.unreached_notes?.trim() || undefined,
    is_demo: input.is_demo || undefined,
    created_at: now,
    updated_at: now,
  };
  upsertCompanion("community", record, isValidCommunityEvent);
  return record;
}

export function toggleCommunityActionItem(eventId: string, actionId: string): CommunityEventRecord | null {
  const existing = readCompanionAll("community", isValidCommunityEvent).find((e) => e.id === eventId);
  if (!existing || !existing.action_items) return null;
  const updated: CommunityEventRecord = {
    ...existing,
    action_items: existing.action_items.map((a) => (a.id === actionId ? { ...a, done: !a.done } : a)),
    updated_at: new Date().toISOString(),
  };
  upsertCompanion("community", updated, isValidCommunityEvent);
  return updated;
}

export function deleteCommunityEvent(id: string): boolean {
  return removeCompanion("community", id, isValidCommunityEvent);
}
