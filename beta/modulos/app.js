/* SITPOL · Instalación, uso sin internet y accesos directos. Desarrollado por 8G */
(() => {
  'use strict';
  const el = id => document.getElementById(id), KEY = 'sitpol-beta-instalar-oculto';
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});

  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let prompt = null;
  const card = show => { el('installCard').hidden = !show || installed || !!read(); };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; card(true); });
  addEventListener('appinstalled', () => { prompt = null; el('installCard').hidden = true; });
  if (ios && !installed) { el('installText').textContent = 'En Safari, pulsa Compartir y luego «Agregar a inicio». Tendrás el ícono en tu pantalla y Mi Turno sin internet.'; el('installYes').hidden = true; card(true); }
  el('installYes').onclick = async () => { if (!prompt) return; const p = prompt; prompt = null; el('installCard').hidden = true; await p.prompt(); };
  el('installNo').onclick = () => { try { localStorage.setItem(KEY, '1'); } catch { } el('installCard').hidden = true; };

  const net = () => { el('offlineNote').hidden = navigator.onLine; };
  addEventListener('online', net); addEventListener('offline', net); net();

  const go = () => { const m = location.hash.slice(1); if (modules.includes(m)) { showModule(m); history.replaceState(null, '', location.pathname + location.search); } };
  addEventListener('hashchange', go); go();
})();
