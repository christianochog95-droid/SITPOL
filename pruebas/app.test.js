const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const beta = path.join(__dirname, '../beta'), read = f => fs.readFileSync(path.join(beta, f), 'utf8');
test('el modo sin internet guarda exactamente los archivos que usa la página', () => {
  const html = read('index.html'), sw = read('sw.js'), version = /SITPOL v([\d.]+) beta/.exec(html)[1];
  assert.equal(/VERSION = '([\d.]+)'/.exec(sw)[1], version);
  const used = [...html.matchAll(/(?:src|href)="(modulos\/[^"]+)"/g)].map(m => m[1]).sort(), saved = [...sw.matchAll(/'(modulos\/[^']+)'/g)].map(m => m[1]).sort();
  assert.deepEqual(saved, used); assert.ok(used.every(f => f.endsWith('?v=' + version) && fs.existsSync(path.join(beta, f.split('?')[0]))));
});
test('la app instalada no sale de su carpeta y tiene sus íconos', () => {
  const m = JSON.parse(read('manifest.json')); assert.equal(m.scope, './'); assert.equal(m.start_url, './');
  for (const i of m.icons) { const b = fs.readFileSync(path.join(beta, i.src)); assert.equal(b.readUInt32BE(16) + 'x' + b.readUInt32BE(20), i.sizes); }
});
