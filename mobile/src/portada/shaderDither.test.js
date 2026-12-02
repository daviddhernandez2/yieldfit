// Pruebas del shader del fondo de la portada (bloque 12c, paso 11). Desde mobile/:
//   node src/portada/shaderDither.test.js

import assert from 'node:assert/strict';
import { PARAMETROS_DITHER, shaderFragmentos, umbralBayer } from './shaderDither.js';

let fallos = 0;
const prueba = (nombre, fn) => {
  try {
    fn();
    console.log(`ok  ${nombre}`);
  } catch (e) {
    fallos++;
    console.log(`MAL ${nombre}\n    ${e.message}`);
  }
};

// La tabla de la web (client/src/components/Dither/Dither.jsx, bayerMatrix8x8, en sesenta y
// cuatroavos), copiada tal cual. El índice es y * 8 + x.
const TABLA_WEB = [
  0, 48, 12, 60, 3, 51, 15, 63,
  32, 16, 44, 28, 35, 19, 47, 31,
  8, 56, 4, 52, 11, 59, 7, 55,
  40, 24, 36, 20, 43, 27, 39, 23,
  2, 50, 14, 62, 1, 49, 13, 61,
  34, 18, 46, 30, 33, 17, 45, 29,
  10, 58, 6, 54, 9, 57, 5, 53,
  42, 26, 38, 22, 41, 25, 37, 21,
];

prueba('umbralBayer da la tabla de la web en las 64 celdas', () => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) assert.equal(umbralBayer(x, y), TABLA_WEB[y * 8 + x], `celda (${x}, ${y})`);
});

prueba('umbralBayer usa cada valor de 0 a 63 una sola vez', () => {
  const vistos = new Set();
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) vistos.add(umbralBayer(x, y));
  assert.equal(vistos.size, 64);
});

prueba('el shader lleva los parámetros de la web como float de GLSL', () => {
  const s = shaderFragmentos();
  assert.match(s, /const float waveSpeed = 0\.05;/);
  assert.match(s, /const float waveFrequency = 3\.0;/);
  assert.match(s, /const vec3 waveColor = vec3\(0\.5, 0\.5, 0\.5\);/);
  assert.match(s, /const float colorNum = 4\.0;/);
  assert.equal(PARAMETROS_DITHER.pixelSize, 3);
});

if (fallos) {
  console.log(`\n${fallos} prueba(s) fallida(s)`);
  process.exit(1);
}
