/** localAccess.ts – "Start without an account" was chosen on this phone. */

const KEY = "asha.local_access";

export function hasLocalAccess(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setLocalAccess(on: boolean): void {
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // Asked again next time
  }
}
