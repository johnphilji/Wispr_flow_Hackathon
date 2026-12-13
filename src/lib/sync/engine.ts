/**
 * engine.ts – One sync run: push the outbox, then pull changes. Works on IndexedDB and a `Remote`,
 * with no browser or Supabase code, so every failure can be tested.
 *
 * Rules it keeps:
 * - An entry leaves the outbox only when the server has acknowledged it.
 * - Entries are marked "sent" before the request, so a lost reply is retried with the same key.
 * - A server copy never replaces a record that has unsent edits here; that becomes a conflict.
 */

import { enqueue, ensureOutbox, householdIdOf } from "../db/localStore";
import {
  SYNC_TYPES,
  isCompanionType,
  type AshaDatabase,
  type ConflictRow,
  type Entity,
  type EntityRow,
  type SyncType,
  type OutboxEntry,
} from "../db/schema";

export type RemoteErrorKind = "network" | "auth" | "server";
export class RemoteError extends Error {
  constructor(public kind: RemoteErrorKind) {
    super(kind);
    this.name = "RemoteError";
  }
}

export interface PushChange {
  entity_type: SyncType;
  entity_id: string;
  operation: "upsert" | "delete";
  idempotency_key: string;
  base_version: number;
  data: Entity | null;
}
export interface PushResult {
  idempotency_key: string;
  status: "applied" | "conflict" | "rejected";
  version?: number;
  server_data?: Entity | null;
  error?: string;
}
export interface PullPage {
  changes: Array<{
    entity_type: SyncType;
    entity_id: string;
    version: number;
    /** null = deleted */
    data: Entity | null;
  }>;
  cursor: number;
  more: boolean;
}
export interface Remote {
  push(changes: PushChange[]): Promise<PushResult[]>;
  pull(after: number): Promise<PullPage>;
  /** Does this cloud know members, records, referrals, meetings and the diary yet? */
  everything(): Promise<boolean>;
}

const BATCH = 25;
const BACKOFF_BASE_MS = 5_000;
export const BACKOFF_MAX_MS = 5 * 60_000;

/** 5 s, 10 s, 20 s … at most 5 minutes, spread out so phones do not all retry together. */
export function backoffMs(attempts: number, random = Math.random()): number {
  const full = Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** Math.max(0, attempts - 1));
  return Math.round(full * (0.75 + random * 0.25));
}

/** Same content regardless of key order; undefined and missing are the same. */
export function sameData(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(x), ...Object.keys(y)]);
  return Array.from(keys).every((k) => sameData(x[k], y[k]));
}

const tables = (d: AshaDatabase) => [...SYNC_TYPES.map((t) => d.rows(t)), d.outbox, d.conflicts, d.meta];

export type SyncOutcome = "ok" | RemoteErrorKind;

export async function runSync(d: AshaDatabase, remote: Remote, now = () => Date.now()): Promise<SyncOutcome> {
  await ensureOutbox(d);
  try {
    // A cloud without the newest SQL file would refuse these records; they wait here instead.
    if (!(await d.getMeta<boolean>(CLOUD_KNOWS_ALL))) {
      let ready: boolean | null = null;
      try {
        ready = await remote.everything();
        await d.meta.put({ key: CLOUD_KNOWS_ALL, value: ready });
      } catch (err) {
        // Unknown because of the connection: the push below meets the same problem and backs off.
        if (err instanceof RemoteError && err.kind === "auth") throw err;
      }
      if (!ready) await holdCompanions(d, now() + (ready === null ? BACKOFF_BASE_MS : BACKOFF_MAX_MS));
    }
    for (;;) {
      const batch = await takeBatch(d, now());
      if (batch.length === 0) break;
      let results: PushResult[];
      try {
        results = await remote.push(batch.map((b) => b.change));
      } catch (err) {
        await postpone(d, batch.map((b) => b.entry), err, now());
        throw err;
      }
      await applyResults(d, batch.map((b) => b.entry), results, now());
    }
    await pullAll(d, remote);
  } catch (err) {
    return err instanceof RemoteError ? err.kind : "server";
  }
  await d.meta.put({ key: "last_sync_at", value: new Date(now()).toISOString() });
  return "ok";
}

const CLOUD_KNOWS_ALL = "cloud_knows_all";
/** Not the old "pull_cursor": an earlier app version moved that one past records it did not know. */
const CURSOR = "pull_cursor_all";

async function holdCompanions(d: AshaDatabase, until: number) {
  await d.outbox.toCollection().modify((e) => {
    if (isCompanionType(e.entity_type)) e.next_attempt_at = until;
  });
}

// ── Push ───────────────────────────────────────────────────────────────────

/** The oldest due entry of each record, parents first, marked as sent in the same transaction. */
async function takeBatch(d: AshaDatabase, now: number) {
  return d.transaction("rw", tables(d), async () => {
    const open = await d.outbox.orderBy("seq").toArray();
    const seen = new Set<string>();
    const due: OutboxEntry[] = [];
    for (const e of open) {
      const key = `${e.entity_type}:${e.entity_id}`;
      if (seen.has(key)) continue; // an older entry for this record goes first
      seen.add(key);
      if ((e.status === "queued" || e.status === "sent") && e.next_attempt_at <= now) due.push(e);
    }
    due.sort(
      (a, b) =>
        SYNC_TYPES.indexOf(a.entity_type) - SYNC_TYPES.indexOf(b.entity_type) || a.seq! - b.seq!
    );
    const batch: Array<{ entry: OutboxEntry; change: PushChange }> = [];
    for (const e of due.slice(0, BATCH)) {
      const entry: OutboxEntry = {
        ...e,
        status: "sent",
        attempt_count: e.attempt_count + 1,
        last_attempt_at: new Date(now).toISOString(),
      };
      await d.outbox.put(entry);
      const row = await d.rows(e.entity_type).get(e.entity_id);
      batch.push({
        entry,
        change: {
          entity_type: e.entity_type,
          entity_id: e.entity_id,
          operation: e.operation,
          idempotency_key: e.idempotency_key,
          base_version: row?.version ?? 0,
          data: e.payload,
        },
      });
    }
    return batch;
  });
}

async function postpone(d: AshaDatabase, entries: OutboxEntry[], err: unknown, now: number) {
  const kind = err instanceof RemoteError ? err.kind : "server";
  await d.outbox.bulkPut(
    entries.map((e) => ({
      ...e,
      last_error: kind,
      next_attempt_at: kind === "auth" ? 0 : now + backoffMs(e.attempt_count),
    }))
  );
}

async function applyResults(d: AshaDatabase, sent: OutboxEntry[], results: PushResult[], now: number) {
  const byKey = new Map(results.map((r) => [r.idempotency_key, r]));
  await d.transaction("rw", tables(d), async () => {
    const owner = (await d.getMeta<string>("owner_id")) ?? null;
    for (const entry of sent) {
      const result = byKey.get(entry.idempotency_key);
      const table = d.rows(entry.entity_type);
      const row = await table.get(entry.entity_id);

      if (!result || result.status === "rejected") {
        // Kept for the worker to see and retry; a refusal never deletes local data.
        await d.outbox.put({ ...entry, status: "failed", last_error: result?.error ?? "no_answer" });
        if (row) await table.put({ ...row, sync_status: "failed" });
        continue;
      }
      if (result.status === "conflict") {
        if (row) await openConflict(d, entry.entity_type, row, result.server_data ?? null, result.version ?? 0, now);
        continue;
      }
      await d.outbox.delete(entry.seq!);
      if (!row) continue;
      const left = await d.entriesFor(entry.entity_type, entry.entity_id);
      if (row.deleted_at && left.length === 0) {
        await table.delete(row.id); // the cloud has the tombstone now
        continue;
      }
      await table.put({
        ...row,
        worker_id: row.worker_id ?? owner,
        version: result.version ?? row.version,
        sync_status: left.length === 0 ? "synced" : "pending",
      });
    }
  });
}

// ── Pull ───────────────────────────────────────────────────────────────────

async function pullAll(d: AshaDatabase, remote: Remote) {
  const key = (await d.getMeta<boolean>(CLOUD_KNOWS_ALL)) ? CURSOR : "pull_cursor";
  let cursor = (await d.getMeta<number>(key)) ?? 0;
  const changes: PullPage["changes"] = [];
  for (;;) {
    const page = await remote.pull(cursor);
    changes.push(...page.changes);
    cursor = page.cursor;
    if (!page.more) break;
  }
  // All pages at once, so a visit is never on the phone without its household.
  await d.transaction("rw", tables(d), async () => {
    const owner = (await d.getMeta<string>("owner_id")) ?? null;
    for (const c of changes) await applyRemote(d, c, owner);
    await d.meta.put({ key, value: cursor });
  });
}

async function applyRemote(d: AshaDatabase, c: PullPage["changes"][number], owner: string | null) {
  const table = d.rows(c.entity_type);
  const row = await table.get(c.entity_id);
  if (row && row.version >= c.version) return;
  const updated_at = new Date().toISOString();

  if (!row) {
    if (!c.data) return;
    await table.put({
      id: c.entity_id,
      household_id: householdIdOf(c.entity_type, c.data),
      worker_id: owner,
      data: c.data,
      rev: 1,
      version: c.version,
      sync_status: "synced",
      updated_at,
      deleted_at: null,
    });
    return;
  }
  const unsent = await d.entriesFor(c.entity_type, c.entity_id);
  const localData = row.deleted_at ? null : row.data;
  if (unsent.length > 0 && !sameData(localData, c.data)) {
    await openConflict(d, c.entity_type, row, c.data, c.version, Date.now());
    return;
  }
  await d.outbox.bulkDelete(unsent.map((e) => e.seq!));
  await closeConflict(d, c.entity_type, row, "mine");
  await putServerCopy(d, c.entity_type, row, c.data, c.version);
}

async function putServerCopy(
  d: AshaDatabase,
  type: SyncType,
  row: EntityRow,
  data: Entity | null,
  version: number
) {
  if (!data) {
    await d.rows(type).delete(row.id);
    return;
  }
  await d.rows(type).put({
    ...row,
    data,
    household_id: householdIdOf(type, data),
    version,
    rev: row.rev + 1,
    sync_status: "synced",
    updated_at: new Date().toISOString(),
    deleted_at: null,
  });
}

// ── Conflicts ──────────────────────────────────────────────────────────────

async function openConflict(
  d: AshaDatabase,
  type: SyncType,
  row: EntityRow,
  server: Entity | null,
  version: number,
  now: number
) {
  const existing = await d.openConflict(type, row.id);
  await d.conflicts.put({
    ...(existing ?? { entity_type: type, entity_id: row.id, resolved_at: null, resolution: null }),
    detected_at: existing?.detected_at ?? new Date(now).toISOString(),
    local: row.deleted_at ? null : row.data,
    server,
    server_version: version,
  });
  const next: EntityRow = { ...row, sync_status: "conflict" };
  await d.rows(type).put(next);
  const entries = await d.entriesFor(type, row.id);
  await d.outbox.bulkDelete(entries.map((e) => e.seq!));
  // Blocked: stays in the outbox, is not sent until the worker has chosen.
  await enqueue(d, type, next, row.deleted_at ? "delete" : "upsert", new Date(now).toISOString());
}

async function closeConflict(d: AshaDatabase, type: SyncType, row: EntityRow, resolution: "mine" | "theirs") {
  const open = await d.openConflict(type, row.id);
  if (!open) return;
  await d.conflicts.put({
    ...open,
    local: row.deleted_at ? null : row.data, // includes edits made after the conflict appeared
    resolved_at: new Date().toISOString(),
    resolution,
  });
}

/** Only ever called from the worker's own choice on screen. Both copies stay in `conflicts`. */
export async function resolveConflict(d: AshaDatabase, conflict: ConflictRow, keep: "mine" | "theirs") {
  const { entity_type: type, entity_id: id } = conflict;
  await d.transaction("rw", tables(d), async () => {
    const open = await d.openConflict(type, id);
    const row = await d.rows(type).get(id);
    if (!open || !row) return;
    await closeConflict(d, type, row, keep);
    const entries = await d.entriesFor(type, id);
    await d.outbox.bulkDelete(entries.map((e) => e.seq!));
    if (keep === "theirs") {
      await putServerCopy(d, type, row, open.server, open.server_version);
      return;
    }
    // Based on the version the worker has now seen; if it moved on again, they are asked again.
    const next: EntityRow = { ...row, version: open.server_version, sync_status: "pending" };
    await d.rows(type).put(next);
    await enqueue(d, type, next, row.deleted_at ? "delete" : "upsert", new Date().toISOString());
  });
}

// ── Queue helpers ──────────────────────────────────────────────────────────

/** Connection is back, or the worker pressed "sync now": do not wait for the backoff. */
export async function clearBackoff(d: AshaDatabase, includeFailed = false) {
  await d.transaction("rw", tables(d), async () => {
    for (const e of await d.outbox.toArray()) {
      if (e.status === "failed" && includeFailed) {
        await d.outbox.put({ ...e, status: "sent", next_attempt_at: 0 });
        const row = await d.rows(e.entity_type).get(e.entity_id);
        if (row) await d.rows(e.entity_type).put({ ...row, sync_status: "pending" });
      } else if (e.next_attempt_at > 0) {
        await d.outbox.put({ ...e, next_attempt_at: 0 });
      }
    }
  });
}

export interface SyncCounts {
  pending: number;
  failed: number;
  conflicts: ConflictRow[];
  lastSyncAt: string | null;
  /** The cloud database still needs the newest SQL file. */
  cloudOutdated: boolean;
  nextAttemptAt: number | null;
}

export async function readCounts(d: AshaDatabase): Promise<SyncCounts> {
  const entries = await d.outbox.toArray();
  const waiting = entries.filter((e) => e.status === "queued" || e.status === "sent");
  return {
    pending: waiting.length,
    failed: entries.filter((e) => e.status === "failed").length,
    conflicts: (await d.conflicts.toArray()).filter((c) => !c.resolved_at),
    lastSyncAt: (await d.getMeta<string>("last_sync_at")) ?? null,
    cloudOutdated: (await d.getMeta<boolean>(CLOUD_KNOWS_ALL)) === false,
    nextAttemptAt: waiting.length ? Math.min(...waiting.map((e) => e.next_attempt_at)) : null,
  };
}

/**
 * A phone belongs to one worker at a time, so one worker's unsent visits can never be uploaded
 * under another's name. Returns false if it already belongs to someone else.
 */
export async function claimDevice(d: AshaDatabase, workerId: string): Promise<boolean> {
  return d.transaction("rw", d.meta, async () => {
    const owner = await d.getMeta<string>("owner_id");
    if (owner && owner !== workerId) return false;
    await d.meta.put({ key: "owner_id", value: workerId });
    return true;
  });
}
