/* Genera la versión oficial a partir de la BETA aprobada. No publica nada.
   Uso: node herramientas/generar-oficial.js <carpeta-de-salida>
   Retira cuenta, registro, IA, consulta automática de calles y Firebase: hoy solo funcionan con el correo de prueba. */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');

function generate() {
  let s = fs.readFileSync(path.join(root, 'beta/index.html'), 'utf8');
  const one = (a, b) => { if (s.split(a).length !== 2) throw Error('Se esperaba una sola vez: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
  const cut = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0 || s.indexOf(a, i + 1) >= 0) throw Error('Bloque no localizado: ' + a.slice(0, 70)); s = s.slice(0, i) + s.slice(j); };
  // Partes que exigen cuenta
  cut('<section class="account-panel" id="sitpolAccount">', '<footer>');
  one('<button type="button" id="openAccount">Mi cuenta</button>', '');
  one('<link rel="preconnect" href="https://challenges.cloudflare.com">', '');
  cut('// SITPOL 2.7 · Formulario integrado con IA.', '// Access to territorial lookup');
  cut('// SITPOL 2.8 · Geocodificación privada.', '// Impresión local a PDF');
  cut('// BETA 5.2 B: Firebase is loaded', '</script><script src="modulos/');
  one('<button id="streetQuery" disabled>Consultar calle</button><p class="muted" id="streetResult">Selecciona una ubicación. La consulta externa es opcional.</p>', '<div hidden><button id="streetQuery" disabled></button><p id="streetResult"></p></div>');
  one('<details id="geoSettings">', '<details id="geoSettings" hidden>');
  one('<h2>Dirección aproximada</h2>', '<h2>Dirección (opcional)</h2>');
  // Textos
  one('Completa solo lo necesario. Las plantillas funcionan sin IA; la prueba privada de IA se activa por separado con texto ficticio. Revisa todo antes de compartir.', 'Completa solo lo necesario. El extracto se redacta en tu teléfono y no se envía a ningún servidor. Revisa todo antes de compartir.');
  one('Usa exclusivamente datos ficticios en esta beta. Si no conoces', 'Si no conoces');
  one('no uses esta beta con ubicaciones reservadas', 'no la uses en ubicaciones reservadas');
  one('¿Compartir el borrador revisado? Utiliza datos ficticios y un canal autorizado.', '¿Compartir el borrador revisado? Usa un canal autorizado.');
  one('por un canal autorizado? Usa datos ficticios en esta beta.', 'por un canal autorizado?');
  one('Generar extracto · plantilla local (prueba)', 'Generar extracto');
  one('Dicta solo información ficticia. El navegador puede enviar audio a su proveedor de reconocimiento de voz. ¿Continuar?', 'El navegador puede enviar el audio a su proveedor de reconocimiento de voz. No dictes nombres, cédulas ni información reservada. ¿Continuar?');
  one('¿Compartir el texto ficticio revisado por WhatsApp?', '¿Compartir el texto revisado por WhatsApp? Verifica que sea un canal autorizado.');
  const version = /SITPOL v([\d.]+) beta · Prototipo de validación/.exec(s)[1];
  one('SITPOL v' + version + ' beta · Prototipo de validación', 'SITPOL v' + version);
  // Misma medición que ya tiene la oficial
  one('</script></body></html>', "</script>\n<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{\"token\": \"0b591a1120424e7e8be5f411531efb67\"}'></script><!-- End Cloudflare Web Analytics -->\n</body></html>");
  const clean = t => t.replaceAll('sitpol-beta-', 'sitpol-').replaceAll('SITPOL BETA', 'SITPOL');
  const files = { 'index.html': clean(s) };
  for (const f of ['sw.js', 'manifest.json']) files[f] = clean(fs.readFileSync(path.join(root, 'beta', f), 'utf8'));
  for (const f of fs.readdirSync(path.join(root, 'beta/iconos'))) files['iconos/' + f] = fs.readFileSync(path.join(root, 'beta/iconos', f));
  for (const f of fs.readdirSync(path.join(root, 'beta/modulos'))) files['modulos/' + f] = clean(fs.readFileSync(path.join(root, 'beta/modulos', f), 'utf8'));
  return files;
}
module.exports = { generate };
if (require.main === module) {
  const out = process.argv[2]; if (!out) throw Error('Indica la carpeta de salida.');
  for (const [name, text] of Object.entries(generate())) { const f = path.join(out, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); }
  console.log('Versión oficial generada en', out);
}
