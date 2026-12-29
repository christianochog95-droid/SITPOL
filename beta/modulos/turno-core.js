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
    if (off && w > on * 24) return 'El turno no puede durar más que la jornada.';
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
  // day/start: un ingreso conocido, fija qué turno toca. blockDay: primer día de la jornada. Son independientes.
  function base(t, c) {
    const cycle = (Number(c.work) + Number(c.rest)) * H, { on, off } = blocks(c), known = parse(c.day + 'T' + c.start, c);
    let origin = off && c.blockDay ? parse(c.blockDay + 'T' + c.start, c) : known;
    let phase = off ? mod(mod(known - origin, (on + off) * D), cycle) : 0;
    for (const x of exceptions(c)) if (x.b <= t && x.resume === 'restart' && x.b > origin) { origin = x.b; phase = 0; }
    return { origin, phase };
  }
  // Día de la jornada o del franco; cada día se cuenta desde la hora de ingreso.
  function workday(t, c) {
    const s = at(t, c), { on, off } = blocks(c);
    if (!s || !off || s.state === 'waiting' || (s.state === 'off' && !s.auto)) return null;
    const n = Math.floor(((t - base(t, c).origin) % ((on + off) * D)) / D) + 1;
    return n > on ? { kind: 'franco', n: n - on, of: off } : { kind: 'jornada', n, of: on };
  }

  // Indica que hoy es el día n (jornada y luego franco) sin cambiar el turno que toca ahora.
  function setToday(t, n, c) {
    const past = exceptions(c).filter(x => x.b <= t && x.resume === 'restart').pop(), out = { ...c };
    if (past) { [out.day, out.start] = past.to.split('T'); out.exceptions = c.exceptions.map(x => parse(x.to, c) <= t ? { ...x, resume: 'phase' } : x); }
    let first = parse(local(t, out).slice(0, 10) + 'T' + out.start, out); if (first > t) first -= D;
    out.blockDay = local(first - (n - 1) * D, out).slice(0, 10);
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
    const { origin, phase } = base(t, c); let floor = -Infinity;
    for (const x of ex) if (x.b <= t) floor = x.b;
    const upcoming = ex.find(x => x.a > t), cap = upcoming ? upcoming.a : Infinity;
    if (t < origin) return { state: 'waiting', start: null, next: Math.min(origin, cap) };
    const { on, off } = blocks(c), q = off ? (t - origin) % ((on + off) * D) : t - origin, block = t - q, franco = off ? block + on * D : Infinity;
    if (t >= franco) return { state: 'off', type: 'franco', auto: true, start: Math.max(franco, floor), next: Math.min(franco + off * D, cap) };
    const p = mod(q - phase, w + r), working = p < w;
    const start = working ? t - p : t - p + w, end = Math.min(working ? start + w : start + r, franco);
    return { state: working ? 'work' : 'rest', start: Math.max(start, floor, off ? block : -Infinity), next: Math.min(end, cap) };
  }

  function segments(from, to, c) {
    const out = []; let t = from;
    while (t < to && out.length < 5000) {
      const s = at(t, c); if (!s) break;
      out.push({ state: s.state, type: s.type, start: s.start, from: t, to: Math.min(s.next, to), next: s.next });
      t = s.next;
    }
    return out;
  }
  function day(y, m, d, c) {
    const a = Date.UTC(y, m, d) - offset(c), parts = segments(a, a + D, c);
    const sum = k => parts.filter(s => s.state === k).reduce((n, s) => n + s.to - s.from, 0) / H;
    return { parts, work: sum('work'), rest: sum('rest'), off: sum('off') };
  }
  function nextWork(t, c) {
    for (let i = 0; i < 1000; i++) { const s = at(t, c); if (!s) return null; t = s.next; const n = at(t, c); if (n && n.state === 'work') return t; }
    return null;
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
  return { H, D, parse, local, validate, validateException, exceptions, at, workday, setToday, upgrade, segments, day, nextWork, dueAlert, ics };
});
