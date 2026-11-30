// Works offline: a tiny service worker.
//  - It keeps the error page, its scripts, styles, fonts and art (and the café's four pages) on the device.
//  - Online, every request still goes to the network first, so a missing address is still answered with a
//    real HTTP 404 by the server: this worker never turns a 404 into a 200 for a page that is online.
//  - Offline, a page it has seen loads from the cache; any other address shows the error page (as a 404).
const VERSION = 'kk-v8';
const SHELL = [
  '/lost.html', '/', '/menu', '/cats', '/visit',
  '/css/site.css', '/css/lost.css', '/css/lost-i18n.css', '/css/fx.css', '/css/portal.css', '/img/world/day.webp', '/css/pages.css', '/fonts/fonts.css',
  '/js/lost.js', '/js/fx.js', '/js/play.js', '/js/board.js', '/js/i18n.js', '/js/routes.js', '/js/catgen.js', '/js/audio.js', '/js/toon.js', '/js/scene3d.js', '/js/cat3d.js', '/js/walk-launch.js',
  '/vendor/three/three.module.min.js',
  '/assets/brand/logo-mark.svg', '/assets/ui/sound-off.svg', '/assets/ui/sound-on.svg',
  '/assets/characters/mochi/mochi-asleep-letter.svg', '/assets/characters/mochi/mochi-sitting.svg',
  '/assets/mail/postmark.svg', '/assets/mail/paw-stamp.svg', '/assets/mail/stamp-home.svg', '/assets/mail/stamp-menu.svg', '/assets/mail/stamp-cats.svg', '/assets/mail/stamp-visit.svg',
  '/assets/finale/postcard-front.svg', '/favicon.svg',
  '/fonts/fraunces-latin-wght-normal.woff2', '/fonts/nunito-latin-wght-normal.woff2', '/fonts/caveat-latin-wght-normal.woff2', '/fonts/noto-sans-jp/noto-sans-jp-lang-label-700.woff2',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // one missing file must not stop the rest being kept
    await Promise.all(SHELL.map(u => cache.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

const STATIC = /^\/(assets|models|fonts|vendor)\//; // never change under the same name: cache first
const CODE = /^\/(css|js)\//; // scripts and styles change with every release: network first, so a page and its scripts always match

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/_next/')) return;

  // A page: the network first (so statuses stay true); the cache only when the network is gone.
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        return await fetch(req);
      } catch {
        const cache = await caches.open(VERSION);
        const hit = (await cache.match(url.pathname)) || (url.pathname === '/index.html' ? await cache.match('/') : null);
        if (hit) return hit;
        const lost = await cache.match('/lost.html');
        // an address we have never seen, offline: the error page, with the status a missing page has
        return lost ? new Response(await lost.text(), { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : Response.error();
      }
    })());
    return;
  }

  // Scripts and styles: the network first, the cache only when offline.
  if (CODE.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try { const res = await fetch(req); if (res.ok) cache.put(req, res.clone()); return res; }
      catch { return (await cache.match(req)) || Response.error(); }
    })());
    return;
  }

  // Art, fonts, models: the cache first, refreshed in the background.
  if (STATIC.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const hit = await cache.match(req);
      const fresh = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
      return hit || (await fresh) || Response.error();
    })());
  }
});
