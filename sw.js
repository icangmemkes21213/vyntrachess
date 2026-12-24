// Vyntra Chess: simpan aplikasi di perangkat supaya cepat dibuka dan bisa tanpa internet
const CACHE = 'vtc-v1';
const ASSETS = [
  'https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js',
  ...['wP','wN','wB','wR','wQ','wK','bP','bN','bB','bR','bQ','bK']
    .map(p => `https://chessboardjs.com/img/chesspieces/wikipedia/${p}.png`)
];
const HOSTS = ['cdnjs.cloudflare.com', 'chessboardjs.com'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.add('./').catch(() => {});
  await Promise.all(ASSETS.map(async url => {
    try { await cache.put(url, await fetch(url, { mode: 'no-cors' })); } catch (_) {}
  }));
  self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    // halaman: selalu coba versi terbaru dulu, simpanan dipakai hanya saat offline
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res.ok) cache.put('./', res.clone());
        return res;
      } catch (_) {
        return (await cache.match('./')) || Response.error();
      }
    })());
  } else if (HOSTS.includes(url.hostname)) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req.url);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') cache.put(req.url, res.clone());
      return res;
    })());
  }
});
