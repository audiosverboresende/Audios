const CACHE_NAME = "verbo-audios-static-v6";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./logo-verbo.png",
  "./favicon.png",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = event.request.url;
  // Nunca intercepta requisições da API do Apps Script, Google Drive ou mídia externa
  if (
    event.request.method !== "GET" ||
    url.includes("script.google.com") ||
    url.includes("googleapis.com") ||
    url.includes("drive.google.com") ||
    url.includes("googleusercontent.com")
  ) {
    return;
  }

  // Network-first para HTML/JS/CSS (sempre pega atualizações do GitHub, com fallback offline)
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
