/**
 * schema.ts – IndexedDB schema (Dexie). Each row wraps the existing domain object in `data` and
 * adds only what storage and sync need, so nothing is stored twice.
 */

import Dexie, { type Table } from "dexie";
import type {
  AshaWorkEntry,
  CommunityEventRecord,
  FollowUpAction,
  HouseholdProfile,
  MemberProfile,
  ReferralRecord,
  UniversalActivity,
  VisitRecord,
} from "../types";

export type EntityType = "household" | "visit" | "followup";
/** Parents first: the server refuses a visit whose household it has never seen. */
export const ENTITY_TYPES: readonly EntityType[] = ["household", "visit", "followup"];

export type CompanionType = "member" | "activity" | "referral" | "community" | "worklog";
export const COMPANION_TYPES: readonly CompanionType[] = [
  "member",
  "activity",
  "referral",
  "community",
  "worklog",
];

export interface CompanionMap {
  member: MemberProfile;
  activity: UniversalActivity;
  referral: ReferralRecord;
  community: CommunityEventRecord;
  worklog: AshaWorkEntry;
}
export type CompanionEntity = CompanionMap[CompanionType];

/** Everything that goes to the cloud, parents first. */
export type SyncType = EntityType | CompanionType;
export const SYNC_TYPES: readonly SyncType[] = [...ENTITY_TYPES, ...COMPANION_TYPES];
export const isCompanionType = (type: SyncType): type is CompanionType =>
  (COMPANION_TYPES as readonly string[]).includes(type);

export type CompanionRow<T extends CompanionEntity = CompanionEntity> = EntityRow<T>;

export interface EntityMap {
  household: HouseholdProfile;
  visit: VisitRecord;
  followup: FollowUpAction;
}
export type Entity = EntityMap[EntityType] | CompanionEntity;

/**
 * local_only: never uploaded (demo data). pending: has unsent changes. synced: the cloud
 * acknowledged this exact state. failed: the cloud refused it. conflict: a person must choose.
 */
export type SyncStatus = "local_only" | "pending" | "synced" | "failed" | "conflict";

export interface EntityRow<T extends Entity = Entity> {
  id: string;
  household_id: string | null;
  worker_id: string | null;
  data: T;
  /** Counts local writes; detects that another tab changed the row first. */
  rev: number;
  /** Server version this row is based on; 0 = never acknowledged. */
  version: number;
  sync_status: SyncStatus;
  updated_at: string;
  deleted_at: string | null;
}

export interface OutboxEntry {
  seq?: number;
  entity_type: SyncType;
  entity_id: string;
  operation: "upsert" | "delete";
  payload: Entity | null;
  idempotency_key: string;
  created_at: string;
  attempt_count: number;
  last_attempt_at: string | null;
  /** Epoch ms; 0 = now. */
  next_attempt_at: number;
  /** "sent" entries are frozen: the server may have applied them before the reply was lost. */
  status: "queued" | "sent" | "failed" | "blocked";
  last_error: string | null;
}

export interface ConflictRow {
  id?: number;
  entity_type: SyncType;
  entity_id: string;
  /** null = deleted on that side */
  local: Entity | null;
  server: Entity | null;
  server_version: number;
  detected_at: string;
  resolved_at: string | null;
  /** Both copies stay here after resolution, as the audit trail. */
  resolution: "mine" | "theirs" | null;
}

export interface QuarantineRow {
  id?: number;
  source: string;
  reason: string;
  raw: string;
  created_at: string;
}

export const DB_NAME = "asha-saathi";

export class AshaDatabase extends Dexie {
  households!: Table<EntityRow<HouseholdProfile>, string>;
  visits!: Table<EntityRow<VisitRecord>, string>;
  followups!: Table<EntityRow<FollowUpAction>, string>;
  outbox!: Table<OutboxEntry, number>;
  conflicts!: Table<ConflictRow, number>;
  meta!: Table<{ key: string; value: unknown }, string>;
  quarantine!: Table<QuarantineRow, number>;
  members!: Table<CompanionRow<MemberProfile>, string>;
  activities!: Table<CompanionRow<UniversalActivity>, string>;
  referrals!: Table<CompanionRow<ReferralRecord>, string>;
  community!: Table<CompanionRow<CommunityEventRecord>, string>;
  worklog!: Table<CompanionRow<AshaWorkEntry>, string>;
  idScans!: Table<{ member_id: string; image: string; captured_at: string }, string>;

  constructor(name = DB_NAME) {
    super(name);
    // Never edit a released version: add this.version(2).stores(...).upgrade(...) below it.
    this.version(1).stores({
      households: "id, sync_status",
      visits: "id, household_id, sync_status",
      followups: "id, household_id, sync_status",
      outbox: "++seq, status, [entity_type+entity_id]",
      conflicts: "++id, [entity_type+entity_id]",
      meta: "key",
      quarantine: "++id",
    });
    this.version(2).stores({
      members: "id, sync_status",
      activities: "id, sync_status",
      referrals: "id, sync_status",
      community: "id, sync_status",
      worklog: "id, sync_status",
    });
    // Card photos waiting to be read (idScans.ts). Never in a backup, never synced.
    this.version(3).stores({ idScans: "member_id" });
    // Members, records, referrals, meetings and the diary now sync: same row shape as the rest.
    this.version(4)
      .stores({ members: "id, sync_status", activities: "id, sync_status", referrals: "id, sync_status", community: "id, sync_status", worklog: "id, sync_status" })
      .upgrade(async (tx) => {
        for (const name of ["members", "activities", "referrals", "community", "worklog"]) {
          await tx.table(name).toCollection().modify((row) => {
            row.household_id ??= (row.data as { household_id?: string })?.household_id ?? null;
            row.worker_id ??= null;
            row.rev ??= 1;
            row.version ??= 0;
            row.deleted_at ??= null;
          });
        }
      });
  }

  rows(type: SyncType): Table<EntityRow, string> {
    if (isCompanionType(type)) return this.companionRows(type) as unknown as Table<EntityRow, string>;
    const table =
      type === "household" ? this.households : type === "visit" ? this.visits : this.followups;
    return table as unknown as Table<EntityRow, string>;
  }

  companionRows(type: CompanionType): Table<CompanionRow, string> {
    switch (type) {
      case "member":
        return this.members as unknown as Table<CompanionRow, string>;
      case "activity":
        return this.activities as unknown as Table<CompanionRow, string>;
      case "referral":
        return this.referrals as unknown as Table<CompanionRow, string>;
      case "community":
        return this.community as unknown as Table<CompanionRow, string>;
      case "worklog":
        return this.worklog as unknown as Table<CompanionRow, string>;
    }
  }

  async getMeta<T>(key: string): Promise<T | undefined> {
    return (await this.meta.get(key))?.value as T | undefined;
  }

  entriesFor(type: SyncType, id: string): Promise<OutboxEntry[]> {
    return this.outbox.where("[entity_type+entity_id]").equals([type, id]).sortBy("seq");
  }

  async openConflict(type: SyncType, id: string): Promise<ConflictRow | undefined> {
    const all = await this.conflicts.where("[entity_type+entity_id]").equals([type, id]).toArray();
    return all.find((c) => !c.resolved_at);
  }
}
