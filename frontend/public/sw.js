// Live Production Service Worker for SquadRide
// Deployed on Internet Computer: squadride-live
// Version 31.0.0 - Live Production Release
// Language: English
// Provides offline capability and advanced caching strategies

const CACHE_VERSION = 'squadride-live-v31.0.0';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;

// Assets to cache immediately on install
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/assets/generated/squadride-logo-transparent.dim_200x200.png',
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[SquadRide Live] Service Worker installing... (squadride-live v31.0.0)');
  console.log('[SquadRide Live] Status: Live Production');
  console.log('[SquadRide Live] Language: English');
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      console.log('[SquadRide Live] Caching static assets for live deployment');
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[SquadRide Live] Service Worker activating... (squadride-live v31.0.0)');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name.startsWith('squadride-') && name !== STATIC_CACHE && name !== DYNAMIC_CACHE && name !== IMAGE_CACHE)
          .map((name) => {
            console.log('[SquadRide Live] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    })
  );
  self.clients.claim();
});

// Fetch event - serve from cache with network fallback
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip API calls and external domains (except Mapbox and OpenWeatherMap)
  if (url.origin !== location.origin && !url.hostname.includes('mapbox.com') && !url.hostname.includes('openweathermap.org')) {
    return;
  }

  // Handle image requests with dedicated cache
  if (request.destination === 'image') {
    event.respondWith(
      caches.open(IMAGE_CACHE).then((cache) => {
        return cache.match(request).then((response) => {
          return (
            response ||
            fetch(request).then((networkResponse) => {
              if (networkResponse.ok) {
                cache.put(request, networkResponse.clone());
              }
              return networkResponse;
            }).catch(() => response)
          );
        });
      })
    );
    return;
  }

  // Handle static assets with cache-first strategy
  if (STATIC_ASSETS.some((asset) => url.pathname === asset)) {
    event.respondWith(
      caches.match(request).then((response) => {
        return response || fetch(request).then((networkResponse) => {
          if (networkResponse.ok) {
            return caches.open(STATIC_CACHE).then((cache) => {
              cache.put(request, networkResponse.clone());
              return networkResponse;
            });
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // Handle dynamic content with network-first strategy
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        // Cache successful responses
        if (networkResponse.ok) {
          return caches.open(DYNAMIC_CACHE).then((cache) => {
            cache.put(request, networkResponse.clone());
            return networkResponse;
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Fallback to cache if network fails
        return caches.match(request).then((response) => {
          return response || caches.match('/index.html');
        });
      })
  );
});

// Message event - handle cache updates
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((name) => caches.delete(name))
        );
      })
    );
  }
});

// Live production deployment info
console.log('[SquadRide Live] Service Worker loaded');
console.log('[SquadRide Live] Deployment: squadride-live on Internet Computer');
console.log('[SquadRide Live] Version: 31.0.0 - Live Production Release');
console.log('[SquadRide Live] Status: Live and Publicly Accessible');
console.log('[SquadRide Live] Language: English');
