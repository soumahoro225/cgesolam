// Levé – fonctionnement hors ligne
const C = 'cge-leve-v3';
const V = '99b3ed52e7'; // numéro de version, posé par _outils/copier.py
const SHELL = ['./', './index.html', './leve.js?v=99b3ed52e7', '../config.js?v=99b3ed52e7', './manifest.webmanifest', './icon-192.png', './icon-512.png', '../dt/dt-core.js?v=99b3ed52e7', '../images/logo.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => caches.open(C)).then(c => c.keys().then(k => Promise.all(k.filter(r => { const q = new URL(r.url).search; return q.startsWith('?v=') && q !== '?v=' + V; }).map(r => c.delete(r))))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // réseau d'abord (mises à jour), cache si hors ligne ; le lecteur DWG est mis en cache à la première utilisation
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: false }).then(r => r || caches.match(e.request, { ignoreSearch: true }))));
});
