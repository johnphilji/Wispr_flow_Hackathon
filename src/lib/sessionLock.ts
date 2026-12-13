/**
 * sessionLock.ts – After logging out, or a week without opening the app, the worker signs in again.
 * Records stay on the phone meanwhile. Only a phone that has used an account can be locked.
 */

import { setLocalAccess } from "./localAccess";

const LOCK = "asha.signed_out";
const ACTIVE = "asha.last_active";
export const IDLE_DAYS = 7;

export type LockReason = "logout" | "idle";

export function lockReason(): LockReason | null {
  try {
    const why = localStorage.getItem(LOCK);
    return why === "idle" || why === "logout" ? why : null;
  } catch {
    return null;
  }
}

export function lock(why: LockReason): void {
  setLocalAccess(false); // or "Start without an account" from earlier would open it again
  try {
    localStorage.setItem(LOCK, why);
  } catch {
    // Asked again next time
  }
}

export function unlock(now = Date.now()): void {
  try {
    localStorage.removeItem(LOCK);
    localStorage.setItem(ACTIVE, String(now));
  } catch {
    // Nothing to remember it with
  }
}

/** Not opened for IDLE_DAYS. The first time there is nothing to compare with. */
export function isIdle(now = Date.now()): boolean {
  try {
    const last = Number(localStorage.getItem(ACTIVE));
    return last > 0 && now - last > IDLE_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

export function markActive(now = Date.now()): void {
  try {
    localStorage.setItem(ACTIVE, String(now));
  } catch {
    // Not remembered
  }
}
