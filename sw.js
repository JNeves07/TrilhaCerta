/* Service worker do TrilhaCerta — prioriza funcionamento offline,
   mas busca a versão mais recente dos arquivos quando há rede. */
var CACHE = "trilhacerta-v7";
var ESTATICOS = [
  "./",
  "./index.html",
  "./jogo.html",
  "./login.html",
  "./painel.html",
  "./assets/css/style.css",
  "./assets/css/portal.css",
  "./assets/js/config.js",
  "./assets/js/core.js",
  "./assets/js/app.js",
  "./assets/js/jogo.js",
  "./assets/js/painel.js",
  "./assets/icons/icon-1024.png",
  "./assets/img/logo-equipe.png",
  "./assets/img/perfil-principal.png",
  "./manifest.webmanifest"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ESTATICOS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (chaves) {
      return Promise.all(chaves.filter(function (c) { return c !== CACHE; }).map(function (c) {
        return caches.delete(c);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  /* Rede primeiro: nunca deixe código antigo substituir uma nova publicação.
     Sem rede, o cache mantém a página e a demonstração funcionando. */
  event.respondWith(
    fetch(event.request).then(function (resposta) {
      if (resposta && resposta.status === 200) {
        var copia = resposta.clone();
        caches.open(CACHE).then(function (cache) { cache.put(event.request, copia); });
      }
      return resposta;
    }).catch(function () {
      return caches.match(event.request).then(function (cacheado) {
        if (cacheado) return cacheado;
        if (event.request.mode === "navigate") return caches.match("./index.html");
        return Response.error();
      });
    })
  );
});
