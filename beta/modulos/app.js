/* SITPOL · Instalación, uso sin internet y accesos directos. Desarrollado por 8G */
(() => {
  'use strict';
  const el = id => document.getElementById(id), KEY = 'sitpol-beta-instalar-oculto';
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});

  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /android/i.test(ua);
  const STEPS = ios ? ['Abre este enlace en Safari.', 'Pulsa el botón Compartir (cuadrado con una flecha hacia arriba).', 'Elige «Agregar a inicio» y pulsa «Agregar».']
    : android ? ['Abre este enlace en Chrome. Si lo abriste desde WhatsApp, pulsa el menú ⋮ y elige «Abrir en Chrome».', 'Pulsa el menú ⋮ de Chrome.', 'Elige «Instalar app» o «Agregar a pantalla principal».']
    : ['Abre este enlace en Chrome o Edge.', 'Pulsa el ícono de instalar, al final de la barra de direcciones.', 'Si no aparece, búscalo en el menú del navegador como «Instalar SITPOL» o «Instalar esta página como aplicación».'];
  el('installSteps').replaceChildren(...STEPS.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
  let prompt = null;
  const buttons = () => { el('installYes').hidden = !prompt; el('installSteps').hidden = !!prompt; };
  const card = show => { buttons(); el('installCard').hidden = !show || installed; };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; card(!read()); });
  addEventListener('appinstalled', () => { prompt = null; card(false); el('installOpen').hidden = true; });
  el('installYes').onclick = async () => { if (!prompt) return; const p = prompt; prompt = null; await p.prompt(); const r = await p.userChoice; card(r?.outcome !== 'accepted'); };
  el('installNo').onclick = () => { try { localStorage.setItem(KEY, '1'); } catch { } card(false); };
  el('installOpen').hidden = installed;
  el('installOpen').onclick = () => { showModule('home'); card(true); el('installCard').scrollIntoView({ block: 'center' }); };
  card(!read());

  const net = () => { el('offlineNote').hidden = navigator.onLine; };
  addEventListener('online', net); addEventListener('offline', net); net();

  const go = () => { const m = location.hash.slice(1); if (modules.includes(m)) { showModule(m); history.replaceState(null, '', location.pathname + location.search); } };
  addEventListener('hashchange', go); go();
})();
