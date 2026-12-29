/* SITPOL · Mi Turno · cálculo puro, sin DOM ni red. Desarrollado por 8G */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TurnoCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const H = 3600000, D = 24 * H, MAX_HOURS = 168;
  const ZONES = { continental: -5, galapagos: -6 };
  const offset = c => (ZONES[c && c.zone] ?? -5) * H;

  // 'AAAA-MM-DDTHH:MM' (hora local de Ecuador) -> milisegundos. NaN si la fecha no existe.
  function parse(text, c) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(text || '');
    if (!m) return NaN;
    const [y, mo, d, h, mi] = m.slice(1).map(Number);
    const utc = Date.UTC(y, mo - 1, d, h, mi), back = new Date(utc);
    if (back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d || h > 23 || mi > 59) return NaN;
    return utc - offset(c);
  }
  const local = (ms, c) => new Date(ms + offset(c)).toISOString().slice(0, 16);

  function exceptions(c) {
    return (c.exceptions || [])
      .map(x => ({ ...x, a: parse(x.from, c), b: parse(x.to, c) }))
      .filter(x => x.b > x.a).sort((p, q) => p.a - q.a);
  }
  // Jornada de N días y M de franco. Sin días de franco, el ciclo de horas es continuo.
  const blocks = c => ({ on: Number(c && c.daysOn || 0), off: Number(c && c.daysOff || 0) });
  function validate(c) {
    const w = Number(c && c.work), r = Number(c && c.rest);
    if (!(w > 0 && w <= MAX_HOURS && r > 0 && r <= MAX_HOURS)) return 'Las horas deben estar entre 0,25 y 168.';
    const { on, off } = blocks(c);
    if (off && !(Number.isInteger(on) && on >= 1 && on <= 60 && Number.isInteger(off) && off > 0 && off <= 60)) return 'Los días de jornada deben estar entre 1 y 60, y los de franco entre 0 y 60.';
    if (off && w > Math.min(on, off) * 24) return 'El turno es demasiado largo para esa jornada y ese franco.';
    if (c.blockDay && !Number.isFinite(parse(c.blockDay + 'T' + c.start, c))) return 'Revisa el inicio de la jornada.';
    if (!Number.isFinite(parse(c.day + 'T' + c.start, c))) return 'Revisa la fecha y la hora de ingreso.';
    return '';
  }
  function validateException(c, x) {
    const a = parse(x.from, c), b = parse(x.to, c);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return 'Completa el inicio y el fin.';
    if (b <= a) return 'El fin debe ser posterior al inicio.';
    if (exceptions(c).some(y => y.id !== x.id && a < y.b && b > y.a)) return 'Se cruza con otro período registrado.';
    return '';
  }

  const mod = (a, b) => ((a % b) + b) % b;
  const midnight = (t, c) => parse(local(t, c).slice(0, 10) + 'T00:00', c);
  // day/start: un ingreso conocido, fija qué turno toca. blockDay: primer día de la jornada. Son independientes.
  function base(t, c) {
    const cycle = (Number(c.work) + Number(c.rest)) * H, { on, off } = blocks(c), known = parse(c.day + 'T' + c.start, c), P = (on + off) * D;
    let last = null; for (const x of exceptions(c)) if (x.b <= t && x.resume === 'restart' && x.b > known) last = x.b;
    if (!off) return { origin: last ?? known };
    const known0 = last ?? known, first = last === null ? parse((c.blockDay || c.day) + 'T00:00', c) : midnight(last, c);
    return { first, P, cycle, k0: Math.floor((known0 - first) / P), phase: mod(mod(known0 - first, P), cycle) };
  }
  // Horas de ingreso de cada turno del día: 8 h -> 07:00, 15:00 y 23:00 si el primero empieza a las 07:00.
  function slots(c) {
    const w = Number(c.work), n = 24 / w; if (!Number.isInteger(n)) return [];
    const [h, m] = (c.turno1 || '07:00').split(':').map(Number);
    return Array.from({ length: n }, (_, i) => { const x = (h * 60 + m + i * w * 60) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); });
  }
  const hourMs = v => { const [h, m] = v.split(':').map(Number); return (h * 60 + m) * 60000; };
  // Primer ingreso de la jornada k, medido desde las 00:00 de su primer día.
  function phaseOf(k, b, c) {
    let phase = b.phase; if (k <= b.k0) return phase;
    const s = slots(c).map(hourMs), rule = c.ret || 'same', step = rule === 'next' ? 1 : rule === 'prev' ? -1 : 0;
    for (let i = b.k0 + 1; i <= k; i++) {
      const own = (c.returns || []).find(r => r.block === local(b.first + i * b.P, c).slice(0, 10));
      if (own) phase = hourMs(own.hour);
      else if (/^\d$/.test(rule) && s[rule] !== undefined) phase = s[rule];
      else if (step && s.length > 1) {
        const near = s.reduce((best, v, j) => { const gap = x => Math.min(mod(x - phase, D), mod(phase - x, D)); return gap(v) < gap(s[best]) ? j : best; }, 0);
        phase = s[mod(near + step, s.length)];
      }
    }
    return phase;
  }
  // Próximo franco automático y jornada a la que se regresa.
  function nextFranco(t, c) {
    for (let i = 0; i < 400; i++) {
      const s = at(t, c); if (!s) return null;
      if (s.auto) { const b = base(t, c), k = Math.floor((s.start - b.first) / b.P) + 1; const B = b.first + k * b.P; return { from: s.start, to: B + phaseOf(k, b, c), block: local(B, c).slice(0, 10) }; }
      t = s.next;
    }
    return null;
  }
  // Se trabajan los ingresos que caen en los días de jornada; en los días de franco no hay ingresos.
  function inBlocks(t, c) {
    const b = base(t, c), { first, P, cycle } = b, { on } = blocks(c), w = c.work * H, p0 = phaseOf(0, b, c);
    if (t < first + p0) return t < first ? { state: 'waiting', start: null, next: first + p0 } : { state: 'rest', start: first, next: first + p0 };
    let k = Math.floor((t - first) / P), phase = phaseOf(k, b, c);
    if (k > 0 && t < first + k * P + phase && phase < D) phase = phaseOf(--k, b, c);
    const B = first + k * P, after = phaseOf(k + 1, b, c);
    const limit = B + on * D, count = Math.max(0, Math.ceil((limit - B - phase) / cycle)), i = Math.floor((t - B - phase) / cycle);
    const lastEnd = count ? B + phase + (count - 1) * cycle + w : B, franco = Math.max(limit, lastEnd), back = after < D ? B + P + after : B + P;
    if (t >= franco) return { state: 'off', type: 'franco', auto: true, start: franco, next: back };
    if (i < 0) return { state: 'rest', start: B, next: Math.min(B + phase, franco) };
    const entry = B + phase + i * cycle;
    if (i < count && t < entry + w) return { state: 'work', start: entry, next: entry + w };
    return { state: 'rest', start: i < count ? entry + w : lastEnd, next: i + 1 < count ? entry + cycle : franco };
  }
  // Día de la jornada o del franco, por fecha de calendario.
  function workday(t, c) {
    const s = at(t, c), { on, off } = blocks(c);
    if (!s || !off || (s.state === 'off' && !s.auto)) return null;
    const { first, P } = base(t, c), today = midnight(t, c); if (today < first) return null;
    const n = Math.floor(mod(today - first, P) / D) + 1;
    if (s.auto && n <= on) return { kind: 'franco', n: off, of: off };
    if (!s.auto && n > on) return { kind: 'jornada', n: on, of: on };
    return n > on ? { kind: 'franco', n: n - on, of: off } : { kind: 'jornada', n, of: on };
  }

  // Indica que hoy es el día n (jornada y luego franco) sin cambiar el turno que toca ahora.
  function setToday(t, n, c) {
    const past = exceptions(c).filter(x => x.b <= t && x.resume === 'restart').pop(), out = { ...c };
    if (past) { [out.day, out.start] = past.to.split('T'); out.exceptions = c.exceptions.map(x => parse(x.to, c) <= t ? { ...x, resume: 'phase' } : x); }
    out.returns = [];
    out.blockDay = local(midnight(t, out) - (n - 1) * D, out).slice(0, 10);
    return out;
  }
  // Horarios guardados antes de existir la jornada: 9 días y 3 de franco.
  const upgrade = c => c && c.daysOff === undefined ? { ...c, daysOn: 9, daysOff: 3, blockDay: c.day } : c;

  // Estado en el instante t. Siempre a partir de la hora real: nunca descuenta de forma acumulada.
  function at(t, c) {
    if (validate(c)) return null;
    const w = c.work * H, r = c.rest * H, ex = exceptions(c);
    const inside = ex.find(x => t >= x.a && t < x.b);
    if (inside) return { state: 'off', type: inside.type, start: inside.a, next: inside.b };
    let floor = -Infinity; for (const x of ex) if (x.b <= t) floor = x.b;
    const upcoming = ex.find(x => x.a > t), cap = upcoming ? upcoming.a : Infinity;
    if (blocks(c).off) { const b = inBlocks(t, c); return { ...b, start: b.start === null ? null : Math.max(b.start, floor), next: Math.min(b.next, cap) }; }
    const { origin } = base(t, c);
    if (t < origin) return { state: 'waiting', start: null, next: Math.min(origin, cap) };
    const p = (t - origin) % (w + r), working = p < w;
    const start = working ? t - p : t - p + w, end = working ? start + w : start + r;
    return { state: working ? 'work' : 'rest', start: Math.max(start, floor), next: Math.min(end, cap) };
  }

  function segments(from, to, c) {
    const out = []; let t = from;
    while (t < to && out.length < 5000) {
      const s = at(t, c); if (!s) break;
      out.push({ state: s.state, type: s.type, auto: s.auto, start: s.start, from: t, to: Math.min(s.next, to), next: s.next });
      t = s.next;
    }
    return out;
  }
  function day(y, m, d, c) {
    const a = Date.UTC(y, m, d) - offset(c), parts = segments(a, a + D, c);
    const sum = k => parts.filter(s => s.state === k).reduce((n, s) => n + s.to - s.from, 0) / H;
    const { on, off } = blocks(c), b = off ? base(a + D - 1, c) : null;
    const franco = !!b && a >= b.first && Math.floor(mod(a - b.first, b.P) / D) >= on;
    return { parts, franco, work: sum('work'), rest: sum('rest'), off: sum('off'), leave: parts.filter(s => s.state === 'off' && !s.auto).reduce((n, s) => n + s.to - s.from, 0) / H };
  }
  function nextWork(t, c) {
    for (let i = 0; i < 1000; i++) { const s = at(t, c); if (!s) return null; t = s.next; const n = at(t, c); if (n && n.state === 'work') return t; }
    return null;
  }

  // Último ingreso ya ocurrido (o el siguiente): es lo que el formulario muestra para corregir.
  function entry(t, c) {
    const seen = segments(t - 15 * D, t + 1, c).filter(s => s.state === 'work' && s.start >= t - 15 * D).pop();
    return seen ? seen.start : nextWork(t, c);
  }

  // Aviso que corresponde ahora (el más próximo), aunque el teléfono haya pausado la página en el minuto exacto.
  function dueAlert(now, c, marks = [60, 30, 15]) {
    const s = at(now, c); if (!s) return null;
    const n = at(s.next, c); if (!n) return null;
    const kind = s.state === 'work' ? 'salida' : n.state === 'work' ? 'ingreso' : '';
    if (!kind) return null;
    const left = (s.next - now) / 60000, mark = [...marks].sort((a, b) => a - b).find(m => left <= m);
    return mark ? { key: s.next + ':' + mark, kind, toOff: n.state === 'off', minutes: Math.max(1, Math.ceil(left)) } : null;
  }

  const icsDate = ms => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  function ics(now, days, c) {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//8G//SITPOL Mi Turno//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    let count = 0;
    for (const s of segments(now, now + days * D, c)) {
      if (s.state !== 'work' || s.from !== s.start) continue; // omite el turno ya iniciado
      count++;
      L.push('BEGIN:VEVENT', 'UID:turno-' + s.start + '@sitpol8g', 'DTSTAMP:' + icsDate(now), 'DTSTART:' + icsDate(s.start), 'DTEND:' + icsDate(s.next), 'SUMMARY:Turno');
      for (const m of [60, 30, 15]) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Turno', 'TRIGGER:-PT' + m + 'M', 'END:VALARM');
      L.push('END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return { text: L.join('\r\n') + '\r\n', count };
  }
  return { H, D, parse, local, validate, validateException, exceptions, at, workday, setToday, upgrade, segments, day, nextWork, entry, slots, nextFranco, dueAlert, ics };
});
