// Pruebas de los degradados del tema (bloque 12). Desde mobile/: node src/tema/degradado.test.js
import assert from 'node:assert/strict';
import { paradasDegradado } from './degradado.js';
import { tokens } from './tokens.js';

assert.deepEqual(paradasDegradado('linear-gradient(180deg, rgba(62, 248, 126, 0.95), rgba(62, 248, 126, 0.35))'), [
  { offset: 0, color: 'rgba(62, 248, 126, 0.95)' },
  { offset: 1, color: 'rgba(62, 248, 126, 0.35)' },
]);
assert.deepEqual(paradasDegradado('linear-gradient(180deg, #3ef87e, rgba(62, 248, 126, 0.7))').map((p) => p.color), ['#3ef87e', 'rgba(62, 248, 126, 0.7)']);
assert.equal(paradasDegradado('#3ef87e'), null, 'un color suelto no es un degradado');
// Los tokens reales del botón primario se entienden (si el design system los cambia de forma, falla aquí).
for (const t of ['actionBorder', 'actionBorderHover', 'actionGlassHover']) assert.ok(paradasDegradado(tokens.color[t])?.length >= 2, t);
console.log('degradado: todas las pruebas pasan');
