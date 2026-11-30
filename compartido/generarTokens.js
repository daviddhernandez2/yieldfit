// Genera mobile/src/tema/tokens.js desde compartido/tokens.json (bloque 12a).
//
// Uso, desde mobile/:  npm run tokens
// (o desde la raíz:     node compartido/generarTokens.js)
//
// Cuándo: cada vez que cambie tokens.json, es decir, cada vez que se actualicen los tokens del
// design system. El archivo generado se sube al repo (la app no necesita un paso de compilación
// más) y no se edita a mano: la prueba tokens.test.js falla si no coincide con tokens.json.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tokensParaApp } from './tokens.js';

const aqui = dirname(fileURLToPath(import.meta.url));
export const RUTA_JSON = join(aqui, 'tokens.json');
export const RUTA_APP = join(aqui, '..', 'mobile', 'src', 'tema', 'tokens.js');

// El texto completo del archivo generado. Se exporta para que la prueba compare sin escribir nada.
export const archivoTokens = (json) =>
  `// GENERADO por compartido/generarTokens.js desde compartido/tokens.json. NO EDITAR A MANO:
// cambia el design system, actualiza tokens.json y ejecuta \`npm run tokens\` desde mobile/.
// Tema Premium. Tamaños en puntos (1rem = 16). Explicación en compartido/tokens.js.

export const tokens = ${JSON.stringify(tokensParaApp(json), null, 2)};
`;

// Solo escribe si se ejecuta directamente (no al importarlo desde la prueba).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const json = JSON.parse(readFileSync(RUTA_JSON, 'utf8'));
  mkdirSync(dirname(RUTA_APP), { recursive: true });
  writeFileSync(RUTA_APP, archivoTokens(json));
  console.log(`Escrito ${RUTA_APP}`);
}
