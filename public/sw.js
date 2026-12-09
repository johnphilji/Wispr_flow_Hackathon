/* ASHA Saathi service worker – offline-first app shell.
 *
 * - Pages (navigations): network-first, falling back to the cached page, then /offline.html.
 * - Hashed build assets (/_next/static), icons, fonts: cache-first.
 * - React Server Component fetches are never served from cache: if they fail offline,
 *   Next.js falls back to a full navigation, which this worker answers from cache.
 * - All visit data lives in localStorage on the device; this worker never sees or sends it.
 *
 * Bump CACHE_VERSION when changing this file's caching behaviour.
 */

const CACHE_VERSION = "v4";
const CACHE_NAME = `asha-saathi-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";
const MAX_RUNTIME_ENTRIES = 250;

const PRECACHE_PAGES = [
  "/",
  "/dashboard",
  "/visit",
  "/households",
  "/households/view",
  "/followups",
  "/registers",
  "/registers/view",
  "/due",
  "/data",
];
const PRECACHE_ASSETS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

const STATIC_ASSET_RE = /\/_next\/static\/[^"'\s)\\]+/g;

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
      for (const m of html.matchAll(STATIC_ASSET_RE)) assetUrls.add(m[0]);
    })
  );
  await Promise.all([...assetUrls].map((u) => cacheQuietly(cache, u)));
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

// The page sends the build assets it already loaded so they are available offline too.
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "CACHE_URLS" || !Array.isArray(data.urls)) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      for (const raw of data.urls.slice(0, 200)) {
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

async function networkFirstPage(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const res = await fetch(request);
    if (res.ok && res.type === "basic") {
      const url = new URL(request.url);
      await cache.put(url.pathname, res.clone());
      trimCache();
    }
    return res;
  } catch {
    const url = new URL(request.url);
    const cached = (await cache.match(url.pathname)) || (await cache.match(request));
    if (cached) return cached;
    const offline = await cache.match(OFFLINE_URL);
    return offline || new Response("Offline", { status: 503, statusText: "Offline" });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const url = new URL(request.url);
  const cached = await cache.match(url.pathname);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok && res.type === "basic") await cache.put(url.pathname, res.clone());
  return res;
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
  if (isRscRequest(request, url)) return; // let Next.js handle failure with a full navigation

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
