// Pruebas de los iconos compartidos (bloque 12a). Sin dependencias: desde la raíz,
//   node compartido/iconos.test.js

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICONOS } from './iconos.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

// Qué atributos necesita cada tipo de elemento para dibujarse.
const NECESARIOS = {
  path: ['d'],
  rect: ['x', 'y', 'width', 'height'],
  line: ['x1', 'y1', 'x2', 'y2'],
  polyline: ['points'],
  circle: ['cx', 'cy', 'r'],
};

const malos = [];
for (const [nombre, elementos] of Object.entries(ICONOS)) {
  if (!Array.isArray(elementos) || elementos.length === 0) malos.push(`${nombre}: sin elementos`);
  for (const [tipo, atributos] of elementos) {
    if (!NECESARIOS[tipo]) malos.push(`${nombre}: tipo desconocido ${tipo}`);
    else for (const a of NECESARIOS[tipo]) if (!(a in atributos)) malos.push(`${nombre}: ${tipo} sin ${a}`);
  }
}
ok('todos los iconos tienen elementos válidos', malos, []);
ok('la mancuerna es "entrenar" y no hay otra', Object.keys(ICONOS).filter((n) => /mancuerna|rutina/.test(n)), []);
ok('existe "entrenar" (menú y estado vacío de la Miniatura)', 'entrenar' in ICONOS, true);

// Todos los nombres de icono que usa la web existen: icono="…" (BotonIcono), nombre="…" (Icono) e
// icono: '…' (NavItems). Así, borrar o renombrar un icono en compartido/ no rompe la web en silencio.
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', 'client', 'src');
const archivos = (dir) => readdirSync(dir).flatMap((f) => {
  const ruta = join(dir, f);
  return statSync(ruta).isDirectory() ? archivos(ruta) : /\.jsx?$/.test(f) ? [ruta] : [];
});
const usados = new Set();
for (const archivo of archivos(raiz)) {
  const texto = readFileSync(archivo, 'utf8');
  for (const m of texto.matchAll(/<(?:BotonIcono|Icono)\b[^>]*?\b(?:icono|nombre)="([a-z]+)"/g)) usados.add(m[1]);
  for (const m of texto.matchAll(/\bicono: '([a-z]+)'/g)) usados.add(m[1]);
}
ok('la web usa iconos (si sale 0, la búsqueda está mal)', usados.size > 0, true);
ok('todos los iconos que usa la web existen', [...usados].filter((n) => !(n in ICONOS)).sort(), []);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
