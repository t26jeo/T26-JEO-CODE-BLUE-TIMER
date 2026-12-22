/* Service worker for the T26 JEO Code Blue Timer.
   Change CACHE_VERSION every time you update any file, so phones fetch the new version. */
const CACHE_VERSION = 'v1';
const CACHE_NAME = 'code-blue-' + CACHE_VERSION;

// Files the app needs to start offline. Paths are relative to this file.
const APP_SHELL = [
  './',
  'index.html',
  'manifest.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

// Hosts whose files (Google Fonts) are cached the first time they load.
const RUNTIME_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('code-blue-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Answer from the cache at once, and refresh the cache from the network in the background.
function staleWhileRevalidate(request) {
  return caches.open(CACHE_NAME).then((cache) =>
    cache.match(request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && (response.ok || response.type === 'opaque')) {
            cache.put(request, response.clone());
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Page loads: serve the cached app, fall back to index.html when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      staleWhileRevalidate(request).then((res) => res || caches.match('index.html'))
        .catch(() => caches.match('index.html'))
    );
    return;
  }

  // Files from this site, and the Google Fonts files.
  if (url.origin === self.location.origin || RUNTIME_HOSTS.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
