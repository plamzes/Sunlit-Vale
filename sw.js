// Service worker: cache all game assets for offline play.
const CACHE_NAME = 'sunlit-vale-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/css/style.css',
  '/manifest.webmanifest',
  '/js/core/namespace.js',
  '/js/core/input.js',
  '/js/core/assets.js',
  '/js/core/audio.js',
  '/js/core/camera.js',
  '/js/core/touch.js',
  '/js/world/tiles.js',
  '/js/world/levels.js',
  '/js/world/collision.js',
  '/js/entities/particles.js',
  '/js/entities/player.js',
  '/js/entities/enemies.js',
  '/js/entities/items.js',
  '/js/ui/hud.js',
  '/js/ui/scenes.js',
  '/js/main.js',
  '/assets/frames/bg_sky.png',
  '/assets/frames/bg_far.png',
  '/assets/frames/bg_mid.png',
  '/assets/frames/title_bg.png',
  '/assets/frames/player_poses_0.png',
  '/assets/frames/player_poses_1.png',
  '/assets/frames/player_poses_2.png',
  '/assets/frames/player_poses_3.png',
  '/assets/frames/item_coin_0.png',
  '/assets/frames/item_coin_1.png',
  '/assets/frames/item_coin_2.png',
  '/assets/frames/hud_heart_0.png',
  '/assets/frames/hud_heart_1.png',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
];

// Install: cache everything
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: cache-first, fallback to network
self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((resp) => {
        // Cache successful same-origin responses
        if (resp.ok && e.request.url.startsWith(self.location.origin)) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
        }
        return resp;
      });
    }).catch(() => caches.match('/index.html'))
  );
});
