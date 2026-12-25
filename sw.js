const C = 'ps-halaman-v5';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  const halaman = r.mode === 'navigate' && u.origin === location.origin;
  const aset = u.origin === location.origin && /\.(webp|png)$/.test(u.pathname) || u.host === 'fonts.gstatic.com' || u.host === 'fonts.googleapis.com';
  if (!halaman && !aset) return;
  // '/admin' without the slash: GitHub answers with a redirect, and Chrome refuses a redirected answer from a service worker (ERR_FAILED)
  if (halaman && !u.pathname.endsWith('/') && !/\.[a-z0-9]+$/i.test(u.pathname)) { e.respondWith(Response.redirect(u.origin + u.pathname + '/' + u.search + u.hash, 301)); return; }
  const kunci = halaman ? u.origin + u.pathname : r;
  e.respondWith(caches.open(C).then(c => c.match(kunci).then(lama => {
    // Pages always ask the server (no 10-minute browser cache), so the reload notice comes on the very next visit
    const baru = (halaman ? fetch(u.href, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(r)).then(res => { if (res.redirected) return Response.redirect(res.url, 301); if (res.ok && res.headers.get('content-length') !== '0') c.put(kunci, res.clone()); return res; });
    if (lama) {
      // The saved copy is shown at once; when the fresh one differs, the page is told so it can offer a reload
      e.waitUntil(Promise.all([lama.clone().text(), baru.then(x => x.clone().text())]).then(([a, b]) => {
        if (!halaman || a === b || !b) return;
        return new Promise(ok => setTimeout(ok, 1500)).then(() => self.clients.get(e.resultingClientId || e.clientId)).then(cl => cl && cl.postMessage('ps-baru'));
      }).catch(() => {}));
      // An empty saved page (GitHub once served 0-byte pages) is never shown: wait for the fresh one
      return lama.clone().text().then(x => x ? lama : baru);
    }
    return baru.catch(() => new Response('<meta name=viewport content=\"width=device-width\"><p style=\"font-family:sans-serif;padding:24px\">Tidak ada internet. Coba lagi nanti ya.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  })));
});
