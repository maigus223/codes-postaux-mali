/* Garde le site sur le téléphone pour l'utiliser sans connexion.
   Changez VERSION à chaque mise à jour : les téléphones prendront la nouvelle version. */
var VERSION = "codes-postaux-v2";
var FICHIERS = [
  "./", "index.html", "style.css", "app.js", "manifest.webmanifest",
  "data/codes-postaux-mali.js", "data/codes-postaux-mali.json", "data/codes-postaux-mali.csv",
  "fonts/lexend-latin-400-normal.woff2", "fonts/lexend-latin-700-normal.woff2",
  "icons/icon-192.png", "icons/icon-512.png"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FICHIERS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request).then(function (r) { return r || fetch(e.request); }));
});
