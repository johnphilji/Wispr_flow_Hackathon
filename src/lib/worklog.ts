/**
 * worklog.ts – ASHA activity diary, entitlement guidance tracking, and locally tracked
 * incentive log (never submits to or replaces official government portals).
 */

import { newId } from "./ids";
import { readCompanionAll, removeCompanion, upsertCompanion } from "./db/localStore";
import type { AshaWorkEntry, AshaWorkKind, ClaimStatus } from "./types";

export function isValidWorkEntry(item: unknown): item is AshaWorkEntry {
  if (!item || typeof item !== "object") return false;
  const w = item as Record<string, unknown>;
  return (
    typeof w.id === "string" &&
    w.id.trim().length > 0 &&
    typeof w.kind === "string" &&
    typeof w.date === "string" &&
    typeof w.title === "string"
  );
}

export function listWorkEntries(kind?: AshaWorkKind): AshaWorkEntry[] {
  const all = readCompanionAll("worklog", isValidWorkEntry);
  const filtered = kind ? all.filter((w) => w.kind === kind) : all;
  return [...filtered].sort((a, b) => b.date.localeCompare(a.date));
}

export function createWorkEntry(input: {
  kind: AshaWorkKind;
  date: string;
  title: string;
  programme?: string;
  household_id?: string;
  scheme_name?: string;
  incentive_amount_inr?: number;
  claim_status?: ClaimStatus;
  notes?: string;
  is_demo?: boolean;
}): AshaWorkEntry {
  const now = new Date().toISOString();
  const entry: AshaWorkEntry = {
    id: newId(),
    kind: input.kind,
    date: input.date,
    title: input.title.trim(),
    programme: input.programme?.trim() || undefined,
    household_id: input.household_id || undefined,
    scheme_name: input.scheme_name?.trim() || undefined,
    incentive_amount_inr: input.incentive_amount_inr,
    claim_status: input.claim_status,
    notes: input.notes?.trim() || undefined,
    is_demo: input.is_demo || undefined,
    created_at: now,
    updated_at: now,
  };
  upsertCompanion("worklog", entry, isValidWorkEntry);
  return entry;
}

export function updateWorkClaimStatus(id: string, claim_status: ClaimStatus): AshaWorkEntry | null {
  const existing = readCompanionAll("worklog", isValidWorkEntry).find((w) => w.id === id);
  if (!existing) return null;
  const updated: AshaWorkEntry = {
    ...existing,
    claim_status,
    updated_at: new Date().toISOString(),
  };
  upsertCompanion("worklog", updated, isValidWorkEntry);
  return updated;
}

export function deleteWorkEntry(id: string): boolean {
  return removeCompanion("worklog", id, isValidWorkEntry);
}

export function buildMonthlyWorkSummary(yearMonth: string): {
  month: string;
  diaryCount: number;
  entitlementCount: number;
  incentiveCount: number;
  loggedInr: number;
  paidInr: number;
} {
  const entries = listWorkEntries().filter((e) => e.date.startsWith(yearMonth));
  let loggedInr = 0;
  let paidInr = 0;
  for (const e of entries) {
    if (e.kind === "incentive" && typeof e.incentive_amount_inr === "number") {
      loggedInr += e.incentive_amount_inr;
      if (e.claim_status === "paid") paidInr += e.incentive_amount_inr;
    }
  }
  return {
    month: yearMonth,
    diaryCount: entries.filter((e) => e.kind === "diary").length,
    entitlementCount: entries.filter((e) => e.kind === "entitlement").length,
    incentiveCount: entries.filter((e) => e.kind === "incentive").length,
    loggedInr,
    paidInr,
  };
}
