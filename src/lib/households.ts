/**
 * households.ts – Persistent local household profiles & chronological visit timelines.
 * Backward compatible with visits saved before households existed.
 */

import type { HouseholdProfile, VisitRecord } from "./types";
import { createRecordId, listRecords, updateRecord } from "./storage";
import { LEGACY_KEYS, readAll, writeAll } from "./db/localStore";

export const HOUSEHOLDS_STORAGE_KEY = LEGACY_KEYS.household;

export function normalizeHouseholdName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function isValidHousehold(item: unknown): item is HouseholdProfile {
  if (!item || typeof item !== "object") return false;
  const h = item as Record<string, unknown>;
  return (
    typeof h.id === "string" &&
    h.id.trim().length > 0 &&
    typeof h.name === "string" &&
    h.name.trim().length > 0 &&
    typeof h.normalized_name === "string"
  );
}

const readHouseholdsRaw = (): HouseholdProfile[] => readAll("household", isValidHousehold);
const writeHouseholdsRaw = (items: HouseholdProfile[]): void => writeAll("household", items);

/**
 * List all household profiles (sorted newest updated first).
 * Also reconciles any legacy VisitRecords that do not yet have a household_id.
 */
export function listHouseholds(): HouseholdProfile[] {
  const existing = readHouseholdsRaw();
  const records = listRecords();
  let changed = false;

  const byId = new Map<string, HouseholdProfile>(
    existing.map((h) => [h.id, h])
  );
  const byNorm = new Map<string, HouseholdProfile>(
    existing.map((h) => [h.normalized_name, h])
  );

  for (const rec of records) {
    const name = (rec.values?.woman_name ?? rec.beneficiary_name ?? "").trim();
    if (!name) continue;
    const norm = normalizeHouseholdName(name);

    if (rec.household_id && byId.has(rec.household_id)) {
      continue;
    }

    let profile = byNorm.get(norm);
    if (!profile) {
      const now = rec.created_at || new Date().toISOString();
      profile = {
        id: rec.household_id ?? createRecordId(),
        name,
        normalized_name: norm,
        village: rec.village,
        is_demo: rec.input_mode === "simulated",
        created_at: now,
        updated_at: rec.updated_at || now,
      };
      byId.set(profile.id, profile);
      byNorm.set(norm, profile);
      changed = true;
    }

    if (rec.household_id !== profile.id) {
      updateRecord(rec.id, { household_id: profile.id });
    }
  }

  const all = Array.from(byId.values()).sort((a, b) =>
    b.updated_at.localeCompare(a.updated_at)
  );
  if (changed) {
    writeHouseholdsRaw(all);
  }
  return all;
}

export function getHousehold(id: string): HouseholdProfile | null {
  if (!id) return null;
  const all = listHouseholds();
  return all.find((h) => h.id === id) ?? null;
}

export function findOrCreateHousehold(
  name: string,
  options?: { village?: string; isDemo?: boolean }
): HouseholdProfile {
  const trimmed = name.trim();
  const norm = normalizeHouseholdName(trimmed);
  const all = listHouseholds();
  // A real visit never joins a built-in demo household: demo data stays on this device.
  const existing = all.find(
    (h) =>
      h.normalized_name === norm && !(options?.isDemo === false && h.id.startsWith("demo-"))
  );
  const now = new Date().toISOString();

  if (existing) {
    const updated: HouseholdProfile = {
      ...existing,
      village: options?.village ?? existing.village,
      // If a real (non-demo) visit is added, mark profile as non-demo
      is_demo: options?.isDemo === false ? false : existing.is_demo,
      updated_at: now,
    };
    writeHouseholdsRaw([
      updated,
      ...all.filter((h) => h.id !== existing.id),
    ]);
    return updated;
  }

  return createHousehold(trimmed, options?.village, options?.isDemo);
}

/** Always a new household, also when another one has the same name. */
export function createHousehold(
  name: string,
  village?: string,
  isDemo = false,
  details?: {
    household_code?: string;
    address?: string;
    head_name?: string;
    vulnerability_notes?: string;
    consent_given?: boolean;
    discreet_mode?: boolean;
  }
): HouseholdProfile {
  const now = new Date().toISOString();
  const created: HouseholdProfile = {
    id: createRecordId(),
    name: name.trim(),
    normalized_name: normalizeHouseholdName(name),
    village,
    household_code: details?.household_code?.trim() || undefined,
    address: details?.address?.trim() || undefined,
    head_name: details?.head_name?.trim() || undefined,
    vulnerability_notes: details?.vulnerability_notes?.trim() || undefined,
    consent_given: details?.consent_given,
    consent_updated_at: details?.consent_given !== undefined ? now : undefined,
    discreet_mode: details?.discreet_mode,
    is_demo: isDemo,
    created_at: now,
    updated_at: now,
  };
  writeHouseholdsRaw([created, ...listHouseholds()]);
  return created;
}

/** Patch a household profile. Returns the updated profile, or null if not found. */
export function updateHousehold(
  id: string,
  patch: Partial<Omit<HouseholdProfile, "id" | "created_at">>
): HouseholdProfile | null {
  const all = listHouseholds();
  const idx = all.findIndex((h) => h.id === id);
  if (idx === -1) return null;
  const updated: HouseholdProfile = {
    ...all[idx],
    ...patch,
    id: all[idx].id,
    updated_at: new Date().toISOString(),
  };
  if (patch.name !== undefined) updated.normalized_name = normalizeHouseholdName(patch.name);
  all[idx] = updated;
  writeHouseholdsRaw(all);
  return updated;
}

/** Return chronological visit timeline for a household (newest first). */
export function getHouseholdTimeline(householdId: string): VisitRecord[] {
  if (!householdId) return [];
  const profile = getHousehold(householdId);
  const records = listRecords();

  return records
    .filter((r) => {
      if (r.household_id === householdId) return true;
      // Two homes can share a name, so a name only links visits that have no household at all.
      if (profile && !r.household_id) {
        const rName = normalizeHouseholdName(
          r.values?.woman_name ?? r.beneficiary_name ?? ""
        );
        return rName === profile.normalized_name;
      }
      return false;
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Return the most recent confirmed visit for a household (excluding optional visitId). */
export function getPreviousConfirmedVisit(
  householdId: string,
  excludeVisitId?: string
): VisitRecord | null {
  const timeline = getHouseholdTimeline(householdId);
  return (
    timeline.find(
      (r) => r.id !== excludeVisitId && r.confirmed !== false
    ) ?? null
  );
}

