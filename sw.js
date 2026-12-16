// Minimal service worker: makes the launcher installable and lets it open offline.
// It only touches the launcher's own files. Every other path on this origin
// (/IPO-View/, /Cashew/, ...) goes straight to the network, untouched.
const CACHE = "launcher-v1";
const SHELL = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];
const MINE = p => p === "/" || p === "/index.html" || p === "/manifest.webmanifest" || p.startsWith("/icons/");

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !MINE(url.pathname)) return;      // not ours: do nothing
  e.respondWith(
    fetch(req)                                                            // network first, so edits show up
      .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("/")))
  );
});
