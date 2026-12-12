/**
 * manager.ts – Decides when to sync and holds what the screens show about it.
 * Triggers: app start, connection back, app in front again, a local save, a retry timer, and
 * Background Sync where the browser has it. One tab syncs at a time (Web Locks).
 */

"use client";

import { useSyncExternalStore } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterExternalChange, getDb, subscribeCommits, subscribeLocalData, wipeLocalData } from "../db/localStore";
import type { ConflictRow } from "../db/schema";
import type { AuthErrorCode } from "../offlineCopy";
import {
  claimDevice,
  clearBackoff,
  readCounts,
  resolveConflict,
  runSync,
  type SyncCounts,
  type SyncOutcome,
} from "./engine";
import { isVillageMode, subscribeVillageMode } from "../villageMode";
import { getSupabase, readCloudConfig, supabaseRemote } from "./supabase";

export interface SyncState extends SyncCounts {
  configured: boolean;
  /** Who is signed in, or null. */
  user: string | null;
  /** The sign-in state is known (the stored session has been read). */
  authKnown: boolean;
  running: boolean;
  lastOutcome: SyncOutcome | null;
}

const INITIAL: SyncState = {
  configured: false,
  user: null,
  authKnown: false,
  running: false,
  lastOutcome: null,
  pending: 0,
  failed: 0,
  conflicts: [],
  lastSyncAt: null,
  nextAttemptAt: null,
};

let state = INITIAL;
const listeners = new Set<() => void>();
function set(patch: Partial<SyncState>) {
  state = { ...state, ...patch };
  listeners.forEach((f) => f());
}

export function useSync(): SyncState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
    () => INITIAL
  );
}

async function refreshCounts() {
  const d = getDb();
  if (d) set(await readCounts(d));
}

let retryTimer: ReturnType<typeof setTimeout> | null = null;
let again = false;

async function exclusively(fn: () => Promise<void>) {
  if (navigator.locks) await navigator.locks.request("asha-sync", fn);
  else await fn(); // Old browsers: idempotency keys still prevent duplicates.
}

export async function syncNow(options: { force?: boolean; retryFailed?: boolean } = {}): Promise<void> {
  const d = getDb();
  if (!d || !state.user || isVillageMode()) return;
  if (state.running) {
    again = true;
    return;
  }
  if (!navigator.onLine) {
    requestBackgroundSync();
    return;
  }
  set({ running: true });
  try {
    const sb = await getSupabase()!;
    if (options.force || options.retryFailed) await clearBackoff(d, options.retryFailed);
    await exclusively(async () => {
      const outcome = await runSync(d, supabaseRemote(sb));
      set({ lastOutcome: outcome });
      // The login expired for good (a refresh would have renewed it): ask to sign in again.
      if (outcome === "auth") set({ user: null });
    });
    await afterExternalChange();
  } catch {
    set({ lastOutcome: "network" });
  } finally {
    set({ running: false });
    await refreshCounts().catch(() => {});
  }
  if (state.lastOutcome !== "ok") requestBackgroundSync();
  if (again) {
    again = false;
    void syncNow();
    return;
  }
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  if (state.pending > 0 && state.lastOutcome !== "auth") {
    const wait = Math.max(1_000, (state.nextAttemptAt ?? 0) - Date.now());
    retryTimer = setTimeout(() => void syncNow(), wait);
  }
}

/** Wakes an open but idle app when the connection returns. Never the only trigger. */
function requestBackgroundSync() {
  if (state.pending === 0) return;
  void navigator.serviceWorker
    ?.getRegistration()
    .then((reg) =>
      (reg as unknown as { sync?: { register(tag: string): Promise<void> } } | undefined)?.sync?.register("asha-sync")
    )
    .catch(() => {});
}

let started = false;
/** Called once after the local store is open. Does nothing on the network without cloud settings. */
export function startSync(): void {
  if (started) return;
  started = true;
  set({ configured: readCloudConfig() !== null && getDb() !== null });
  void refreshCounts();
  subscribeLocalData(() => void refreshCounts());
  if (!state.configured) return;

  subscribeCommits(() => void syncNow());
  subscribeVillageMode(() => void syncNow({ force: true }));
  window.addEventListener("online", () => {
    void connectAuth();
    void syncNow({ force: true });
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void syncNow();
  });
  navigator.serviceWorker?.addEventListener("message", (e) => {
    if (e.data?.type === "SYNC_NOW") void syncNow({ force: true });
  });
  void connectAuth();
}

let connected = false;
async function connectAuth() {
  if (connected) return;
  connected = true;
  try {
    const sb = await getSupabase()!;
    sb.auth.onAuthStateChange((_event, session) => {
      // Supabase asks that no other call is made inside this callback.
      setTimeout(() => void onSession(sb, session?.user ?? null), 0);
    });
  } catch {
    connected = false;
    set({ authKnown: true });
  }
}

async function onSession(sb: SupabaseClient, user: { id: string; email?: string } | null) {
  const d = getDb();
  if (user && d && !(await claimDevice(d, user.id))) {
    await sb.auth.signOut({ scope: "local" });
    return;
  }
  if (!user && !navigator.onLine) {
    // An expired token cannot be renewed offline. The worker is still who they were.
    set({ authKnown: true, user: (await d?.getMeta<string>("owner_label")) ?? null });
    return;
  }
  if (user) await d?.meta.put({ key: "owner_label", value: user.email ?? user.id });
  const changed = (user?.email ?? user?.id ?? null) !== state.user;
  set({ authKnown: true, user: user ? user.email ?? user.id : null });
  if (changed && user) void syncNow({ force: true });
}

/** null = signed in. */
export async function signIn(email: string, password: string): Promise<AuthErrorCode | null> {
  const d = getDb();
  const pending = getSupabase();
  if (!d || !pending) return "unknown";
  try {
    const sb = await pending;
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.status === 400 || error.status === 422 || /invalid|credentials/i.test(error.message ?? "")) {
        return "bad_login";
      }
      return error.status ? "unknown" : "network";
    }
    if (!(await claimDevice(d, data.user.id))) {
      await sb.auth.signOut({ scope: "local" });
      return "other_worker";
    }
    await onSession(sb, data.user);
    return null;
  } catch {
    return "network";
  }
}

/** Create account when Email Auth is enabled on Supabase. null = created/signed in. */
export async function signUp(email: string, password: string): Promise<AuthErrorCode | null> {
  const d = getDb();
  const pending = getSupabase();
  if (!d || !pending) return "unknown";
  try {
    const sb = await pending;
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) {
      if (error.status === 400 || error.status === 422) return "bad_login";
      return error.status ? "unknown" : "network";
    }
    if (data.user && data.session) {
      await onSession(sb, data.user);
    }
    return null;
  } catch {
    return "network";
  }
}

/** Local sign-out: works offline and leaves other devices signed in. Data stays on the phone. */
export async function signOut(): Promise<void> {
  const sb = await getSupabase();
  await sb?.auth.signOut({ scope: "local" });
  set({ user: null, lastOutcome: null });
}

/** Remove everything from this phone. The session goes first, or a sync would bring it all back. */
export async function wipeDevice(): Promise<void> {
  if (state.user) await signOut();
  await exclusively(wipeLocalData);
  await refreshCounts();
}

export async function chooseVersion(conflict: ConflictRow, keep: "mine" | "theirs"): Promise<void> {
  const d = getDb();
  if (!d) return;
  await resolveConflict(d, conflict, keep);
  await afterExternalChange();
  await refreshCounts();
  void syncNow();
}

/** Once a phone is tied to a cloud account, a "replace" restore would delete cloud records too. */
export async function isLinkedToCloud(): Promise<boolean> {
  return Boolean(await getDb()?.getMeta<string>("owner_id"));
}
