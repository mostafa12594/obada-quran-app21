const APP_CACHE = "obada-quran-app-v4";
const AUDIO_CACHE = "audio";
const SHELL = ["./", "./index.html", "./manifest.json", "./icon.webp", "./icon-192.webp"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(APP_CACHE)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(key => key.startsWith("obada-quran-app-") && key !== APP_CACHE)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

async function serveCachedAudio(request) {
  const cache = await caches.open(AUDIO_CACHE);
  const cached = await cache.match(request.url);

  // Not downloaded yet: use the network normally.
  if (!cached) return fetch(request);

  const range = request.headers.get("Range");
  if (!range) return cached;

  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match) return cached;

  const blob = await cached.blob();
  const size = blob.size;
  let start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  let end = match[2] && match[1] ? Math.min(Number(match[2]), size - 1) : size - 1;

  if (start >= size || end < start) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${size}` }
    });
  }

  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg",
      "Accept-Ranges": "bytes",
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": String(end - start + 1)
    }
  });
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Audio is cached only when the user explicitly downloads a surah.
  if (url.pathname.toLowerCase().endsWith(".mp3")) {
    event.respondWith(serveCachedAudio(request));
    return;
  }

  // Keep app shell and same-origin assets available offline.
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(APP_CACHE).then(cache => cache.put(request, copy)).catch(() => {});
      }
      return response;
    }).catch(async () => {
      const cached = await caches.match(request, { ignoreSearch: true });
      return cached || new Response("غير متصل بالإنترنت", {
        status: 503,
        statusText: "Offline",
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    })
  );
});
