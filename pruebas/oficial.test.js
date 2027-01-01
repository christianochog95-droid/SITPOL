// Falla si cambia la versión oficial. Actualiza la huella solo en una publicación autorizada.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const { createHash } = require('node:crypto');
const root = path.join(__dirname, '..');
test('la versión oficial no cambió', () => {
  const autorizada = { // v3.8, publicada el 01/01/2027. Anterior: commit c5d946a (v3.7)
    'index.html': '97711783abd4839bb8e0e0cc313a41daf9cfefda7a6977d8f5d56d28bf0b141f',
    'sw.js': '7a7a331c338c1625aac8d41af8e0d71c5ddb1b2f83a67a4fff0562e6d1c84de0',
    'manifest.json': 'c16909dcd8789a59c56adc2f9c6e01c3239da299233445cca50103f6116c49d1',
    'modulos/app.js': '98303d6d2754835525e675dc9a90dfeda0078f1761fd28aed81638569eb8ba07',
    'modulos/camara.js': '179e4812c03dc180d5d5aeb884ef9fb183a37df43b77ffb24530755d7c6d0a89',
    'modulos/inicio.js': '7a8ff7db59348997edcbc10e65a7b8ca463be46a0703bbb1dac1d07bef0c9025',
    'modulos/modulos.css': '73ad3efe7d6894350466f08f835ca88d03ccf1da3e21fe4eb96ca52667978060',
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
