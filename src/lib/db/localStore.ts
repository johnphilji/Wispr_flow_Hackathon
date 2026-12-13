/**
 * localStore.ts – The app's data layer. IndexedDB is the primary store; screens read a mirror of
 * it held in memory, so the existing synchronous modules keep working.
 *
 * - `transact(fn)` stages every write made inside `fn` and commits them, with their sync-outbox
 *   entries, in one IndexedDB transaction. It resolves only once the data is on the device.
 * - On failure nothing is kept: the mirror is reloaded and StorageWriteError is thrown.
 * - Browsers without IndexedDB fall back to the original localStorage lists, without cloud sync.
 */

import { newId, stableId } from "../ids";
import {
  AshaDatabase,
  COMPANION_TYPES,
  ENTITY_TYPES,
  type CompanionEntity,
  type CompanionMap,
  type CompanionRow,
  type CompanionType,
  type Entity,
  type EntityMap,
  type EntityRow,
  type EntityType,
  type SyncStatus,
  type SyncType,
  SYNC_TYPES,
} from "./schema";

/** Thrown when data could not be written (storage full, disabled, changed in another tab). */
export class StorageWriteError extends Error {
  constructor(message = "Could not save to device storage") {
    super(message);
    this.name = "StorageWriteError";
  }
}

export const LEGACY_KEYS: Record<EntityType, string> = {
  household: "asha.households.v1",
  visit: "asha.records.v1",
  followup: "asha.followups.v1",
};
export const COMPANION_KEYS: Record<CompanionType, string> = {
  member: "asha.members.v1",
  activity: "asha.activities.v1",
  referral: "asha.referrals.v1",
  community: "asha.community.v1",
  worklog: "asha.worklog.v1",
};
/** Set once IndexedDB holds the data, so a later failure to open it is never read as "empty". */
const DB_READY_KEY = "asha.db_ready.v1";

export type Validator = (item: unknown) => boolean;
export type Validators = Record<EntityType, Validator>;

interface StagedOp {
  type: EntityType;
  id: string;
  /** null = delete */
  data: Entity | null;
  expectedRev: number;
  /** Mirror row before this unit touched it, for undo. */
  before: EntityRow | undefined;
}
type Mirror = Record<EntityType, Map<string, EntityRow>>;
type CompanionMirror = Record<CompanionType, Map<string, CompanionRow>>;

const emptyMirror = (): Mirror => ({ household: new Map(), visit: new Map(), followup: new Map() });
const emptyCompanionMirror = (): CompanionMirror => ({
  member: new Map(),
  activity: new Map(),
  referral: new Map(),
  community: new Map(),
  worklog: new Map(),
});

let db: AshaDatabase | null = null;
let mirror: Mirror = emptyMirror();
let companionMirror: CompanionMirror = emptyCompanionMirror();
let staged: Map<string, StagedOp> | null = null;
let queue: Promise<unknown> = Promise.resolve();
/** Raised on every failed commit, so commits staged on top of the lost one fail too. */
let generation = 0;
let pendingCommits = 0;
let companionWrite: Promise<void> = Promise.resolve();
let channel: BroadcastChannel | null = null;
const changeListeners = new Set<() => void>();
const failureListeners = new Set<() => void>();
const commitListeners = new Set<() => void>();

/** The open database, or null while closed and in browsers without IndexedDB. */
export function getDb(): AshaDatabase | null {
  return db;
}

// ── Reading ────────────────────────────────────────────────────────────────

export function readAll<K extends EntityType>(type: K, isValid: Validator): EntityMap[K][] {
  if (db) return Array.from(mirror[type].values(), (r) => r.data as EntityMap[K]);
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(LEGACY_KEYS[type]) ?? "[]");
    return Array.isArray(parsed) ? (parsed.filter(isValid) as EntityMap[K][]) : [];
  } catch {
    return [];
  }
}

export function readCompanionAll<K extends CompanionType>(
  type: K,
  isValid: Validator
): CompanionMap[K][] {
  if (db) return Array.from(companionMirror[type].values(), (r) => r.data as CompanionMap[K]);
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(COMPANION_KEYS[type]) ?? "[]");
    return Array.isArray(parsed) ? (parsed.filter(isValid) as CompanionMap[K][]) : [];
  } catch {
    return [];
  }
}

export function writeCompanionAll<K extends CompanionType>(
  type: K,
  next: CompanionMap[K][]
): void {
  const now = new Date().toISOString();
  if (!db) {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(COMPANION_KEYS[type], JSON.stringify(next));
      changeListeners.forEach((f) => f());
    } catch {
      failureListeners.forEach((f) => f());
      throw new StorageWriteError();
    }
    return;
  }

  const before = companionMirror[type];
  const nextMap = new Map<string, CompanionRow>();
  const changed: CompanionRow[] = [];
  for (const item of next) {
    const known = before.get(item.id);
    if (known && (known.data === item || JSON.stringify(known.data) === JSON.stringify(item))) {
      nextMap.set(item.id, known);
      continue;
    }
    const row: CompanionRow = {
      ...(known ?? (blankRow(item.id) as CompanionRow)),
      household_id: householdIdOf(type, item),
      data: item,
      rev: (known?.rev ?? 0) + 1,
      sync_status: "pending",
      updated_at: (item as { updated_at?: string }).updated_at ?? now,
    };
    nextMap.set(item.id, row);
    changed.push(row);
  }
  const removed = Array.from(before.keys()).filter((id) => !nextMap.has(id));
  companionMirror[type] = nextMap;
  changeListeners.forEach((f) => f());

  const d = db;
  // Only real differences are written, so rows saved by another tab are never cleared. Counted as
  // pending, so a reload for another save cannot replace the mirror with a list that lacks these.
  pendingCommits++;
  companionWrite = queue.then(async () => {
    let failed = false;
    try {
      await d.transaction("rw", [d.companionRows(type), d.households, d.visits, d.outbox, d.meta], async () => {
        const owner = (await d.getMeta<string>("owner_id")) ?? null;
        for (const id of removed) {
          const stored = await d.rows(type).get(id);
          if (stored && !stored.deleted_at) await removeRow(d, type, stored, now);
        }
        for (const row of changed) {
          const stored = await d.rows(type).get(row.id);
          // Same revision: only the cloud's acknowledgement may be newer. Otherwise someone else's
          // change arrived in between; keeping the old version number makes the cloud ask, not lose it.
          const version = stored && stored.rev === row.rev - 1 ? stored.version : row.version;
          const next: EntityRow = { ...row, version, worker_id: stored?.worker_id ?? owner };
          const syncable = await isSyncable(d, type, next.data);
          next.sync_status = !syncable ? "local_only" : stored?.sync_status === "conflict" ? "conflict" : "pending";
          await d.rows(type).put(next);
          if (syncable) await enqueue(d, type, next, "upsert", now);
        }
      });
    } catch {
      failed = true;
    }
    pendingCommits--;
    await reloadMirror().catch(() => {});
    if (failed) {
      failureListeners.forEach((f) => f());
      throw new StorageWriteError();
    }
    channel?.postMessage("changed");
    commitListeners.forEach((f) => f());
  });
  queue = companionWrite.catch(() => {});
}

/** Resolves once the latest companion write is on this device; rejects if it could not be saved. */
export function companionSaved(): Promise<void> {
  return companionWrite;
}

export function upsertCompanion<K extends CompanionType>(
  type: K,
  item: CompanionMap[K],
  isValid: Validator
): void {
  const list = readCompanionAll(type, isValid);
  const idx = list.findIndex((x) => x.id === item.id);
  const next = idx >= 0 ? list.map((x, i) => (i === idx ? item : x)) : [item, ...list];
  writeCompanionAll(type, next);
}

export function removeCompanion<K extends CompanionType>(
  type: K,
  id: string,
  isValid: Validator
): boolean {
  const list = readCompanionAll(type, isValid);
  const next = list.filter((x) => x.id !== id);
  if (next.length === list.length) return false;
  writeCompanionAll(type, next);
  return true;
}

export function syncStatusOf(type: EntityType, id: string): SyncStatus | null {
  return mirror[type].get(id)?.sync_status ?? null;
}

// ── Writing ────────────────────────────────────────────────────────────────

/** Make the stored list equal `next`. Only real differences are written. */
export function writeAll<K extends EntityType>(type: K, next: EntityMap[K][]): void {
  if (!db) {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(LEGACY_KEYS[type], JSON.stringify(next));
    } catch {
      failureListeners.forEach((f) => f());
      throw new StorageWriteError();
    }
    return;
  }
  if (!staged) {
    // A write outside transact(): still atomic, and a failure is announced to the whole app.
    transact(() => writeAll(type, next)).catch(() => failureListeners.forEach((f) => f()));
    return;
  }
  const rows = mirror[type];
  const keep = new Set<string>();
  for (const data of next) {
    keep.add(data.id);
    const row = rows.get(data.id);
    if (row && (row.data === data || JSON.stringify(row.data) === JSON.stringify(data))) continue;
    stage(type, data.id, data);
  }
  for (const id of Array.from(rows.keys())) if (!keep.has(id)) stage(type, id, null);
}

function stage(type: EntityType, id: string, data: Entity | null) {
  const key = `${type}:${id}`;
  const row = mirror[type].get(id);
  const first = staged!.get(key);
  const expectedRev = first ? first.expectedRev : row?.rev ?? 0;
  staged!.set(key, { type, id, data, expectedRev, before: first ? first.before : row });
  if (data === null) {
    mirror[type].delete(id);
    return;
  }
  mirror[type].set(id, {
    ...(row ?? blankRow(id)),
    household_id: householdIdOf(type, data),
    data,
    rev: expectedRev + 1,
    sync_status: "pending",
  });
}

function blankRow(id: string): EntityRow {
  return {
    id,
    household_id: null,
    worker_id: null,
    data: { id } as Entity,
    rev: 0,
    version: 0,
    sync_status: "pending",
    updated_at: "",
    deleted_at: null,
  };
}

export function householdIdOf(type: SyncType, data: Entity): string | null {
  if (type === "household") return data.id;
  return (data as { household_id?: string }).household_id ?? null;
}

/**
 * Run `fn` (synchronously) and save everything it wrote as one unit. Resolves with fn's result
 * after the data is durably on this device. If `fn` throws, nothing is written.
 */
export function transact<T>(fn: () => T): Promise<T> {
  if (staged) {
    // Nested: part of the outer unit
    try {
      return Promise.resolve(fn());
    } catch (err) {
      return Promise.reject(err);
    }
  }
  if (!db) return legacyTransact(fn);

  const unit = new Map<string, StagedOp>();
  staged = unit;
  let result: T;
  try {
    result = fn();
  } catch (err) {
    unit.forEach((op) => {
      if (op.before) mirror[op.type].set(op.id, op.before);
      else mirror[op.type].delete(op.id);
    });
    return Promise.reject(err);
  } finally {
    staged = null;
  }
  if (unit.size === 0) return queue.then(() => result);

  const startedAt = generation;
  pendingCommits++;
  const commit = queue.then(async () => {
    try {
      if (generation !== startedAt) throw new StorageWriteError("An earlier change was not saved");
      await commitOps(Array.from(unit.values()));
    } catch (err) {
      generation++;
      pendingCommits--;
      await reloadMirror().catch(() => {});
      throw err instanceof StorageWriteError ? err : new StorageWriteError();
    }
    pendingCommits--;
    await reloadMirror();
    channel?.postMessage("changed");
    commitListeners.forEach((f) => f());
    return result;
  });
  queue = commit.catch(() => {});
  return commit;
}

function legacyTransact<T>(fn: () => T): Promise<T> {
  let previous: Array<[string, string | null]> = [];
  try {
    previous = ENTITY_TYPES.map((t) => [LEGACY_KEYS[t], localStorage.getItem(LEGACY_KEYS[t])]);
    return Promise.resolve(fn());
  } catch (err) {
    for (const [key, value] of previous) {
      try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch {
        // Best effort rollback.
      }
    }
    return Promise.reject(err);
  }
}

async function commitOps(ops: StagedOp[]): Promise<void> {
  const d = db!;
  const now = new Date().toISOString();
  const ordered = [...ops].sort(
    (a, b) => ENTITY_TYPES.indexOf(a.type) - ENTITY_TYPES.indexOf(b.type)
  );
  await d.transaction("rw", [d.households, d.visits, d.followups, d.outbox, d.meta], async () => {
    const owner = (await d.getMeta<string>("owner_id")) ?? null;
    for (const op of ordered) {
      const table = d.rows(op.type);
      const row = await table.get(op.id);
      const currentRev = row && !row.deleted_at ? row.rev : 0;
      if (currentRev !== op.expectedRev) {
        throw new StorageWriteError("This record was changed in another tab");
      }
      if (op.data === null) {
        if (row) await removeRow(d, op.type, row, now);
        continue;
      }
      const syncable = await isSyncable(d, op.type, op.data);
      const next: EntityRow = {
        ...(row ?? blankRow(op.id)),
        household_id: householdIdOf(op.type, op.data),
        worker_id: row?.worker_id ?? owner,
        data: op.data,
        rev: op.expectedRev + 1,
        updated_at: now,
        deleted_at: null,
        sync_status: !syncable
          ? "local_only"
          : row?.sync_status === "conflict"
          ? "conflict"
          : "pending",
      };
      await table.put(next);
      if (syncable) await enqueue(d, op.type, next, "upsert", now);
    }
  });
}

/** Never-uploaded rows simply go; anything the server may know becomes a tombstone. */
async function removeRow(d: AshaDatabase, type: SyncType, row: EntityRow, now: string) {
  const entries = await d.entriesFor(type, row.id);
  const serverMayKnow = row.version > 0 || entries.some((e) => e.status === "sent");
  if (!serverMayKnow) {
    await d.outbox.bulkDelete(entries.map((e) => e.seq!));
    await d.rows(type).delete(row.id);
    return;
  }
  const next: EntityRow = {
    ...row,
    rev: row.rev + 1,
    updated_at: now,
    deleted_at: now,
    sync_status: row.sync_status === "conflict" ? "conflict" : "pending",
  };
  await d.rows(type).put(next);
  await enqueue(d, type, next, "delete", now);
}

/** Demo households, and replayed (simulated) narrations, never leave the device. */
async function isSyncable(d: AshaDatabase, type: SyncType, data: Entity): Promise<boolean> {
  if (data.id.startsWith("demo-") || (data as { is_demo?: boolean }).is_demo) return false;
  if (type === "activity") {
    const a = data as CompanionMap["activity"];
    if (!a.confirmed || a.input_mode === "simulated") return false;
  }
  if (type === "community" || (type === "worklog" && !householdIdOf(type, data))) return true;
  if (type === "household") return !(data as EntityMap["household"]).is_demo;
  if (type === "visit" && (data as EntityMap["visit"]).input_mode === "simulated") return false;
  const householdId = householdIdOf(type, data);
  const home = householdId ? await d.households.get(householdId) : undefined;
  if (!home || home.data.is_demo || home.id.startsWith("demo-")) return false;
  const visitId = type === "followup" ? (data as EntityMap["followup"]).visit_id : undefined;
  if (visitId && (await d.visits.get(visitId))?.data.input_mode === "simulated") return false;
  return true;
}

/** Add to the outbox. An unsent entry for the same record is replaced; a sent one is kept. */
export async function enqueue(
  d: AshaDatabase,
  type: SyncType,
  row: EntityRow,
  operation: "upsert" | "delete",
  now: string
): Promise<void> {
  const open = await d.entriesFor(type, row.id);
  await d.outbox.bulkDelete(open.filter((e) => e.status !== "sent").map((e) => e.seq!));
  await d.outbox.add({
    entity_type: type,
    entity_id: row.id,
    operation,
    payload: operation === "delete" ? null : row.data,
    idempotency_key: newId(),
    created_at: now,
    attempt_count: 0,
    last_attempt_at: null,
    next_attempt_at: 0,
    status: row.sync_status === "conflict" ? "blocked" : "queued",
    last_error: null,
  });
}

/**
 * Safety net at start-up and before each sync: every row that should be uploaded has an outbox
 * entry, e.g. after migration or after a demo household became a real one.
 */
export async function ensureOutbox(d: AshaDatabase): Promise<void> {
  const now = new Date().toISOString();
  await d.transaction("rw", [...SYNC_TYPES.map((t) => d.rows(t)), d.outbox], async () => {
    for (const type of SYNC_TYPES) {
      const rows = await d.rows(type).where("sync_status").anyOf("local_only", "pending").toArray();
      for (const row of rows) {
        if ((await d.entriesFor(type, row.id)).length > 0) continue;
        if (!row.deleted_at && !(await isSyncable(d, type, row.data))) {
          if (row.sync_status !== "local_only") {
            await d.rows(type).put({ ...row, sync_status: "local_only" });
          }
          continue;
        }
        const next: EntityRow = { ...row, sync_status: "pending" };
        await d.rows(type).put(next);
        await enqueue(d, type, next, row.deleted_at ? "delete" : "upsert", now);
      }
    }
  });
}

// ── Change notices ─────────────────────────────────────────────────────────

function subscribeTo(set: Set<() => void>, fn: () => void): () => void {
  set.add(fn);
  return () => {
    set.delete(fn);
  };
}
/** Data on this device changed: a finished save, another tab, or a sync. */
export const subscribeLocalData = (fn: () => void) => subscribeTo(changeListeners, fn);
/** A write that nobody was waiting for could not be saved. */
export const subscribeWriteFailures = (fn: () => void) => subscribeTo(failureListeners, fn);
/** A local save finished, so the sync engine can start at once. */
export const subscribeCommits = (fn: () => void) => subscribeTo(commitListeners, fn);

/** Re-read everything from IndexedDB (after a save, a sync or another tab's write). */
export async function reloadMirror(): Promise<void> {
  const d = db;
  if (!d) return;
  const next = emptyMirror();
  const nextCompanion = emptyCompanionMirror();
  const allTables = [
    d.households,
    d.visits,
    d.followups,
    d.members,
    d.activities,
    d.referrals,
    d.community,
    d.worklog,
  ];
  await d.transaction("r", allTables, async () => {
    for (const type of ENTITY_TYPES) {
      for (const row of await d.rows(type).toArray()) {
        if (!row.deleted_at) next[type].set(row.id, row);
      }
    }
    for (const ctype of COMPANION_TYPES) {
      for (const row of await d.companionRows(ctype).toArray()) {
        if (!row.deleted_at) nextCompanion[ctype].set(row.id, row);
      }
    }
  });
  // Saves still on their way are newer than what was just read; the last one reloads again.
  if (pendingCommits > 0 || staged || db !== d) return;
  mirror = next;
  companionMirror = nextCompanion;
  changeListeners.forEach((f) => f());
}

/** For the sync engine, which changes rows directly. */
export async function afterExternalChange(): Promise<void> {
  await reloadMirror();
  channel?.postMessage("changed");
}

// ── Start-up and migration ─────────────────────────────────────────────────

export type LocalStoreState = "ready" | "legacy";
let initialising: Promise<LocalStoreState> | null = null;

interface MigrationMark {
  at: string;
  ids: Record<EntityType, string[]>;
  quarantined: number;
  legacy_removed: boolean;
}

/**
 * Open IndexedDB, migrate localStorage data once, fill the mirror. Rejects if the database exists
 * but cannot be opened: showing an empty register then would look like lost data.
 */
export function initLocalStore(validators: Validators): Promise<LocalStoreState> {
  if (!initialising) {
    initialising = open(validators).catch((err) => {
      initialising = null;
      throw err;
    });
  }
  return initialising;
}

async function open(validators: Validators): Promise<LocalStoreState> {
  const usedBefore = localStorage.getItem(DB_READY_KEY) === "1";
  if (typeof indexedDB === "undefined") {
    if (usedBefore) throw new Error("IndexedDB is not available");
    return "legacy";
  }
  const d = new AshaDatabase();
  try {
    await d.open();
    await migrateLegacy(d, validators);
    await migrateCompanionLegacy(d);
    await ensureOutbox(d);
  } catch (err) {
    d.close();
    if (usedBefore) throw err;
    return "legacy"; // e.g. old private modes: localStorage is untouched
  }
  db = d;
  await reloadMirror();
  try {
    localStorage.setItem(DB_READY_KEY, "1");
  } catch {
    // Full localStorage does not matter any more.
  }
  if (typeof BroadcastChannel !== "undefined") {
    channel = new BroadcastChannel("asha-data");
    channel.onmessage = () => void reloadMirror().catch(() => {});
  }
  return "ready";
}

async function migrateLegacy(d: AshaDatabase, validators: Validators): Promise<void> {
  const mark = await d.getMeta<MigrationMark>("legacy_migration");
  if (mark) {
    if (mark.legacy_removed) return;
    // A later start: only once every copied row is still there may the old copy go.
    for (const type of ENTITY_TYPES) {
      const found = await d.rows(type).bulkGet(mark.ids[type]);
      if (found.some((r) => !r)) return;
    }
    for (const type of ENTITY_TYPES) localStorage.removeItem(LEGACY_KEYS[type]);
    await d.meta.put({ key: "legacy_migration", value: { ...mark, legacy_removed: true } });
    return;
  }

  const now = new Date().toISOString();
  const good: Record<EntityType, Entity[]> = { household: [], visit: [], followup: [] };
  const bad: Array<{ source: string; reason: string; raw: string }> = [];
  for (const type of ENTITY_TYPES) {
    const source = LEGACY_KEYS[type];
    const raw = localStorage.getItem(source);
    if (!raw) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      bad.push({ source, reason: "unreadable_list", raw });
      continue;
    }
    for (const item of Array.isArray(parsed) ? parsed : [parsed]) {
      if (validators[type](item)) good[type].push(withStableIds(type, item as Entity));
      else bad.push({ source, reason: "invalid_item", raw: JSON.stringify(item) ?? "" });
    }
  }

  await d.transaction(
    "rw",
    [d.households, d.visits, d.followups, d.meta, d.quarantine],
    async () => {
      const ids: MigrationMark["ids"] = { household: [], visit: [], followup: [] };
      for (const type of ENTITY_TYPES) {
        const rows = new Map<string, EntityRow>();
        for (const data of good[type]) {
          rows.set(data.id, {
            ...blankRow(data.id),
            household_id: householdIdOf(type, data),
            data,
            rev: 1,
            updated_at: data.updated_at ?? now,
          });
        }
        await d.rows(type).bulkPut(Array.from(rows.values()));
        ids[type] = Array.from(rows.keys());
      }
      await d.quarantine.bulkAdd(bad.map((b) => ({ ...b, created_at: now })));
      const value: MigrationMark = { at: now, ids, quarantined: bad.length, legacy_removed: false };
      await d.meta.put({ key: "legacy_migration", value });
    }
  );
  // ensureOutbox() then queues the migrated rows and marks demo rows local_only.
}

async function migrateCompanionLegacy(d: AshaDatabase): Promise<void> {
  const already = await d.getMeta<boolean>("companion_migrated");
  if (already) return;
  const now = new Date().toISOString();
  const tables = COMPANION_TYPES.map((t) => d.companionRows(t));
  await d.transaction("rw", [...tables, d.meta], async () => {
    for (const ctype of COMPANION_TYPES) {
      const key = COMPANION_KEYS[ctype];
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) continue;
        const rows: CompanionRow[] = [];
        for (const item of parsed) {
          if (!item || typeof item !== "object" || typeof (item as { id?: unknown }).id !== "string") {
            continue;
          }
          const c = item as CompanionEntity;
          const isDemo = Boolean((c as { is_demo?: boolean }).is_demo) || c.id.startsWith("demo-");
          rows.push({
            ...(blankRow(c.id) as CompanionRow),
            household_id: householdIdOf(ctype, c),
            rev: 1,
            data: c,
            sync_status: isDemo ? "local_only" : "pending",
            updated_at: (c as { updated_at?: string }).updated_at ?? now,
          });
        }
        if (rows.length > 0) await d.companionRows(ctype).bulkPut(rows);
      } catch {
        // Ignore corrupted legacy list; leave original storage key intact if unreadable.
      }
    }
    await d.meta.put({ key: "companion_migrated", value: true });
  });
}

/** Old ids become UUIDs, together with every reference to them. */
export function withStableIds<T extends Entity>(type: EntityType, item: T): T {
  const out = { ...item, id: stableId(item.id) };
  const refs = out as { household_id?: string; visit_id?: string; closed_by_visit_id?: string };
  if (refs.household_id) refs.household_id = stableId(refs.household_id);
  if (type === "followup") {
    if (refs.visit_id) refs.visit_id = stableId(refs.visit_id);
    if (refs.closed_by_visit_id) refs.closed_by_visit_id = stableId(refs.closed_by_visit_id);
  }
  return out;
}

/**
 * Remove every household, visit and follow-up from this device, with the outbox and conflicts.
 * Copies already in the cloud are not touched, and the device is no longer tied to a worker.
 */
export async function wipeLocalData(): Promise<void> {
  const d = db;
  if (d) {
    await queue;
    await d.transaction("rw", d.tables, async () => {
      for (const table of d.tables) await table.clear();
      const ids = { household: [], visit: [], followup: [] };
      const value: MigrationMark = {
        at: new Date().toISOString(),
        ids,
        quarantined: 0,
        legacy_removed: true,
      };
      await d.meta.put({ key: "legacy_migration", value });
    });
  }
  for (const type of ENTITY_TYPES) localStorage.removeItem(LEGACY_KEYS[type]);
  for (const ctype of COMPANION_TYPES) localStorage.removeItem(COMPANION_KEYS[ctype]);
  localStorage.removeItem("asha.contacts.v1"); // emergency.ts: other people's phone numbers
  localStorage.removeItem("asha.kit.v1"); // kitStock.ts
  localStorage.removeItem("asha.ai.v1"); // ai/ask.ts: permission for online answers
  companionMirror = emptyCompanionMirror();
  await afterExternalChange();
}

/** Tests only: close everything so a restart can be simulated. */
export async function closeLocalStoreForTests(): Promise<void> {
  await queue;
  channel?.close();
  channel = null;
  db?.close();
  db = null;
  mirror = emptyMirror();
  companionMirror = emptyCompanionMirror();
  staged = null;
  initialising = null;
}
