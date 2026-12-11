// Offline support: the app opens without internet; what you add is saved on the
// device and syncs when you're back online. Bump VERSION to force an update.
const VERSION = 'js-v100';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/apple-touch-icon.png', './letterhead.png', './logo-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== 'js-models-1').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co') || url.hostname.endsWith('supabase.in')) return; // never cache live data
  if (/(^|\.)(google|googleapis|googleusercontent|gstatic)\.com$/.test(url.hostname) && !url.hostname.startsWith('fonts.')) return; // gallery photos and Drive: straight from Google
  if (req.mode === 'navigate') {
    // Network first for the page, so updates arrive; fall back to the cached copy offline.
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // Face-search models are big and never change: keep them in their own cache, fetch once.
  if (url.pathname.includes('/models/')) {
    e.respondWith(caches.open('js-models-1').then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  // Everything else (scripts, styles, fonts, icons): cached copy first, refresh in the background.
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
