// Pruebas de los degradados del tema (bloque 12). Desde mobile/: node src/tema/degradado.test.js
import assert from 'node:assert/strict';
import { leerDegradado, paradasDegradado } from './degradado.js';
import { tokens } from './tokens.js';

assert.deepEqual(paradasDegradado('linear-gradient(180deg, rgba(62, 248, 126, 0.95), rgba(62, 248, 126, 0.35))'), [
  { offset: 0, color: 'rgba(62, 248, 126, 0.95)' },
  { offset: 1, color: 'rgba(62, 248, 126, 0.35)' },
]);
assert.deepEqual(paradasDegradado('linear-gradient(180deg, #3ef87e, rgba(62, 248, 126, 0.7))').map((p) => p.color), ['#3ef87e', 'rgba(62, 248, 126, 0.7)']);
assert.equal(paradasDegradado('#3ef87e'), null, 'un color suelto no es un degradado');
// El contorno de cristal (12c.10): en diagonal y con posiciones.
const cristal = leerDegradado('linear-gradient(135deg, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0.03) 45%, rgba(255, 255, 255, 0.03) 60%, rgba(255, 255, 255, 0.1))');
assert.deepEqual([cristal.x1, cristal.y1, cristal.x2, cristal.y2], [0, 0, 1, 1], '135deg va de esquina a esquina');
assert.deepEqual(cristal.paradas.map((p) => p.offset), [0, 0.45, 0.6, 1]);
const vertical = leerDegradado('linear-gradient(180deg, #000, #fff)');
assert.deepEqual([vertical.x1, vertical.y1, vertical.x2, vertical.y2], [0.5, 0, 0.5, 1], '180deg va de arriba abajo');
assert.deepEqual(leerDegradado('linear-gradient(90deg, #000, #111, #222 80%, #333)').paradas.map((p) => p.offset), [0, 0.4, 0.8, 1], 'las de en medio sin posición se reparten');
for (const t of ['glassBorder', 'glassBorderActive']) assert.equal(leerDegradado(tokens.color[t])?.paradas.length, 4, t);
// Los tokens reales del botón primario se entienden (si el design system los cambia de forma, falla aquí).
for (const t of ['actionBorder', 'actionBorderHover', 'actionGlassHover']) assert.ok(paradasDegradado(tokens.color[t])?.length >= 2, t);
console.log('degradado: todas las pruebas pasan');
