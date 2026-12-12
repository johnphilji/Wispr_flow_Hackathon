/**
 * companionGateway.ts – Non-destructive integration facade for Supabase Auth and multi-entity
 * synchronisation across ASHA Saathi (core v1 + Work Companion v2 entities).
 *
 * IMPORTANT:
 * - Never writes to Supabase or migrates local IndexedDB records automatically.
 * - Preserves offline-first IndexedDB storage as the primary source of truth on the device.
 * - Clearly distinguishes between unconfigured, signed-out, offline, and ready states.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { listActivities } from "../activities";
import { listCommunityEvents } from "../community";
import { listFollowUps } from "../followups";
import { listHouseholds } from "../households";
import { listMembers } from "../members";
import { listReferrals } from "../referrals";
import { listRecords } from "../storage";
import { getSupabase, isSupabaseConfigured } from "./supabase";

export type CloudEntityKind =
  | "households"
  | "members"
  | "visits"
  | "activities"
  | "followups"
  | "referrals"
  | "community";

export interface SyncReadinessReport {
  configured: boolean;
  localCounts: Record<CloudEntityKind, number>;
  migrationNote: string;
}

/** Reports whether Supabase credentials are valid and how many local records exist per domain. */
export function getSyncReadiness(): SyncReadinessReport {
  return {
    configured: isSupabaseConfigured(),
    localCounts: {
      households: listHouseholds().filter((h) => !h.is_demo).length,
      members: listMembers().filter((m) => !m.is_demo).length,
      visits: listRecords().filter((r) => r.input_mode !== "simulated").length,
      activities: listActivities().filter((a) => a.input_mode !== "simulated").length,
      followups: listFollowUps().filter((f) => !f.id.startsWith("demo_")).length,
      referrals: listReferrals().filter((r) => !r.is_demo).length,
      community: listCommunityEvents().filter((c) => !c.is_demo).length,
    },
    migrationNote:
      "Local IndexedDB remains primary. Push sync requires authenticated Supabase session and RLS tables deployed on the target project.",
  };
}

/** Auth boundary helpers delegating strictly to the browser singleton when configured. */
export const cloudAuth = {
  isConfigured: isSupabaseConfigured,

  async getClient(): Promise<SupabaseClient | null> {
    const promise = getSupabase();
    if (!promise) return null;
    return promise;
  },

  async getSessionUser(): Promise<{ id: string; email?: string } | null> {
    const sb = await this.getClient();
    if (!sb) return null;
    const { data, error } = await sb.auth.getUser();
    if (error || !data.user) return null;
    return { id: data.user.id, email: data.user.email ?? undefined };
  },
};
