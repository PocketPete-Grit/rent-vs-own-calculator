const CACHE = 'calorie-v1';
const ASSETS = [
    './',
    './index.html',
    './app.css',
    './manifest.webmanifest',
    './js/app.js',
    './js/state.js',
    './js/storage.js',
    './js/calorie-math.js',
    './js/ai.js',
    './js/views/today.js',
    './js/views/log-food.js',
    './js/views/log-exercise.js',
    './js/views/profile.js',
    './js/views/history.js',
    './icons/icon-192.png',
    './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    const url = new URL(req.url);

    // Never cache API calls.
    if (url.hostname.endsWith('anthropic.com')) return;

    // Same-origin assets: cache-first, fall back to network and update cache.
    if (url.origin === self.location.origin) {
        event.respondWith(
            caches.match(req).then((cached) => {
                if (cached) return cached;
                return fetch(req).then((res) => {
                    if (res.ok && req.method === 'GET') {
                        const copy = res.clone();
                        caches.open(CACHE).then((c) => c.put(req, copy));
                    }
                    return res;
                }).catch(() => cached);
            })
        );
    }
});
