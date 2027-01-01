/* SITPOL · Cámara: se abre al entrar, confirma cada disparo, muestra la foto y la guarda. Desarrollado por 8G */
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

  // Resultado del disparo
  const KEY = 'sitpol-beta-guardar-foto', pad = n => String(n).padStart(2, '0');
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let temp = '', taken = Date.now();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show = (text, kind) => { const r = el('camResult'); r.hidden = false; r.dataset.kind = kind; el('camResultText').textContent = text; };
  const reach = () => el('camResult').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  const name = kind => { const d = new Date(taken); return `SITPOL-${kind}-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.jpg`; };
  // En iPhone cada guardado abre una ventana del sistema, por eso allí empieza desactivado.
  let auto = !ios; try { const v = localStorage.getItem(KEY); if (v) auto = v === '1'; } catch { }
  el('camAutoSave').checked = auto;
  el('camAutoSave').onchange = e => { try { localStorage.setItem(KEY, e.target.checked ? '1' : '0'); } catch { } };
  function flash() {
    const f = document.createElement('div'); f.className = 'cam-flash'; f.setAttribute('aria-hidden', 'true');
    document.querySelector('.camera-stage').append(f); setTimeout(() => f.remove(), 450); navigator.vibrate?.(70);
  }
  window.SitpolCamara = {
    name,
    taken(blob) { // se ve de inmediato, mientras se consulta la jurisdicción
      if (temp) URL.revokeObjectURL(temp); temp = URL.createObjectURL(blob); taken = Date.now();
      flash(); el('camPreview').src = temp; el('camPreview').hidden = false; show('Foto capturada. Agregando ubicación y sello…', 'wait'); setTimeout(reach, calm ? 0 : 250);
    },
    ready(blob, time, warnings) {
      taken = time; const attach = !el('attachCameraBottom').hidden; let text = '✓ Foto lista';
      if (attach) text += '. Pulsa «Adjuntar y volver al extracto».';
      else if (el('camAutoSave').checked) { downloadBlob(blob, name('foto')); text += ' y enviada a las descargas de tu teléfono.'; }
      else text += '. Pulsa «Guardar con sello» para conservarla.';
      if (warnings.length) text += ' Verifica: ' + warnings.join('; ') + '.';
      show(text, warnings.length ? 'warn' : 'ok'); navigator.vibrate?.([60, 60, 60]); el('camPreview').decode().catch(() => { }).then(reach);
      if (temp) { URL.revokeObjectURL(temp); temp = ''; }
    },
    failed(message) { show('No se pudo completar la foto: ' + message + '. Intenta otra vez.', 'warn'); reach(); }
  };
  el('camAgain').onclick = () => { el('camResult').hidden = true; window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); start(); };
  el('photoFromExtract').addEventListener('click', () => { el('camResult').hidden = true; });
})();
