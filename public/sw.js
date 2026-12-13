/* ASHA Saathi service worker – seamless offline-first app shell.
 *
 * - Pages (navigations): network-first (with 2.5s timeout fallback on flaky networks),
 *   then cached page shell (query-agnostic), then legacy detail redirect, then /offline.html.
 * - Hashed build assets (/_next/static) including fonts/CSS/chunks, icons: cache-first.
 * - Precache scans BOTH HTML pages AND downloaded CSS bundles for /_next/static/* fonts/media
 *   so every bundled local font works offline on first visit.
 * - Visit data is in IndexedDB and is never read, cached or deleted here, also not on update.
 * - Offline speech models live in their own cache and are only removed by the worker.
 */

const CACHE_VERSION = "v21";
const CACHE_NAME = `asha-saathi-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";
const MAX_RUNTIME_ENTRIES = 350;
const NAV_TIMEOUT_MS = 2500;

const PRECACHE_PAGES = [
  "/",
  "/language",
  "/welcome",
  "/citizen",
  "/login",
  "/logo.png",
  "/logo-mark.webp",
  "/intro/hi.mp3",
  "/intro/en.mp3",
  "/intro/mr.mp3",
  "/intro/kn.mp3",
  "/dashboard",
  "/visit",
  "/households",
  "/households/view",
  "/programmes",
  "/record",
  "/referrals",
  "/referrals/slip",
  "/community",
  "/worklog",
  "/more",
  "/sos",
  "/voice-test",
  "/followups",
  "/registers",
  "/registers/view",
  "/registers/pregnancy",
  "/due",
  "/verify-queue",
  "/data",
  "/stress-test",
];
const PRECACHE_ASSETS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icons/apple-touch-icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
];

// Page chunks appear in the HTML as tags ("/_next/static/…") or only in Next's inline data ("static/chunks/…").
const STATIC_ASSET_RE = /(?:\/_next\/static\/|static\/(?:chunks|css|media)\/)[^"'\s)\\]+/g;
const findAssets = (text) =>
  [...text.matchAll(STATIC_ASSET_RE)].map((m) => (m[0].startsWith("/") ? m[0] : `/_next/${m[0]}`));

async function cacheQuietly(cache, url) {
  try {
    const res = await fetch(url, { cache: "no-cache" });
    if (res.ok) await cache.put(url, res.clone());
    return res;
  } catch {
    return null;
  }
}

async function precache() {
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(PRECACHE_ASSETS.map((u) => cacheQuietly(cache, u)));

  const assetUrls = new Set();
  await Promise.all(
    PRECACHE_PAGES.map(async (page) => {
      const res = await cacheQuietly(cache, page);
      if (!res || !res.ok) return;
      const html = await res.text();
      for (const u of findAssets(html)) assetUrls.add(u);
    })
  );

  // Download CSS & JS chunks first, and scan CSS bundles for local @font-face media URLs.
  const nestedMediaUrls = new Set();
  await Promise.all(
    [...assetUrls].map(async (u) => {
      const res = await cacheQuietly(cache, u);
      if (!res || !res.ok || !u.endsWith(".css")) return;
      const css = await res.text();
      for (const u of findAssets(css)) nestedMediaUrls.add(u);
    })
  );

  await Promise.all([...nestedMediaUrls].map((u) => cacheQuietly(cache, u)));
}

async function trimCache() {
  const cache = await caches.open(CACHE_NAME);
  const keys = await cache.keys();
  const excess = keys.length - MAX_RUNTIME_ENTRIES;
  for (let i = 0; i < excess; i++) {
    const path = new URL(keys[i].url).pathname;
    if (PRECACHE_PAGES.includes(path) || PRECACHE_ASSETS.includes(path)) continue;
    await cache.delete(keys[i]);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((n) => n.startsWith("asha-saathi-") && n !== CACHE_NAME)
          .map((n) => caches.delete(n))
      );
      await self.clients.claim();
    })()
  );
});

// Accept build asset URLs pushed from the client (JS chunks, CSS, woff2 fonts).
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "CACHE_URLS" || !Array.isArray(data.urls)) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      for (const raw of data.urls.slice(0, 250)) {
        let url;
        try {
          url = new URL(raw, self.location.origin);
        } catch {
          continue;
        }
        if (url.origin !== self.location.origin) continue;
        if (!url.pathname.startsWith("/_next/static/")) continue;
        if (await cache.match(url.pathname)) continue;
        await cacheQuietly(cache, url.pathname);
      }
    })()
  );
});

function isRscRequest(request, url) {
  return request.headers.get("RSC") === "1" || url.searchParams.has("_rsc");
}

function legacyRedirectTarget(pathname) {
  const hh = pathname.match(/^\/households\/(?!view$)([^/]+)\/?$/);
  if (hh) return `/households/view?id=${encodeURIComponent(decodeURIComponent(hh[1]))}`;
  const reg = pathname.match(/^\/registers\/(?!view$)([^/]+)\/?$/);
  if (reg) return `/registers/view?id=${encodeURIComponent(decodeURIComponent(reg[1]))}`;
  return null;
}

async function fetchWithTimeout(request, ms) {
  if (typeof AbortController === "undefined") return fetch(request);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function networkFirstPage(request) {
  const cache = await caches.open(CACHE_NAME);
  const url = new URL(request.url);
  try {
    const res = await fetchWithTimeout(request, NAV_TIMEOUT_MS);
    if (res.ok && res.type === "basic") {
      await cache.put(url.pathname, res.clone());
      trimCache();
    }
    return res;
  } catch {
    const cached =
      (await cache.match(url.pathname, { ignoreSearch: true })) ||
      (await cache.match(request, { ignoreSearch: true }));
    if (cached) return cached;

    const legacy = legacyRedirectTarget(url.pathname);
    if (legacy) {
      const shell = await cache.match(legacy.split("?")[0], { ignoreSearch: true });
      if (shell) return Response.redirect(legacy, 307);
    }

    const offline = await cache.match(OFFLINE_URL);
    return offline || new Response("Offline", { status: 503, statusText: "Offline" });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const url = new URL(request.url);
  const cached = await cache.match(url.pathname);
  if (cached) return cached;
  try {
    const res = await fetch(request);
    if (res.ok && res.type === "basic") await cache.put(url.pathname, res.clone());
    return res;
  } catch {
    return new Response("", { status: 504, statusText: "Offline" });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((res) => {
      if (res.ok && res.type === "basic") cache.put(request, res.clone());
      return res;
    })
    .catch(() => null);
  if (cached) return cached;
  const res = await network;
  return res || new Response("", { status: 504, statusText: "Offline" });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (/^\/(?:models|voices)\//.test(url.pathname)) return; // large; the app keeps its own verified copy
  if (isRscRequest(request, url)) return; // let Next.js fall back cleanly to a full navigation

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request));
    return;
  }
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    /\.(?:woff2?|ttf|otf)$/.test(url.pathname)
  ) {
    event.respondWith(cacheFirst(request));
    return;
  }
  event.respondWith(staleWhileRevalidate(request));
});

// Background Sync: wake an open app so it uploads its outbox. The app itself holds the login, so
// nothing is sent while it is closed; it syncs at the next start instead.
self.addEventListener("sync", (event) => {
  if (event.tag !== "asha-sync") return;
  event.waitUntil(
    self.clients
      .matchAll({ type: "window" })
      .then((clients) => clients.forEach((c) => c.postMessage({ type: "SYNC_NOW" })))
  );
});
