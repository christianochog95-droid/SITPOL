/* SITPOL · Inicio y borrador local del extracto. Desarrollado por 8G */
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    showModule(b.dataset.go);
    if (b.dataset.run) el(b.dataset.run).click();
  }));
  if (el('openAccount')) el('openAccount').onclick = () => { el('accountDetails').open = true; el('sitpolAccount').scrollIntoView({ block: 'start', behavior: 'smooth' }); };

  // Borrador: desactivado por defecto; texto solamente, sin fotografías; caduca a las 24 horas.
  const KEY = 'sitpol-beta-borrador-v1', ON = 'sitpol-beta-borrador-activo', TTL = 24 * 3600000;
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const drop = k => { try { localStorage.removeItem(k); } catch { } };
  const note = t => { el('draftSaveStatus').textContent = t; };
  const fields = () => [...el('extract').querySelectorAll('input[id],textarea[id],select[id]')].filter(n => !n.closest('.person-card') && n.id !== 'draftSave');
  const time = t => new Date(t).toLocaleString('es-EC', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  let previous = '';

  function snapshot() {
    const values = Object.fromEntries(fields().filter(n => n.value).map(n => [n.id, n.value])), people = readPeople();
    const filled = people.length || Object.keys(values).some(k => !['category', 'kind', 'exDate', 'exTime'].includes(k));
    return filled ? { values, people } : null;
  }
  function save() {
    if (!el('draftSave').checked) return;
    const s = snapshot(), text = JSON.stringify(s); if (text === previous) return; previous = text;
    if (!s) { drop(KEY); home(); return note('Guardado activo. Aún no hay datos.'); }
    const now = Date.now(); note(write(KEY, { saved: now, ...s }) ? 'Guardado en este teléfono: ' + time(now) : 'No se pudo guardar en este navegador.'); home();
  }
  function restore(d) {
    const v = d.values || {}, set = id => { if (el(id) && v[id] !== undefined) el(id).value = v[id]; }, fire = id => el(id).dispatchEvent(new Event('change'));
    set('category'); fire('category'); set('kind'); fire('kind');
    for (const role of new Set((d.people || []).map(p => p.role))) {
      const host = el('people_' + role); if (!host) continue;
      const list = d.people.filter(p => p.role === role); while (host.children.length < list.length) addPerson(role);
      list.forEach((p, i) => host.children[i].querySelectorAll('[data-field]').forEach(n => { n.value = p[n.dataset.field] || ''; }));
    }
    for (const n of fields()) if (!['category', 'kind'].includes(n.id)) set(n.id);
    updateExtractLocation();
  }
  function home() { const d = read(KEY); el('homeDraft').hidden = !d; if (d) el('homeDraftTime').textContent = 'Guardado ' + time(d.saved); }

  el('draftSave').onchange = e => { if (e.target.checked) { write(ON, true); previous = ''; save(); } else { drop(ON); drop(KEY); previous = ''; home(); note('Guardado desactivado. Se borró la copia de este teléfono.'); } };
  el('clearDraft').addEventListener('click', save);
  const d = read(KEY);
  if (d && Date.now() - d.saved > TTL) drop(KEY);
  if (read(ON) === true) {
    el('draftSave').checked = true;
    const live = read(KEY); if (live) { restore(live); previous = JSON.stringify(snapshot()); note('Borrador recuperado, guardado ' + time(live.saved) + '. Las fotografías no se guardan.'); } else note('Guardado activo.');
  } else drop(KEY);
  home(); setInterval(() => { const x = read(KEY); if (x && Date.now() - x.saved > TTL) { drop(KEY); home(); } save(); }, 4000);
  window.addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  // Última jurisdicción consultada, solo en memoria.
  new MutationObserver(() => { el('homePlace').textContent = last ? [3, 1, 2].map(id => LEVELS.find(l => l.id === id)).map(l => levelText(last, l)).filter(t => !/^(No disponible|Sin coincidencia)$/.test(t)).join(' · ') || 'Sin jurisdicción identificada' : 'Zona, distrito, circuito y subcircuito'; }).observe(el('status'), { childList: true, characterData: true, subtree: true, attributes: true });
})();
