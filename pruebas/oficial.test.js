// Falla si cambia la versión oficial. Actualiza la huella solo en una publicación autorizada.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const { createHash } = require('node:crypto');
const root = path.join(__dirname, '..');
test('la versión oficial no cambió', () => {
  const autorizada = { // v3.9, publicada el 01/01/2027. Anterior: commit 3b765b2 (v3.8)
    'index.html': '2109f175bd55295c1a83b9505ef33a3f727e4ab72de6a376fd32e73c83fc81b7',
    'sw.js': '4cfebb5f2e172f98373a51753f1e6196d900f0cdc413ce92e20b7db90ec1df03',
    'manifest.json': 'c16909dcd8789a59c56adc2f9c6e01c3239da299233445cca50103f6116c49d1',
    'modulos/app.js': '98303d6d2754835525e675dc9a90dfeda0078f1761fd28aed81638569eb8ba07',
    'modulos/camara.js': '177c2075d585fc14acc7278c3eadd8f98409bb519cca992b638e86fe2e1729ab',
    'modulos/inicio.js': '7a8ff7db59348997edcbc10e65a7b8ca463be46a0703bbb1dac1d07bef0c9025',
    'modulos/modulos.css': 'd792e796429dc4a6196a1e4ec4f530ced1d3416f0d05c0d896946980d60fb802',
    'modulos/sello.js': 'bf0aa46030ec28422370f6edc55976f287e3cfd946317902577a6c9abd82f914',
    'modulos/turno-core.js': 'f4ff706b62ee366d7ebe39fcb4c3259104ffb3a1ab4820c59154f24be53cfc36',
    'modulos/turno.js': '6a18b47c904037596db351cb97166b37ca1a97b39d704e5bb1e8832b60496858',
    'iconos/icono-192.png': '46ff84613a747559a8bfa05da728b26f5d31feab443a89b8ec7fa0762dfcde70',
    'iconos/icono-512.png': '33713ccb236ecec1d1d0fec552d7343556bd69e94b93b9df502bf2b0da4ef6a2',
    'iconos/icono-apple-180.png': 'f3e4d25c4c10653d2d5464fbcff0abc398a3f3fe55391c7cdb761a289bfb7aa5',
    'iconos/icono-mascara-512.png': '967c973374bd065373601aa4bc47a89f6e66af8bd1bb822e8e2f9abbb5dcc6f7'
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
