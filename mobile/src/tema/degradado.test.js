// Pruebas de los degradados del tema (bloque 12). Desde mobile/: node src/tema/degradado.test.js
import assert from 'node:assert/strict';
import { leerDegradado, lineaEnPixeles, paradasDegradado, propsParada } from './degradado.js';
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
assert.equal(leerDegradado(tokens.color.glassBorder)?.paradas.length, 4, 'glassBorder');
assert.equal(leerDegradado(tokens.color.glassNav)?.paradas.length, 2, 'glassNav');
// En píxeles, como el navegador: 135deg en un cuadrado va de esquina a esquina; en una tarjeta ancha,
// la línea sigue a 45 grados (no se tumba con la caja).
assert.deepEqual(lineaEnPixeles(135, 100, 100), { x1: 0, y1: 0, x2: 100, y2: 100 });
assert.deepEqual(lineaEnPixeles(135, 300, 100), { x1: 50, y1: -50, x2: 250, y2: 150 });
assert.deepEqual(lineaEnPixeles(180, 300, 100), { x1: 150, y1: 0, x2: 150, y2: 100 });
// La transparencia de un rgba va aparte (react-native-svg la ignora dentro del color).
assert.deepEqual(propsParada('rgba(62, 248, 126, 0.4)'), { stopColor: 'rgb(62, 248, 126)', stopOpacity: 0.4 });
assert.deepEqual(propsParada('#3ef87e'), { stopColor: '#3ef87e', stopOpacity: 1 });
// Los tokens reales del botón primario se entienden (si el design system los cambia de forma, falla aquí).
for (const t of ['actionBorder', 'actionBorderHover', 'actionGlassHover']) assert.ok(paradasDegradado(tokens.color[t])?.length >= 2, t);
console.log('degradado: todas las pruebas pasan');
