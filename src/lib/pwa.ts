/**
 * pwa.ts – Service-worker registration, persistent-storage request and connectivity hook.
 *
 * The service worker is only registered in production builds so `next dev` never serves stale
 * cached pages during development.
 */

"use client";

import { useEffect, useState } from "react";

function collectLoadedStaticUrls(): string[] {
  if (typeof performance === "undefined") return [];
  return performance
    .getEntriesByType("resource")
    .map((e) => e.name)
    .filter((u) => u.includes("/_next/static/"));
}

function sendAssetsToWorker(worker: ServiceWorker | null | undefined): void {
  if (!worker) return;
  const urls = collectLoadedStaticUrls();
  if (urls.length > 0) {
    worker.postMessage({ type: "CACHE_URLS", urls });
  }
}

export function registerServiceWorker(): void {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (process.env.NODE_ENV !== "production") return;

  const register = async () => {
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      sendAssetsToWorker(reg.active ?? navigator.serviceWorker.controller);

      reg.addEventListener("updatefound", () => {
        const next = reg.installing;
        if (!next) return;
        next.addEventListener("statechange", () => {
          if (next.state === "activated") {
            sendAssetsToWorker(next);
          }
        });
      });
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
