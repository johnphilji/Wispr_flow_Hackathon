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
import { authErrorOf, type AuthErrorCode } from "../authCopy";
import { getWorker, setWorker } from "../worker";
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
import { isIdle, lock, lockReason, markActive, unlock } from "../sessionLock";
import { getSupabase, readCloudConfig, supabaseRemote } from "./supabase";

export interface SyncState extends SyncCounts {
  configured: boolean;
  /** Who is signed in, or null. */
  user: string | null;
  /** The sign-in state is known (the stored session has been read). */
  authKnown: boolean;
  running: boolean;
  lastOutcome: SyncOutcome | null;
  /** She opened the link to choose a new password. */
  recovering: boolean;
  /** She opened an email link that no longer works. */
  linkExpired: boolean;
}

const INITIAL: SyncState = {
  configured: false,
  user: null,
  authKnown: false,
  running: false,
  lastOutcome: null,
  recovering: false,
  linkExpired: false,
  pending: 0,
  failed: 0,
  conflicts: [],
  lastSyncAt: null,
  cloudOutdated: false,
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

const LOOK_AGAIN_MS = 2 * 60_000;
let started = false;
/** Called once after the local store is open. Does nothing on the network without cloud settings. */
export function startSync(): void {
  if (started) return;
  started = true;
  set({ configured: readCloudConfig() !== null && getDb() !== null });
  void refreshCounts();
  subscribeLocalData(() => void refreshCounts());
  if (!state.configured) return;

  const { hash = "", pathname = "" } = window.location ?? {};
  if (/[#&]error(?:_code)?=/.test(hash)) {
    if (pathname !== "/login") window.location.replace(`/login${hash}`);
    else set({ linkExpired: true });
  }
  try {
    if (sessionStorage.getItem(RECOVERING)) set({ recovering: true });
  } catch {
    // No session storage
  }

  subscribeCommits(() => void syncNow());
  subscribeVillageMode(() => void syncNow({ force: true }));
  window.addEventListener("online", () => {
    void connectAuth();
    void syncNow({ force: true });
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void lockIfIdle().then(() => syncNow());
    else if (!isIdle()) markActive();
  });
  // Changes made on another phone, while this one stays open.
  setInterval(() => {
    if (!document.hidden && navigator.onLine && !state.running) void syncNow();
  }, LOOK_AGAIN_MS);
  navigator.serviceWorker?.addEventListener("message", (e) => {
    if (e.data?.type === "SYNC_NOW") void syncNow({ force: true });
  });
  void connectAuth();
}

/**
 * Not opened for a week: sign in again. With no internet she could not, and would be shut out of
 * her own records in the field, so then it waits for the next opening with internet.
 */
async function lockIfIdle(): Promise<void> {
  if (!isIdle()) return markActive();
  if (!navigator.onLine || lockReason()) return;
  if (!(await isLinkedToCloud())) return markActive();
  await signOut("idle");
}

let connected = false;
async function connectAuth() {
  if (connected) return;
  connected = true;
  try {
    await lockIfIdle();
    const sb = await getSupabase()!;
    sb.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setRecovering(true);
        if (window.location.pathname !== "/login") window.location.replace("/login");
      }
      // Supabase asks that no other call is made inside this callback.
      setTimeout(() => void onSession(sb, session?.user ?? null), 0);
    });
  } catch {
    connected = false;
    set({ authKnown: true });
  }
}

async function onSession(
  sb: SupabaseClient,
  user: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null
) {
  const d = getDb();
  if (user && d && !(await claimDevice(d, user.id))) {
    await sb.auth.signOut({ scope: "local" });
    return;
  }
  if (user) unlock();
  if (!user && !navigator.onLine && !lockReason()) {
    // An expired token cannot be renewed offline. The worker is still who they were.
    set({ authKnown: true, user: (await d?.getMeta<string>("owner_label")) ?? null });
    return;
  }
  // On a second phone she is greeted by the name she gave when making the account.
  const name = user?.user_metadata?.name;
  if (typeof name === "string" && name && !getWorker().name) setWorker({ ...getWorker(), name: name.slice(0, 40) });
  if (user) await d?.meta.put({ key: "owner_label", value: user.email ?? user.id });
  const changed = (user?.email ?? user?.id ?? null) !== state.user;
  set({ authKnown: true, user: user ? user.email ?? user.id : null });
  if (changed && user) void syncNow({ force: true });
}

const ANSWER_WITHIN_MS = 25_000;
/** A weak connection must end in a message, not an endless wait. */
async function ask<T>(request: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), ANSWER_WITHIN_MS);
  });
  return Promise.race([request, late]).finally(() => clearTimeout(timer));
}
/** Links in emails come back to this page. It must be on Supabase's list of redirect URLs. */
const returnTo = () => `${window.location.origin}/login`;

async function withAuth(fn: (sb: SupabaseClient) => Promise<AuthErrorCode | null>): Promise<AuthErrorCode | null> {
  const pending = getSupabase();
  if (!getDb() || !pending) return "unknown";
  try {
    return await fn(await ask(pending));
  } catch {
    return "network";
  }
}

/** null = signed in. */
export function signIn(email: string, password: string): Promise<AuthErrorCode | null> {
  return withAuth(async (sb) => {
    const { data, error } = await ask(sb.auth.signInWithPassword({ email, password }));
    if (error) return authErrorOf(error);
    if (!(await claimDevice(getDb()!, data.user.id))) {
      await sb.auth.signOut({ scope: "local" });
      return "other_worker";
    }
    await onSession(sb, data.user);
    return null;
  });
}

/** null = account made and signed in. "confirm_email" = made, but the link in the email comes first. */
export async function signUp(email: string, password: string, name = ""): Promise<AuthErrorCode | "confirm_email" | null> {
  // Otherwise the new account would be made and then refused on this phone.
  if (await isLinkedToCloud()) return "other_worker";
  let confirm = false;
  const error = await withAuth(async (sb) => {
    const { data, error } = await ask(
      sb.auth.signUp({ email, password, options: { emailRedirectTo: returnTo(), data: name ? { name } : undefined } })
    );
    if (error) return authErrorOf(error);
    // With email confirmation on, Supabase answers like this for an address that is already used.
    if (data.user && data.user.identities?.length === 0) return "exists";
    if (data.user && data.session) await onSession(sb, data.user);
    else confirm = true;
    return null;
  });
  return error ?? (confirm ? "confirm_email" : null);
}

export function resendConfirmation(email: string): Promise<AuthErrorCode | null> {
  return withAuth(async (sb) => {
    const { error } = await ask(sb.auth.resend({ type: "signup", email, options: { emailRedirectTo: returnTo() } }));
    return error ? authErrorOf(error) : null;
  });
}

export function requestPasswordReset(email: string): Promise<AuthErrorCode | null> {
  return withAuth(async (sb) => {
    const { error } = await ask(sb.auth.resetPasswordForEmail(email, { redirectTo: returnTo() }));
    return error ? authErrorOf(error) : null;
  });
}

/** After the link in the reset email has signed her in. */
export function saveNewPassword(password: string): Promise<AuthErrorCode | null> {
  return withAuth(async (sb) => {
    const { error } = await ask(sb.auth.updateUser({ password }));
    if (error) return authErrorOf(error);
    setRecovering(false);
    return null;
  });
}

/** Survives a reload between opening the link and choosing the password. */
const RECOVERING = "asha.recovering";
function setRecovering(on: boolean) {
  try {
    if (on) sessionStorage.setItem(RECOVERING, "1");
    else sessionStorage.removeItem(RECOVERING);
  } catch {
    // Only a reload would lose it
  }
  set({ recovering: on });
}

/** The address last used on this phone, to fill in the form. */
export async function lastEmail(): Promise<string> {
  const label = (await getDb()?.getMeta<string>("owner_label")) ?? "";
  return label.includes("@") ? label : "";
}

/** Local sign-out: works offline and leaves other devices signed in. Data stays on the phone. */
export async function signOut(why: "logout" | "idle" = "logout"): Promise<void> {
  lock(why);
  setRecovering(false);
  set({ user: null, lastOutcome: null });
  const sb = await getSupabase();
  await sb?.auth.signOut({ scope: "local" });
}

/** Remove everything from this phone. The session goes first, or a sync would bring it all back. */
export async function wipeDevice(): Promise<void> {
  if (state.user) await signOut();
  await exclusively(wipeLocalData);
  unlock(); // nothing is left to protect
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
