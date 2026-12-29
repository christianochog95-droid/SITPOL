// Falla si cambia la versión oficial. Actualiza la huella solo en una publicación autorizada.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const { createHash } = require('node:crypto');
const root = path.join(__dirname, '..');
test('la versión oficial no cambió', () => {
  const sha = createHash('sha256').update(fs.readFileSync(path.join(root, 'index.html'))).digest('hex');
  assert.equal(sha, '9f34a0b746ba428a2c8b0e689b0e8342d5c1e91470e28da5e33a0085478235bd');
});
test('la BETA conserva la firma y todas las funciones previas', () => {
  const s = fs.readFileSync(path.join(root, 'beta/index.html'), 'utf8');
  assert.match(s, /Desarrollado por 8G/);
  for (const id of ['gps', 'map', 'layer', 'manual', 'localFiles', 'share', 'whatsappLocation', 'streetQuery', 'generateDraft', 'draft', 'openCam', 'captureCam', 'saveStamped', 'sharePhoto', 'accountForm', 'googleLogin', 'registerForm']) assert.ok(s.includes('id="' + id + '"'), id);
  const ids = [...s.matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), []);
});
