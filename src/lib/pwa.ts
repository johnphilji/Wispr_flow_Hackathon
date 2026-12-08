/**
 * pwa.ts – Service-worker registration, persistent-storage request and connectivity hook.
 *
 * The service worker is only registered in production builds so `next dev` never serves stale
 * cached pages during development.
 */

"use client";

import { useEffect, useState } from "react";

export function registerServiceWorker(): void {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (process.env.NODE_ENV !== "production") return;

  const register = async () => {
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      // Hand the worker every build asset this page already loaded so it works offline next time.
      const urls = performance
        .getEntriesByType("resource")
        .map((e) => e.name)
        .filter((u) => u.includes("/_next/static/"));
      (reg.active ?? navigator.serviceWorker.controller)?.postMessage({ type: "CACHE_URLS", urls });
    } catch {
      // Registration can fail in private mode or unsupported browsers; the app still works online.
    }
  };

  if (document.readyState === "complete") void register();
  else window.addEventListener("load", () => void register(), { once: true });
}

/**
 * Ask the browser not to evict this origin's storage under pressure. Visit records live in
 * localStorage, so eviction would mean data loss for the worker.
 */
export async function requestPersistentStorage(): Promise<boolean | null> {
  try {
    if (typeof navigator === "undefined" || !navigator.storage?.persist) return null;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}

/** Live `navigator.onLine` value; `true` during SSR. */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}
