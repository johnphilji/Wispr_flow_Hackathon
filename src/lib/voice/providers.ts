/**
 * providers.ts – Which recogniser listens, and what the worker is told about it.
 *
 *   browser_online   the browser's own speech service; audio usually leaves the phone
 *   browser_device   the browser's on-device recognition, only when it reports the language ready
 *   local_offline    a model this app downloaded with permission and verified
 *   manual           typing; always available
 *
 * "Only on this phone" is a promise: with it on, the online service is never used, not even as a
 * fallback. Without it, being offline moves to an on-device recogniser if there is one.
 */

"use client";

import { useEffect, useState } from "react";
import { SPEECH_TAG, type AppLang } from "../lang";
import { getModelState, modelLang, refreshModels, subscribeModels } from "./models";
import { LocalRecognition } from "./localRecognition";

export type ProviderId = "browser_online" | "browser_device" | "local_offline" | "manual";
export type VoiceMode = "offline" | "online" | "unavailable" | "manual";

export interface Capabilities {
  /** The browser has a speech API at all. */
  api: boolean;
  /** The browser itself says this language runs on the device. */
  device: boolean;
  /** Our own model for this language is installed. */
  local: boolean;
  online: boolean;
  onlyDevice: boolean;
}

export function chooseProvider(c: Capabilities): ProviderId {
  const onDevice: ProviderId | null = c.device ? "browser_device" : c.local ? "local_offline" : null;
  if (c.onlyDevice) return onDevice ?? "manual";
  if (c.online && c.api) return "browser_online";
  return onDevice ?? (c.api ? "browser_online" : "manual");
}

export function voiceMode(provider: ProviderId, online: boolean): VoiceMode {
  if (provider === "manual") return "manual";
  if (provider === "browser_online") return online ? "online" : "unavailable";
  return "offline";
}

/* ── Browser capabilities ───────────────────────────────────────────────── */

type PackState = "unavailable" | "downloadable" | "downloading" | "available";
interface NativeRecognition {
  new (): LocalRecognition & { processLocally?: boolean };
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<PackState>;
  install?: (o: { langs: string[]; processLocally: boolean }) => Promise<boolean>;
}

export function nativeRecognition(): NativeRecognition | undefined {
  if (typeof window === "undefined") return undefined;
  const win = window as unknown as Record<string, NativeRecognition | undefined>;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition;
}

const packs: Partial<Record<AppLang, PackState>> = {};
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());
export const packState = (lang: AppLang): PackState => packs[lang] ?? "unavailable";

/** Ask the browser; older ones have no answer, which means "not on this device". */
async function checkPack(lang: AppLang): Promise<void> {
  const Native = nativeRecognition();
  if (!Native?.available) return;
  try {
    packs[lang] = await Native.available({ langs: [SPEECH_TAG[lang]], processLocally: true });
  } catch {
    packs[lang] = "unavailable";
  }
  notify();
}

/** The browser's own language pack. Only call this from a tap. */
export async function installPack(lang: AppLang): Promise<boolean> {
  packs[lang] = "downloading";
  notify();
  try {
    await nativeRecognition()?.install?.({ langs: [SPEECH_TAG[lang]], processLocally: true });
  } catch {
    // checkPack() reports what is true now
  }
  await checkPack(lang);
  return packState(lang) === "available";
}

/* ── The worker's choice ────────────────────────────────────────────────── */

const ONLY_DEVICE_KEY = "asha.voice.only_device";
export function getOnlyDevice(): boolean {
  try {
    return localStorage.getItem(ONLY_DEVICE_KEY) === "1";
  } catch {
    return false;
  }
}
export function setOnlyDevice(on: boolean): void {
  try {
    if (on) localStorage.setItem(ONLY_DEVICE_KEY, "1");
    else localStorage.removeItem(ONLY_DEVICE_KEY);
  } catch {
    // Storage blocked: the choice lasts for this page only
  }
  notify();
}

export function currentProvider(lang: AppLang): ProviderId {
  return chooseProvider({
    api: Boolean(nativeRecognition()),
    device: packState(lang) === "available",
    local: getModelState().installed[modelLang(lang)] !== undefined,
    online: typeof navigator === "undefined" || navigator.onLine !== false,
    onlyDevice: getOnlyDevice(),
  });
}

/** A fresh recogniser for this language, or null when only typing is left. */
export function createRecogniser(lang: AppLang): LocalRecognition | null {
  const provider = currentProvider(lang);
  if (provider === "manual") return null;
  if (provider === "local_offline") return new LocalRecognition();
  const instance = new (nativeRecognition()!)();
  if (provider === "browser_device") instance.processLocally = true;
  return instance;
}

/** Re-renders when the network, the installed models or the worker's choice change. */
export function useProvider(lang: AppLang): { provider: ProviderId; mode: VoiceMode; pack: PackState } {
  const [, tick] = useState(0);
  // The server and the first paint assume the browser's service, as before.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const update = () => tick((n) => n + 1);
    setReady(true);
    listeners.add(update);
    const unsubscribe = subscribeModels(update);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    void checkPack(lang);
    if (getModelState().offered === null) void refreshModels();
    return () => {
      listeners.delete(update);
      unsubscribe();
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [lang]);
  if (!ready) return { provider: "browser_online", mode: "online", pack: "unavailable" };
  const provider = currentProvider(lang);
  return { provider, mode: voiceMode(provider, navigator.onLine !== false), pack: packState(lang) };
}
