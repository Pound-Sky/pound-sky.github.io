self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response('<meta name=viewport content=\"width=device-width\"><p style=\"font-family:sans-serif;padding:24px\">Tidak ada internet. Coba lagi nanti ya.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
