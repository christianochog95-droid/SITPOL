/* SITPOL · Uso sin internet. Solo guarda la propia aplicación: nunca ubicaciones, fotos, extractos, mapas ni respuestas de servicios. Desarrollado por 8G */
'use strict';
const VERSION = '3.9', PREFIX = 'sitpol-beta-app-', CACHE = PREFIX + VERSION;
const LEAFLET = ['https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'];
const SHELL = ['./', 'modulos/modulos.css?v=3.9', 'modulos/sello.js?v=3.9', 'modulos/camara.js?v=3.9', 'modulos/turno-core.js?v=3.9', 'modulos/turno.js?v=3.9', 'modulos/inicio.js?v=3.9', 'modulos/app.js?v=3.9', 'manifest.json', 'iconos/icono-192.png'];
const HOME = new URL('./', self.registration.scope).href, FILES = new Set(SHELL.map(f => new URL(f, HOME).href));

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL.map(f => new Request(f, { cache: 'reload' })));
  await Promise.allSettled(LEAFLET.map(f => cache.add(new Request(f, { mode: 'cors', credentials: 'omit' }))));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

// Primero la red, para tener siempre la última versión; si falla o tarda, la copia guardada.
async function fresh(request, key) {
  const cache = await caches.open(CACHE);
  const network = fetch(request).then(async r => { if (r.ok) await cache.put(key, r.clone()); return r; });
  network.catch(() => {});
  const saved = await cache.match(key); if (!saved) return network;
  return Promise.race([network.then(r => r.ok ? r : saved, () => saved), new Promise(r => setTimeout(r, 4000, saved))]);
}
self.addEventListener('fetch', e => {
  const { request } = e; if (request.method !== 'GET') return;
  const url = new URL(request.url); url.hash = '';
  if (LEAFLET.includes(url.href)) return e.respondWith(caches.match(url.href).then(r => r || fetch(request)));
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') { if (url.origin + url.pathname === HOME || url.origin + url.pathname === HOME + 'index.html') e.respondWith(fresh(request, HOME)); return; }
  if (FILES.has(url.href) && url.href !== HOME) e.respondWith(fresh(request, url.href));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window' })).find(c => c.url.startsWith(HOME));
    return open ? open.focus() : self.clients.openWindow(HOME + '#turno');
  })());
});
