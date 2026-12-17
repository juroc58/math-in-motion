/**
 * public/sw.js
 *
 * Lightweight, dependency-free service worker for Math in Motion.
 *
 * Strategy:
 *  - HTML shell routes (/, /explore, /offline) and /deck/*, /for-you pages use
 *    stale-while-revalidate: serve cached page instantly then refresh in the
 *    background into the runtime cache. Fresh runtime entries are checked
 *    before any precached shell copy so updates are actually read back.
 *  - Static shell assets (/manifest.json, /icon.svg, /katex/katex.min.css)
 *    are precached on install and served cache-first.
 *  - Immutable /_next/static/* assets are served cache-first.
 *  - /_next/data/* route JSON is served cache-first.
 *  - /media/* assets: network-first with cache fallback.
 *  - /offline is served as a fallback for failed navigation requests when no
 *    cached copy of the requested page exists.
 *
 * Register only in production builds via src/components/sw-registration.tsx so
 * Next.js dev / HMR is never interrupted.
 */

// Bump CACHE_NAME on any release that adds, removes, or changes a shell asset
// so stale shell entries from previous deploys are discarded on activate.
const CACHE_NAME = "mim-shell-v5";
const RUNTIME_CACHE = "mim-runtime-v1";
const OFFLINE_URL = "/offline";

const SHELL_HTML_PATHS = ["/", "/explore", OFFLINE_URL];
const SHELL_STATIC_ASSETS = [
  "/manifest.json",
  "/icon.svg",
  "/katex/katex.min.css",
];
const SHELL_ASSETS = [...SHELL_HTML_PATHS, ...SHELL_STATIC_ASSETS];

const CACHE_FIRST_PREFIXES = ["/_next/static/", "/_next/data/"];
const SWR_PREFIXES = ["/deck/", "/explore", "/for-you"]; // stale-while-revalidate: pages
const NETWORK_FIRST_PREFIXES = ["/media/"]; // media assets: network-first

function isShellHtml(url) {
  return SHELL_HTML_PATHS.includes(url.pathname);
}

function isShellStatic(url) {
  return SHELL_STATIC_ASSETS.includes(url.pathname);
}

function cacheFirst(url) {
  return CACHE_FIRST_PREFIXES.some((p) => url.pathname.startsWith(p));
}

function swr(url) {
  return isShellHtml(url) || SWR_PREFIXES.some((p) => url.pathname.startsWith(p));
}

function networkFirst(url) {
  return NETWORK_FIRST_PREFIXES.some((p) => url.pathname.startsWith(p));
}

function putInRuntimeCache(request, response) {
  // Clone synchronously before the response body can be consumed.
  const copy = response.clone();
  caches
    .open(RUNTIME_CACHE)
    .then((cache) => cache.put(request, copy))
    .catch(() => {});
}

function matchFresh(request) {
  return caches
    .open(RUNTIME_CACHE)
    .then((c) => c.match(request))
    .then((hit) => hit || caches.match(request));
}

function offlineFallback() {
  return caches
    .match(OFFLINE_URL)
    .then((cached) => cached || Response.error());
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        // Precache each asset individually so one missing file doesn't fail install.
        Promise.allSettled(SHELL_ASSETS.map((asset) => cache.add(asset)))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin GET requests.
  if (url.origin !== self.location.origin || request.method !== "GET") {
    return;
  }

  // HTML shell routes and deck pages: stale-while-revalidate. Serve any cached
  // page instantly, then refresh it in the background for the next visit.
  if (swr(url)) {
    event.respondWith(
      matchFresh(request).then((cached) => {
        const fetchPromise = fetch(request)
          .then((response) => {
            if (response.ok) {
              putInRuntimeCache(request, response);
            }
            return response;
          })
          .catch(() => {
            if (request.mode === "navigate") return offlineFallback();
            return matchFresh(request).then(
              (fallback) => fallback || Response.error()
            );
          });
        return cached || fetchPromise;
      })
    );
    return;
  }

  // Static shell assets: cache-first (precached at install).
  if (isShellStatic(url)) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request))
    );
    return;
  }

  // Immutable assets & route JSON: cache-first.
  if (cacheFirst(url)) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request))
    );
    return;
  }

  // Media assets: network-first with cache fallback.
  if (networkFirst(url)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            putInRuntimeCache(request, response);
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || Response.error())
        )
    );
    return;
  }

  // Any other navigation: try the network, then fall back to /offline.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => offlineFallback()));
    return;
  }
});
