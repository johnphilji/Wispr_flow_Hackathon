/**
 * villageMode.ts – One switch for the village: voice is understood only on this phone and cloud
 * sync waits. Turning it off brings back whatever voice setting was there before.
 */

"use client";

import { useSyncExternalStore } from "react";
import { getOnlyDevice, setOnlyDevice } from "./voice/providers";

const KEY = "asha.village_mode";
const BEFORE_KEY = "asha.village_mode.voice_before";
const listeners = new Set<() => void>();

export function isVillageMode(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/** False when the phone refuses to keep the choice: then nothing was switched. */
export function setVillageMode(on: boolean): boolean {
  if (on === isVillageMode()) return true;
  try {
    if (on) {
      localStorage.setItem(BEFORE_KEY, getOnlyDevice() ? "1" : "0");
      localStorage.setItem(KEY, "1");
      setOnlyDevice(true);
    } else {
      setOnlyDevice(localStorage.getItem(BEFORE_KEY) === "1");
      localStorage.removeItem(KEY);
      localStorage.removeItem(BEFORE_KEY);
    }
  } catch {
    return false;
  }
  listeners.forEach((f) => f());
  return true;
}

/** Her tap on "use online voice": both switches that keep the voice on this phone go off. */
export function allowOnlineVoice(): void {
  setVillageMode(false);
  setOnlyDevice(false);
}

export function subscribeVillageMode(fn: () => void): () => void {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}

export const useVillageMode = (): boolean => useSyncExternalStore(subscribeVillageMode, isVillageMode, () => false);
