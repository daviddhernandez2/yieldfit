// Pruebas de los tokens (bloque 12a). Sin dependencias: desde la raíz,
//   node compartido/tokens.test.js
//
// Garantizan que la web y la app beben del mismo tokens.json:
//   1. variables.css (web) tiene los mismos valores que tokens.json (tema Premium);
//   2. mobile/src/tema/tokens.js (app) está generado desde el tokens.json actual;
//   3. la conversión a React Native es correcta.

import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tokensParaApp, aNumero } from './tokens.js';
import { archivoTokens, RUTA_JSON, RUTA_APP } from './generarTokens.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const json = JSON.parse(readFileSync(RUTA_JSON, 'utf8'));

// --- 1. variables.css = tokens.json ---
// En el CSS una referencia se escribe var(--x) y en el JSON {x}: son lo mismo.
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'client', 'src', 'styles', 'variables.css'), 'utf8');
const raiz = css.slice(css.indexOf(':root'), css.indexOf('}', css.indexOf(':root')));
const enCss = Object.fromEntries([...raiz.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]));
const valor = (t) => (t.value && typeof t.value === 'object' ? t.value.premium : t.value);
// Se compara el valor final: var(--surface-0) en el CSS y {surface-0} o #08090a en el JSON valen lo
// mismo si al seguir las referencias llegan al mismo color.
const enJson = Object.fromEntries(['color', 'spacing', 'radius', 'fontSize', 'fontWeight', 'transition', 'shadow'].flatMap((g) => json[g].tokens.map((t) => [t.name, String(valor(t))])));
const final = (v, mapa, patron) => {
  let texto = String(v);
  for (let i = 0; i < 10 && patron.test(texto); i++) texto = texto.replace(patron, (_, n) => mapa[n] ?? '¿' + n + '?');
  return texto.toLowerCase().replace(/\s+/g, '');
};
const finalCss = (v) => final(v, enCss, /var\(--([a-z0-9-]+)\)/);
const finalJson = (v) => final(v, enJson, /\{([a-z0-9-]+)\}/);
const grupos = ['color', 'spacing', 'radius', 'fontSize', 'fontWeight', 'transition', 'shadow'];
const distintos = [];
for (const g of grupos) {
  for (const t of json[g].tokens) {
    if (!(t.name in enCss)) distintos.push(`${t.name}: falta en variables.css`);
    else if (finalCss(enCss[t.name]) !== finalJson(valor(t))) distintos.push(`${t.name}: css ${enCss[t.name]} ≠ json ${valor(t)}`);
  }
}
ok('variables.css tiene los mismos valores que tokens.json', distintos, []);

// --- 2. El archivo de la app está al día ---
ok('mobile/src/tema/tokens.js existe', existsSync(RUTA_APP), true);
ok('mobile/src/tema/tokens.js está generado desde el tokens.json actual (npm run tokens)',
  existsSync(RUTA_APP) && readFileSync(RUTA_APP, 'utf8') === archivoTokens(json), true);

// --- 3. Conversión ---
ok('rem a puntos', [aNumero('0.75rem'), aNumero('1rem'), aNumero('0.875rem')], [12, 16, 14]);
ok('px a puntos', [aNumero('8px'), aNumero('999px')], [8, 999]);
const app = tokensParaApp(json);
ok('nombres en camelCase y sin prefijo', [app.color.textMuted, app.espacio.md, app.radio.sm, app.letra.xs, app.peso.medium], ['#8b9098', 16, 8, 12, '500']);
ok('las referencias se resuelven ({surface-0} → su color)', app.color.bg, app.color.surface0);
ok('el tema es Premium', app.color.bg, '#08090a');
ok('ningún valor queda como referencia', Object.values(app.color).filter((v) => String(v).startsWith('{')), []);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
