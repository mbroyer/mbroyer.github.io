/* homima ohne Netz: hält Seite, Schriften und Icons im Gerät bereit. Die Listen selbst laufen nicht hier durch,
   die merkt sich src/app.js. build.py setzt die Version ein.
   Seite: erst das Netz, damit neue Fassungen sofort ankommen; antwortet es nicht in 3 Sekunden, der gemerkte Stand.
   Alles andere: erst der gemerkte Stand. */
"use strict";
const NAME = "homima-dcb625fd7565", SEITE = new URL("./", self.location).href;
const DATEIEN = ["icons/apple-touch-icon.png", "icons/icon-192.png",
  "fonts/schibsted-grotesk-latin-400-normal.woff2", "fonts/schibsted-grotesk-latin-500-normal.woff2",
  "fonts/schibsted-grotesk-latin-600-normal.woff2", "fonts/schibsted-grotesk-latin-700-normal.woff2",
  "fonts/schibsted-grotesk-latin-800-normal.woff2", "fonts/instrument-serif-latin-400-italic.woff2"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(NAME).then((c) => c.addAll([SEITE, ...DATEIEN].map((u) => new Request(u, { cache: "no-cache" }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((n) => n.startsWith("homima-") && n !== NAME).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

async function seite(e) {
  const c = await caches.open(NAME);
  const netz = fetch(e.request).then(async (r) => {
    if (r.ok && !r.redirected) await c.put(SEITE, r.clone());   // Anmeldeseiten fremder WLANs nicht merken
    return r;
  });
  e.waitUntil(netz.catch(() => {}));
  const alt = await c.match(SEITE);
  if (!alt) return netz;
  const spaet = new Promise((ok) => setTimeout(ok, 3000, alt));
  return Promise.race([netz.catch(() => alt), spaet]);
}
async function datei(req) {
  const c = await caches.open(NAME), alt = await c.match(req);
  if (alt) return alt;
  const r = await fetch(req);
  if (r.ok) await c.put(req, r.clone());
  return r;
}
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== self.location.origin) return;
  if (e.request.mode === "navigate") {
    if (u.pathname === new URL(SEITE).pathname || u.pathname === new URL("index.html", SEITE).pathname) e.respondWith(seite(e));
  } else if (/\/(fonts|icons)\//.test(u.pathname)) e.respondWith(datei(e.request));
});
