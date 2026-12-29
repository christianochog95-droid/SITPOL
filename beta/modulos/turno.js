/* SITPOL · Mi Turno · interfaz. El horario se guarda solo en este dispositivo. Desarrollado por 8G */
(() => {
  'use strict';
  const C = window.TurnoCore, KEY = 'sitpol-beta-turno-v2', ALERT = 'sitpol-beta-turno-aviso';
  const el = id => document.getElementById(id);
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch { } } };
  const TYPES = { franco: 'Franco', vacaciones: 'Vacaciones', permiso: 'Permiso', otro: 'Otro' };
  const STATE = { work: 'En servicio', rest: 'En descanso', waiting: 'Fuera de servicio', off: 'Ciclo suspendido' };
  const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const pad = n => String(n).padStart(2, '0');
  const KEYS = ['work', 'rest', 'day', 'start', 'zone', 'daysOn', 'daysOff', 'turno1', 'ret'];
  let cfg = store.get(KEY); const old = !!cfg && cfg.daysOff === undefined; cfg = C.upgrade(cfg); if (cfg && C.validate(cfg)) cfg = null; if (cfg && old) store.set(KEY, cfg);
  let view = null, picked = null, lastNext = null;

  const hour = t => C.local(t, cfg).slice(11);
  const dayName = (t, long) => new Intl.DateTimeFormat('es-EC', { weekday: long ? 'long' : 'short', day: 'numeric', month: long ? 'long' : 'short', timeZone: 'UTC' }).format(new Date(C.local(t, cfg) + 'Z'));
  function when(t) {
    const a = Date.parse(C.local(Date.now(), cfg).slice(0, 10)), d = Math.round((Date.parse(C.local(t, cfg).slice(0, 10)) - a) / C.D);
    return (d === 0 ? 'hoy' : d === 1 ? 'mañana' : dayName(t)) + ', ' + hour(t);
  }
  const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400); return (d ? d + ' d ' : '') + [Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60].map(pad).join(':'); };
  function changeName(t) { const s = C.at(t, cfg); return !s ? '' : s.state === 'work' ? 'Ingreso al servicio' : s.state === 'rest' ? 'Salida al descanso' : s.state === 'off' ? 'Inicia ' + (TYPES[s.type] || 'suspensión').toLowerCase() : 'Fin de suspensión'; }

  function render() {
    const ready = !!cfg;
    el('turnoLive').hidden = !ready; el('turnoEmpty').hidden = ready; el('turnoPlan').hidden = !ready;
    el('homeTurno').dataset.state = 'none';
    if (!ready) { el('homeTurnoState').textContent = 'Mi Turno'; el('homeTurnoClock').textContent = 'Configura tu horario'; el('homeTurnoNext').textContent = 'Verás cuánto falta para entrar o salir.'; return; }
    const now = Date.now(), s = C.at(now, cfg); if (!s) return;
    const label = s.state === 'off' ? (TYPES[s.type] || STATE.off) : STATE[s.state], next = changeName(s.next) + ' · ' + when(s.next);
    const fraction = s.start === null ? 1 : (s.next - now) / (s.next - s.start);
    const dial = el('turnoDial'); dial.dataset.state = s.state; dial.style.setProperty('--angle', Math.max(0, Math.min(1, fraction)) * 360 + 'deg');
    el('turnoState').textContent = label; el('turnoClock').textContent = clock(s.next - now); el('turnoNext').textContent = next;
    const w = C.workday(now, cfg), day = w ? (w.kind === 'franco' ? 'Franco: día ' : 'Jornada: día ') + w.n + ' de ' + w.of : '';
    el('turnoMode').textContent = [day, 'Turnos de ' + cfg.work + ' × ' + cfg.rest].filter(Boolean).join(' · ');
    el('homeTurno').dataset.state = s.state; el('homeTurnoState').textContent = [label, day].filter(Boolean).join(' · '); el('homeTurnoClock').textContent = clock(s.next - now); el('homeTurnoNext').textContent = next;
    if (lastNext !== s.next) { lastNext = s.next; events(now); calendar(); }
    alertNow(now);
  }
  function events(now) {
    const rows = []; let t = C.at(now, cfg).next;
    for (let i = 0; i < 6; i++) { const r = node('li'); r.append(node('span', '', changeName(t)), node('strong', '', when(t))); rows.push(r); const n = C.at(t, cfg); if (!n) break; t = n.next; }
    el('turnoEvents').replaceChildren(...rows); todaySelect(now);
  }
  function todaySelect(now) {
    const w = C.workday(now, cfg), sel = el('turnoToday'); el('turnoTodayBox').hidden = !w; if (!w) return;
    const opt = (n, t) => { const o = node('option', '', t); o.value = n; return o; }, list = [];
    for (let i = 1; i <= cfg.daysOn; i++) list.push(opt(i, `Día ${i} de ${cfg.daysOn} de jornada`));
    for (let i = 1; i <= cfg.daysOff; i++) list.push(opt(cfg.daysOn + i, `Franco, día ${i} de ${cfg.daysOff}`));
    sel.replaceChildren(...list); sel.value = String(w.kind === 'franco' ? cfg.daysOn + w.n : w.n);
    const a = C.nextFranco(now, cfg), slots = C.slots(cfg), back = el('turnoReturn');
    el('turnoFranco').textContent = a ? (a.from <= now ? 'Tu franco termina: ' + when(a.to) : 'Próximo franco: ' + when(a.from) + ' · regresas ' + when(a.to)) : '';
    el('turnoReturnBox').hidden = !a || slots.length < 2; if (!a) return;
    const at = hour(a.to), hours = slots.includes(at) ? slots : [at, ...slots];
    back.replaceChildren(...hours.map(h => opt(h, (slots.includes(h) ? slotName(slots.indexOf(h)) + ' · ' : 'Ingreso · ') + h))); back.value = at; back.dataset.block = a.block;
  }
  function calendar() {
    if (!cfg) return;
    const today = C.local(Date.now(), cfg).slice(0, 10);
    if (!view) view = { y: +today.slice(0, 4), m: +today.slice(5, 7) - 1 };
    const { y, m } = view, total = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), cells = [];
    el('turnoMonth').textContent = new Intl.DateTimeFormat('es-EC', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m, 1)));
    for (const d of ['L', 'M', 'X', 'J', 'V', 'S', 'D']) cells.push(node('span', 'turno-dow', d));
    for (let i = 0; i < (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; i++) cells.push(node('span'));
    let sum = 0;
    for (let d = 1; d <= total; d++) {
      const info = C.day(y, m, d, cfg), id = `${y}-${pad(m + 1)}-${pad(d)}`, b = node('button', 'turno-day'); sum += info.work;
      b.type = 'button'; const free = info.franco || info.leave >= 12; b.dataset.kind = free ? 'off' : info.work ? 'work' : info.rest ? 'rest' : 'none';
      if (id === today) b.setAttribute('aria-current', 'date'); b.setAttribute('aria-pressed', String(id === picked));
      const text = free ? (info.franco || info.parts.some(p => p.type === 'franco' && !p.auto) ? 'Franco' : 'Libre') : info.work ? +info.work.toFixed(1) + ' h' : info.rest ? '0 h' : '–';
      b.append(node('b', '', d), node('small', '', text)); b.setAttribute('aria-label', `${d}: ${info.work ? +info.work.toFixed(1) + ' horas de servicio' : 'sin servicio'}`);
      b.onclick = () => { picked = id; calendar(); }; cells.push(b);
    }
    el('turnoCalendar').replaceChildren(...cells);
    el('turnoTotal').textContent = 'Servicio planificado en el mes: ' + +sum.toFixed(1) + ' h';
    const box = el('turnoDayDetail');
    if (!picked) { box.textContent = 'Toca un día para ver sus horarios.'; return; }
    const [py, pm, pd] = picked.split('-').map(Number), work = C.day(py, pm - 1, pd, cfg).parts.filter(p => p.state === 'work');
    box.textContent = pd + '/' + pad(pm) + '/' + py + ': ' + (work.length ? 'servicio ' + work.map(p => hour(p.from) + ' a ' + (hour(p.to) === '00:00' ? '24:00' : hour(p.to))).join(' y ') : 'sin servicio planificado');
  }
  function exceptions() {
    const list = el('turnoExList'), items = (cfg?.exceptions || []).slice().sort((a, b) => b.from.localeCompare(a.from));
    if (!items.length) { list.replaceChildren(node('li', 'muted', 'Sin períodos registrados.')); return; }
    list.replaceChildren(...items.map(x => {
      const li = node('li'), info = node('span'), past = C.parse(x.to, cfg) <= Date.now(), show = v => v.slice(8, 10) + '/' + v.slice(5, 7) + '/' + v.slice(0, 4) + ' ' + v.slice(11);
      info.append(node('strong', '', TYPES[x.type] + (past ? ' · finalizado' : '')), node('small', '', show(x.from) + ' a ' + show(x.to) + ' · ' + (x.resume === 'restart' ? 'empieza jornada nueva' : 'continúa la jornada')));
      const del = node('button', '', 'Quitar'); del.type = 'button';
      del.onclick = () => { if (!confirm('¿Quitar este período? El calendario volverá a calcularse.')) return; cfg.exceptions = cfg.exceptions.filter(y => y.id !== x.id); save('Período retirado.'); };
      li.append(info, del); return li;
    }));
  }
  function save(message) { const ok = store.set(KEY, cfg); lastNext = null; render(); exceptions(); say(ok ? message : 'No se pudo guardar en este navegador. El horario se perderá al cerrar.'); }
  function say(t) { el('turnoNotice').textContent = t; }

  // Con la app instalada o el navegador en segundo plano, Android muestra el aviso mediante el service worker.
  async function notify(body) {
    if (window.Notification?.permission !== 'granted') return;
    try { const r = await navigator.serviceWorker?.getRegistration(); if (r?.active) return await r.showNotification('SITPOL · Mi Turno', { body, tag: 'sitpol-turno', renotify: true, icon: 'iconos/icono-192.png' }); new Notification('SITPOL · Mi Turno', { body }); } catch { /* queda el aviso en pantalla */ }
  }
  function alertNow(now) {
    if (!el('turnoAlerts').checked) return;
    const a = C.dueAlert(now, cfg); if (!a || store.get(ALERT + '-ultimo') === a.key) return;
    store.set(ALERT + '-ultimo', a.key);
    const text = `Faltan ${a.minutes} min para tu ${a.kind === 'ingreso' ? 'ingreso al servicio' : a.toOff ? 'salida' : 'salida al descanso'}.`;
    const bar = el('turnoAlertBar'); bar.querySelector('span').textContent = text; bar.hidden = false; navigator.vibrate?.([200, 100, 200]);
    notify(text);
  }

  let shown = '';
  function fill() {
    const c = { daysOn: 9, daysOff: 3, turno1: '07:00', ret: 'same', ...(cfg || { work: 8, rest: 8, zone: 'continental', day: C.local(Date.now(), {}).slice(0, 10), start: '07:00' }) };
    const e = cfg && C.entry(Date.now(), cfg); if (e) [c.day, c.start] = C.local(e, cfg).split('T');
    for (const k of KEYS) if (k !== 'ret') el('turno_' + k).value = c[k]; returnOptions(c.ret); shown = c.day + c.start; preview();
  }
  const slotName = i => (['Primer', 'Segundo', 'Tercer', 'Cuarto'][i] || 'Otro') + ' turno';
  function returnOptions(value) {
    const slots = C.slots({ work: Number(el('turno_work').value), turno1: el('turno_turno1').value }), opt = (v, t) => { const o = node('option', '', t); o.value = v; return o; };
    const list = [opt('same', 'El mismo turno')]; if (slots.length > 1) { slots.slice(0, 10).forEach((h, i) => list.push(opt(String(i), slotName(i) + ' (' + h + ')'))); list.push(opt('next', 'Va rotando: el turno siguiente'), opt('prev', 'Va rotando: el turno anterior')); }
    el('turno_ret').replaceChildren(...list); el('turno_ret').value = value; if (!el('turno_ret').value) el('turno_ret').value = 'same';
  }
  function draft() {
    const c = { exceptions: cfg?.exceptions || [], returns: cfg?.returns || [] }; for (const k of KEYS) c[k] = el('turno_' + k).value;
    for (const k of ['work', 'rest', 'daysOn', 'daysOff']) c[k] = Number(c[k]);
    c.blockDay = cfg ? cfg.blockDay || cfg.day : c.day;
    if (cfg && c.day + c.start === shown) { c.day = cfg.day; c.start = cfg.start; } // sin cambios: conserva el ingreso original
    return c;
  }
  function preview() {
    const c = draft(), box = el('turnoPreview'), s = C.validate(c) ? null : C.at(Date.now(), c);
    if (!s) { box.textContent = C.validate(c); return; }
    const saved = cfg; cfg = c; const text = when(s.next); cfg = saved;
    box.textContent = 'Con estos datos, ahora estás: ' + (s.state === 'work' ? 'EN SERVICIO hasta ' + text : s.state === 'rest' ? 'EN DESCANSO, ingresas ' + text : s.state === 'off' ? 'EN FRANCO, regresas ' + text : 'fuera de servicio, ingresas ' + text) + '.';
  }
  document.querySelectorAll('[data-turno-preset]').forEach(b => b.onclick = () => { [el('turno_work').value, el('turno_rest').value] = b.dataset.turnoPreset.split('x'); returnOptions(el('turno_ret').value); preview(); });
  el('turnoForm').addEventListener('input', e => { if (['turno_work', 'turno_turno1'].includes(e.target.id)) returnOptions(el('turno_ret').value); preview(); }); el('turnoConfig').addEventListener('toggle', () => { if (el('turnoConfig').open) fill(); });
  el('turnoToday').onchange = e => { cfg = C.setToday(Date.now(), Number(e.target.value), cfg); picked = null; fill(); save('Listo: calendario y francos recalculados.'); };
  el('turnoReturn').onchange = e => {
    const block = e.target.dataset.block, today = C.local(Date.now() - 30 * C.D, cfg).slice(0, 10);
    cfg.returns = [...(cfg.returns || []).filter(r => r.block !== block && r.block > today), { block, hour: e.target.value }]; picked = null; save('Listo: regreso actualizado.');
  };
  el('turnoForm').onsubmit = e => {
    e.preventDefault(); const c = draft();
    const bad = C.validate(c); if (bad) return say(bad);
    cfg = c; picked = null; el('turnoConfig').open = false; save('Horario guardado en este dispositivo.'); el('turno').scrollIntoView({ block: 'start' });
  };
  el('turnoReset').onclick = () => { if (!confirm('¿Borrar tu horario, francos y vacaciones de este dispositivo?')) return; store.del(KEY); store.del(ALERT + '-ultimo'); cfg = null; picked = view = null; fill(); el('turnoConfig').open = true; exceptions(); render(); say('Horario borrado.'); };
  el('turnoExForm').onsubmit = e => {
    e.preventDefault(); if (!cfg) return say('Configura primero tu horario.');
    const x = { id: Date.now().toString(36), type: el('turnoExType').value, from: el('turnoExFrom').value, to: el('turnoExTo').value, resume: el('turnoExResume').value };
    const bad = C.validateException(cfg, x); if (bad) { el('turnoExNotice').textContent = bad; return; }
    cfg.exceptions = [...(cfg.exceptions || []), x]; e.target.reset(); el('turnoExNotice').textContent = ''; save(TYPES[x.type] + ' registrado.');
  };
  const move = n => { const d = new Date(Date.UTC(view.y, view.m + n, 1)); view = { y: d.getUTCFullYear(), m: d.getUTCMonth() }; picked = null; calendar(); };
  el('turnoPrev').onclick = () => move(-1); el('turnoForward').onclick = () => move(1);
  el('turnoIcs').onclick = () => { const r = C.ics(Date.now(), 30, cfg); if (!r.count) return say('No hay turnos en los próximos 30 días.'); downloadBlob(new Blob([r.text], { type: 'text/calendar;charset=utf-8' }), 'mi-turno.ics'); say(r.count + ' turnos exportados. Abre el archivo para añadirlos a tu calendario. Si cambias el horario, borra antes los eventos anteriores.'); };
  el('turnoAlerts').checked = store.get(ALERT) === true;
  el('turnoAlerts').onchange = async e => { store.set(ALERT, e.target.checked); if (e.target.checked) { try { if (window.Notification?.permission === 'default') await Notification.requestPermission(); } catch { } say('Avisos activos mientras SITPOL esté abierto. Con la app cerrada, usa el calendario del teléfono.'); render(); } };
  el('turnoAlertClose').onclick = () => { el('turnoAlertBar').hidden = true; };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastNext = null; render(); } });
  fill(); el('turnoConfig').open = !cfg; exceptions(); render();
  if (cfg && old) say('Se añadió tu jornada de 9 días y 3 de franco.');
  setInterval(render, 1000);
})();
