// Service worker: makes the app installable and lets it open offline.
// Bump VERSION whenever app files change so users get the new copy.
const VERSION = "v1";
const APP_CACHE = `advice-app-${VERSION}`;
const FONT_CACHE = "advice-fonts";

const APP_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./index.js",
  "./manifest.webmanifest",
  "./images/icon-dice.svg",
  "./images/pattern-divider-desktop.svg",
  "./images/pattern-divider-mobile.svg",
  "./images/favicon-32x32.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(APP_CACHE).then((cache) => cache.addAll(APP_FILES))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("advice-app-") && key !== APP_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Advice API: always go to the network; the page handles offline itself.
  if (url.hostname === "api.adviceslip.com") return;

  // Google Fonts: serve the cached copy, refresh it in the background.
  if (
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com"
  ) {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const network = fetch(request)
          .then((response) => {
            cache.put(request, response.clone());
            return response;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  // The app's own files: network first so updates show up, cache when offline.
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(APP_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request, { ignoreSearch: true })
            .then((cached) => cached || caches.match("./index.html"))
        )
    );
  }
});
