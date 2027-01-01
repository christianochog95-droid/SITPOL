/* SITPOL · La cámara se abre al entrar en «Cámara» o «Foto con GPS», sin pasos intermedios. Desarrollado por 8G */
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  let paused = false; // «Detener» la apaga hasta que la persona la reactive o vuelva a entrar
  const visible = () => !el('camera').hidden && !document.hidden;
  const start = () => { if (!paused && visible() && !stream && !el('openCam').disabled) el('openCam').click(); };
  document.querySelector('[data-module="camera"]').addEventListener('click', () => { paused = false; start(); });
  el('closeCam').addEventListener('click', () => { paused = true; });
  el('openCam').addEventListener('click', () => { paused = false; });
  document.addEventListener('visibilitychange', start); // al volver de compartir o de otra app
  window.addEventListener('pageshow', e => { if (e.persisted) start(); });

  // «Reactivar» solo se ve cuando la cámara está apagada; «Detener», cuando está encendida.
  const sync = () => { const on = el('openCam').disabled; el('openCam').hidden = on; el('closeCam').hidden = !on; el('captureCam').hidden = !on; };
  new MutationObserver(sync).observe(el('openCam'), { attributes: true, attributeFilter: ['disabled'] });
  sync();
})();
