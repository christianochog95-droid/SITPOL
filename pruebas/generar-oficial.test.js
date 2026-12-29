const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const { generate } = require('../herramientas/generar-oficial.js');
test('la versión oficial generada no contiene partes de prueba ni servicios con cuenta', () => {
  const files = generate(), all = Object.values(files).join('\n'), html = files['index.html'];
  for (const bad of [/workers\.dev/, /firebase/i, /turnstile/i, /openai/i, /sitpol8g@/i, /googleLogin/, /\bbeta\b/i, /fictici/i, /prototipo/i]) assert.doesNotMatch(all, bad);
  assert.doesNotMatch(html, /sitpolAccount|openAccount/);
  assert.match(html, /Desarrollado por 8G/); assert.match(html, /0b591a1120424e7e8be5f411531efb67/);
});
test('la versión oficial generada conserva todas las funciones de la oficial anterior', () => {
  const old = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'), html = generate()['index.html'];
  for (const [, id] of old.matchAll(/\bid="([\w-]+)"/g)) assert.ok(html.includes(`id="${id}"`), id);
});
