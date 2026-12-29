// Falla si cambia la versión oficial. Actualiza la huella solo en una publicación autorizada.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const { createHash } = require('node:crypto');
const root = path.join(__dirname, '..');
test('la versión oficial no cambió', () => {
  const autorizada = { // v3.5, publicada el 29/12/2026. Anterior: commit 87d58de (v1.1)
    'index.html': 'fb9169de45c995247a830cb3d2300f6f7039022bac747937eb06c9f484a2d5d8',
    'modulos/inicio.js': '7a8ff7db59348997edcbc10e65a7b8ca463be46a0703bbb1dac1d07bef0c9025',
    'modulos/modulos.css': '480d3630316f924a1e94016580c1d7441f7aa2d64d811eee908c6ce0f72f6e40',
    'modulos/sello.js': 'bf0aa46030ec28422370f6edc55976f287e3cfd946317902577a6c9abd82f914',
    'modulos/turno-core.js': 'f4ff706b62ee366d7ebe39fcb4c3259104ffb3a1ab4820c59154f24be53cfc36',
    'modulos/turno.js': '97bb042e32105e2a3ba5c5f54603053481e5cfc1825df8589e8f76b05e90b731'
  };
  for (const [f, sha] of Object.entries(autorizada)) assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex'), sha, f);
  assert.deepEqual(fs.readdirSync(path.join(root, 'modulos')).map(f => 'modulos/' + f).sort(), Object.keys(autorizada).filter(f => f.startsWith('modulos/')).sort());
});
test('la BETA conserva la firma y todas las funciones previas', () => {
  const s = fs.readFileSync(path.join(root, 'beta/index.html'), 'utf8');
  assert.match(s, /Desarrollado por 8G/);
  for (const id of ['gps', 'map', 'layer', 'manual', 'localFiles', 'share', 'whatsappLocation', 'streetQuery', 'generateDraft', 'draft', 'openCam', 'captureCam', 'saveStamped', 'sharePhoto', 'accountForm', 'googleLogin', 'registerForm']) assert.ok(s.includes('id="' + id + '"'), id);
  const ids = [...s.matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), []);
});
