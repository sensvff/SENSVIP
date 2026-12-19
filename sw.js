// SENSVIP - service worker: sempre tenta a versão NOVA primeiro; só usa a cópia guardada se estiver sem internet.
var CACHE = "sensvip-v5";
var ARQ = ["./", "index.html", "manifest-v2.webmanifest", "icon-v2-192.png", "icon-v2-512.png", "fundo2.jpg"];

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ARQ.map(function (u) {
      return fetch(u, { cache: "reload" }).then(function (r) { if (r.ok) return c.put(u, r); }).catch(function () {});
    }));
  }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  var url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.search.indexOf("chk=") > -1) return; // checagem de versão: deixa ir direto para a internet
  e.respondWith(
    fetch(req, { cache: "no-cache" }).then(function (r) {
      if (r.ok && r.status === 200 && url.search === "") {
        var cp = r.clone();
        caches.open(CACHE).then(function (c) { return c.put(req, cp); }).catch(function () {});
      }
      return r;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (m) { return m || caches.match("index.html"); });
    })
  );
});
