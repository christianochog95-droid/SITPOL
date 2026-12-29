const test = require('node:test'), assert = require('node:assert');
const T = require('../beta/modulos/turno-core.js');
const base = { work: 8, rest: 8, day: '2026-12-29', start: '07:00', zone: 'continental', exceptions: [] };
const c = o => ({ ...base, ...o }), ex = (from, to, resume = 'phase') => ({ id: from, type: 'franco', from, to, resume });
const is = (cfg, when, state, next) => { const s = T.at(T.parse(when, cfg), cfg); assert.equal(s.state, state, when); if (next) assert.equal(T.local(s.next, cfg), next, when); };

test('8x8: límites exactos y cruce de medianoche', () => {
  is(base, '2026-12-29T06:59', 'waiting', '2026-12-29T07:00'); is(base, '2026-12-29T07:00', 'work', '2026-12-29T15:00');
  is(base, '2026-12-29T14:59', 'work', '2026-12-29T15:00'); is(base, '2026-12-29T15:00', 'rest', '2026-12-29T23:00'); is(base, '2026-12-29T23:00', 'work', '2026-12-30T07:00');
});
test('fin de año', () => is(base, '2027-01-01T00:00', 'work', '2027-01-01T07:00'));
test('12x12 y 24x48', () => { is(c({ work: 12, rest: 12 }), '2026-12-29T19:00', 'rest', '2026-12-30T07:00'); is(c({ work: 24, rest: 48 }), '2027-01-01T07:00', 'work', '2027-01-02T07:00'); });
test('29 de febrero de 2028 existe y 30 de febrero no', () => { assert.ok(T.parse('2028-02-29T07:00', base)); assert.ok(Number.isNaN(T.parse('2028-02-30T07:00', base))); });
test('duraciones y fechas inválidas', () => { for (const o of [{ work: 0 }, { rest: -1 }, { work: 'x' }, { work: 169 }, { day: '' }]) { assert.ok(T.validate(c(o))); assert.equal(T.at(Date.now(), c(o)), null); } });
test('vacaciones futuras no alteran el turno actual', () => {
  const v = c({ exceptions: [ex('2027-01-05T07:00', '2027-01-10T07:00', 'restart')] });
  is(v, '2026-12-29T08:00', 'work', '2026-12-29T15:00'); is(v, '2027-01-07T12:00', 'off', '2027-01-10T07:00'); is(v, '2027-01-10T07:00', 'work', '2027-01-10T15:00');
});
test('continuar la fase equivale al ciclo original', () => { const v = c({ exceptions: [ex('2027-01-05T09:00', '2027-01-06T10:00')] }); for (const t of ['2027-01-06T10:00', '2027-01-20T13:00']) assert.equal(T.at(T.parse(t, v), v).state, T.at(T.parse(t, base), base).state); });
test('un franco corta el servicio en curso', () => is(c({ exceptions: [ex('2026-12-29T10:00', '2026-12-29T12:00')] }), '2026-12-29T08:00', 'work', '2026-12-29T10:00'));
test('rechaza períodos cruzados o invertidos', () => { const v = c({ exceptions: [ex('2027-01-05T07:00', '2027-01-10T07:00')] }); assert.ok(T.validateException(v, ex('2027-01-09T07:00', '2027-01-12T07:00'))); assert.ok(T.validateException(v, ex('2027-01-12T07:00', '2027-01-11T07:00'))); assert.equal(T.validateException(v, ex('2027-01-10T07:00', '2027-01-11T07:00')), ''); });
test('cada día del calendario suma 24 horas', () => { const v = c({ work: 7.5, rest: 9.25, exceptions: [ex('2027-01-05T09:00', '2027-01-06T10:00', 'restart')] }); for (let d = 1; d <= 31; d++) { const x = T.day(2027, 0, d, v); assert.ok(Math.abs(x.work + x.rest + x.off - 24) < 1e-9); } });
test('Galápagos: misma hora local, una hora después', () => { const g = c({ zone: 'galapagos' }); assert.equal(T.parse('2026-12-29T07:00', g) - T.parse('2026-12-29T07:00', base), T.H); is(g, '2026-12-29T07:00', 'work', '2026-12-29T15:00'); });
test('avisos de ingreso y salida, sin repetir ni perderse tras una pausa', () => {
  const a = w => T.dueAlert(T.parse(w, base), base);
  assert.equal(a('2026-12-29T13:59'), null); assert.equal(a('2026-12-29T14:00').kind, 'salida'); assert.equal(a('2026-12-29T22:00').kind, 'ingreso');
  assert.equal(a('2026-12-29T22:37').minutes, 23); assert.equal(a('2026-12-29T22:37').key, a('2026-12-29T22:40').key); assert.notEqual(a('2026-12-29T22:40').key, a('2026-12-29T22:45').key);
});
test('exportación al calendario', () => { const r = T.ics(T.parse('2026-12-29T08:00', base), 2, base); assert.equal(r.count, 2 + 1); assert.match(r.text, /DTSTART:20261230T040000Z\r\nDTEND:20261230T120000Z/); assert.equal((r.text.match(/BEGIN:VALARM/g) || []).length, r.count * 3); });
const j = o => c({ daysOn: 9, daysOff: 3, ...o });
test('jornada 9 y 3 con 8x8: francos automáticos que se repiten', () => {
  is(j(), '2027-01-06T23:00', 'work', '2027-01-07T07:00'); is(j(), '2027-01-07T07:00', 'off', '2027-01-10T07:00');
  is(j(), '2027-01-10T06:59', 'off', '2027-01-10T07:00'); is(j(), '2027-01-10T07:00', 'work', '2027-01-10T15:00');
  is(j(), '2027-01-19T07:00', 'off', '2027-01-22T07:00'); is(j(), '2027-12-24T07:00', 'work');
});
test('jornada 9 y 3 con 12x12 y 24x48', () => {
  is(j({ work: 12, rest: 12 }), '2027-01-06T19:00', 'rest', '2027-01-07T00:00'); is(j({ work: 12, rest: 12 }), '2027-01-08T12:00', 'off', '2027-01-10T07:00');
  is(j({ work: 24, rest: 48 }), '2027-01-04T07:00', 'work', '2027-01-05T07:00'); is(j({ work: 24, rest: 48 }), '2027-01-07T07:00', 'off', '2027-01-10T07:00');
});
test('número de día de jornada y de franco', () => {
  const d = (w, v = j()) => T.workday(T.parse(w, v), v);
  assert.deepEqual(d('2026-12-29T07:00'), { kind: 'jornada', n: 1, of: 9 }); assert.deepEqual(d('2027-01-06T12:00'), { kind: 'jornada', n: 9, of: 9 });
  assert.deepEqual(d('2027-01-09T12:00'), { kind: 'franco', n: 3, of: 3 }); assert.deepEqual(d('2027-01-10T07:00'), { kind: 'jornada', n: 1, of: 9 }); assert.equal(d('2026-12-29T08:00', base), null);
});
test('vacaciones con jornada nueva reinician los 9 días', () => {
  const v = j({ exceptions: [ex('2027-01-04T07:00', '2027-01-15T07:00', 'restart')] });
  is(v, '2027-01-15T07:00', 'work', '2027-01-15T15:00'); is(v, '2027-01-24T07:00', 'off', '2027-01-27T07:00');
});
test('sin días de franco el ciclo es continuo y se rechazan valores inválidos', () => {
  is(c({ daysOn: 9, daysOff: 0 }), '2027-01-07T07:00', T.at(T.parse('2027-01-07T07:00', base), base).state);
  for (const o of [{ daysOn: 0 }, { daysOff: -1 }, { daysOn: 2.5 }, { daysOff: 61 }]) assert.ok(T.validate(j(o)), JSON.stringify(o));
});
test('un horario guardado en 3.1 recibe 9 y 3 automáticamente', () => {
  const { exceptions: _, ...old } = base, v = T.upgrade(old); assert.equal(T.validate(v), '');
  for (const d of [7, 8, 9, 19, 20, 21, 31]) assert.ok(T.day(2027, 0, d, v).franco, 'enero ' + d);
  for (const d of [6, 10, 18, 22, 30]) assert.ok(!T.day(2027, 0, d, v).franco, 'enero ' + d);
  assert.equal(T.upgrade(j()).blockDay, undefined);
});
test('elegir el día de hoy mueve los francos y no el turno actual', () => {
  for (const [w, r] of [[8, 8], [12, 12], [24, 48]]) for (const h of ['03:00', '08:00', '16:00', '23:30']) for (let n = h === '03:00' ? 2 : 1; n <= 9; n++) {
    const v = j({ work: w, rest: r, day: '2026-12-26' }), t = T.parse('2027-01-01T' + h, v), before = T.at(t, v), s = T.setToday(t, n, v);
    assert.deepEqual(T.workday(t, s), { kind: 'jornada', n, of: 9 }); assert.equal(T.at(t, s).state, before.state, [w, r, h, n].join());
  }
  const v = j(), t = T.parse('2026-12-29T16:00', v); assert.deepEqual(T.workday(t, T.setToday(t, 11, v)), { kind: 'franco', n: 2, of: 3 });
});
test('cada jornada y franco duran exactamente 9 y 3 días al ajustar el día', () => {
  const t = T.parse('2026-12-29T08:00', j()), v = T.setToday(t, 4, j()), off = T.segments(t, t + 40 * T.D, v).filter(s => s.state === 'off');
  assert.equal(T.local(off[0].from, v), '2027-01-04T00:00'); assert.equal(T.local(off[0].to, v), '2027-01-07T15:00'); assert.equal(off[1].from - off[0].from, 12 * T.D);
});
test('ingreso hoy a las 15:00: en servicio hasta las 23:00, sea cual sea el día de jornada', () => {
  for (let n = 1; n <= 9; n++) { const v = T.setToday(T.parse('2026-12-29T15:26', base), n, j({ start: '15:00' })); is(v, '2026-12-29T15:26', 'work', '2026-12-29T23:00'); }
});
test('en los días de franco no empieza ningún turno, con cualquier hora de ingreso', () => {
  for (const [w, r] of [[8, 8], [12, 12], [24, 48], [12, 24]]) for (const start of ['00:00', '07:00', '15:00', '23:00']) for (let n = 1; n <= 12; n++) {
    const now = T.parse('2026-12-29T12:00', base), v = T.setToday(now, n, j({ work: w, rest: r, start })), first = T.parse(v.blockDay + 'T00:00', v);
    const seg = T.segments(first, first + 60 * T.D, v); let prev = first;
    for (const s of seg) { assert.equal(s.from, prev); prev = s.to; if (s.state === 'work') { assert.ok(((s.start - first) / T.D) % 12 < 9, [w, r, start, n].join()); assert.equal(s.to - s.from, w * T.H); } }
    for (let d = 9; d < 12; d++) { const [y, m, x] = T.local(first + d * T.D, v).slice(0, 10).split('-').map(Number); assert.ok(T.day(y, m - 1, x, v).franco); }
  }
});
test('el formulario propone el último ingreso real', () => { assert.equal(T.local(T.entry(T.parse('2026-12-29T16:00', base), j()), base), '2026-12-29T07:00'); assert.equal(T.local(T.entry(T.parse('2027-01-08T10:00', base), j()), base), '2027-01-06T23:00'); });
const backs = (v, n = 5) => { let t = T.parse('2026-12-29T16:00', v); return Array.from({ length: n }, () => { const f = T.nextFranco(t, v); assert.equal(T.at(f.to, v).state, 'work'); assert.equal(T.at(f.to - 60000, v).state, 'off'); t = f.to; return T.local(f.to, v).slice(5).replace('T', ' '); }); };
test('regreso del franco: mismo turno, turno fijo y rotación', () => {
  assert.deepEqual(T.slots(j()), ['07:00', '15:00', '23:00']); assert.deepEqual(T.slots(j({ work: 12 })), ['07:00', '19:00']);
  const v = o => j({ start: '15:00', ...o });
  assert.deepEqual(backs(v(), 3), ['01-10 15:00', '01-22 15:00', '02-03 15:00']);
  assert.deepEqual(backs(v({ ret: '0' }), 2), ['01-10 07:00', '01-22 07:00']); assert.deepEqual(backs(v({ ret: '2' }), 2), ['01-10 23:00', '01-22 23:00']);
  assert.deepEqual(backs(v({ ret: 'next' })), ['01-10 23:00', '01-22 07:00', '02-03 15:00', '02-15 23:00', '02-27 07:00']);
  assert.deepEqual(backs(v({ ret: 'prev' }), 3), ['01-10 07:00', '01-22 23:00', '02-03 15:00']);
});
test('cambiar solo el próximo regreso', () => {
  const r = { returns: [{ block: '2027-01-10', hour: '07:00' }] };
  assert.deepEqual(backs(j({ start: '15:00', ret: '1', ...r }), 3), ['01-10 07:00', '01-22 15:00', '02-03 15:00']);
  assert.deepEqual(backs(j({ start: '15:00', ret: 'next', ...r }), 3), ['01-10 07:00', '01-22 15:00', '02-03 23:00']);
  is(j({ start: '15:00', ...r }), '2026-12-29T16:00', 'work', '2026-12-29T23:00');
});
test('con cualquier regla de regreso no hay huecos ni ingresos en franco', () => {
  for (const [w, r] of [[8, 8], [12, 12], [8, 16]]) for (const start of ['07:00', '15:00', '23:00']) for (const ret of ['same', 'next', 'prev', '0', '1']) {
    const v = j({ work: w, rest: r, start, ret }), a = T.parse('2026-12-29T00:00', v); let prev = a;
    for (const s of T.segments(a, a + 90 * T.D, v)) { assert.equal(s.from, prev); prev = s.to; if (s.state === 'work') { assert.ok(((s.start - a) / T.D) % 12 < 9); if (s.to < a + 90 * T.D) assert.equal(s.to - s.from, w * T.H); } }
    assert.equal(prev, a + 90 * T.D);
  }
});
