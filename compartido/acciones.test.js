// Pruebas de compartido/acciones.js. Sin dependencias: desde la raíz,
//   node compartido/acciones.test.js
import assert from 'node:assert/strict';
import { ACCIONES, BIARTICULARES, derivarMusculos, errorAcciones } from './acciones.js';
import { errorMusculos } from './musculos.js';

const mapa = (d) => derivarMusculos(d).map((m) => `${m.factor === 1 ? 'P' : 'S'} ${m.musculo}`);

// Motor de las principales = primario; asistentes de las principales = secundario.
assert.deepEqual(mapa({ principales: ['flexion-horizontal-hombro'] }), ['P pecho', 'S deltoides-anterior']);
// Motor de las secundarias = secundario; sus asistentes no cuentan (el antebrazo en un jalón).
assert.deepEqual(mapa({ principales: ['extension-hombro'], secundarias: ['flexion-codo'] }), ['P dorsal', 'S biceps']);
// Si sale como primario y como secundario, se queda primario (el pecho en el press inclinado).
assert.deepEqual(
  mapa({ principales: ['flexion-horizontal-hombro'], secundarias: ['flexion-hombro', 'extension-codo'] }),
  ['P pecho', 'S deltoides-anterior', 'S triceps'],
);
// Biarticulares: en la sentadilla los isquios no cuentan (Kubo et al. 2019)...
assert.deepEqual(mapa({ principales: ['extension-rodilla', 'extension-cadera'] }), ['P cuadriceps', 'P gluteo', 'S aductores']);
// ...ni en el peso muerto, aunque la rodilla sea secundaria.
assert.deepEqual(mapa({ principales: ['extension-cadera'], secundarias: ['extension-rodilla'] }), ['P gluteo', 'S aductores', 'S cuadriceps']);
// Sin extensión de rodilla, sí (hip thrust).
assert.deepEqual(mapa({ principales: ['extension-cadera'] }), ['P gluteo', 'S isquios', 'S aductores']);
// Excepción: fija el factor después de las reglas (el rumano, Bourne et al. 2017).
assert.deepEqual(
  mapa({ principales: ['extension-cadera'], excepciones: [{ musculo: 'isquios', factor: 1, ref: 'x' }] }),
  ['P gluteo', 'P isquios', 'S aductores'],
);

// Toda la tabla usa músculos válidos y cada acción, sola, da un mapa válido.
const MUSCULOS = ['pecho', 'dorsal', 'espalda-alta', 'erectores', 'deltoides-anterior', 'deltoides-lateral',
  'deltoides-posterior', 'biceps', 'triceps', 'antebrazo', 'cuadriceps', 'isquios', 'gluteo', 'aductores', 'gemelos', 'abdomen'];
for (const id of Object.keys(ACCIONES)) assert.equal(errorMusculos(derivarMusculos({ principales: [id] }), MUSCULOS), null, id);
for (const [musculo, pares] of Object.entries(BIARTICULARES)) {
  assert.ok(MUSCULOS.includes(musculo));
  for (const par of pares) for (const id of par) assert.ok(ACCIONES[id], id);
}

// errorAcciones
assert.equal(errorAcciones({ principales: ['flexion-codo'] }), null);
assert.equal(errorAcciones({ principales: [] }), 'Hacen falta 1 o 2 acciones principales');
assert.equal(errorAcciones({ principales: ['flexion-codo', 'extension-codo', 'flexion-hombro'] }), 'Hacen falta 1 o 2 acciones principales');
assert.equal(errorAcciones({ principales: ['volar'] }), 'Acción desconocida: volar');
assert.equal(errorAcciones({ principales: ['flexion-codo'], secundarias: ['flexion-codo'] }), 'Una acción no puede estar dos veces');
assert.equal(errorAcciones({ principales: ['flexion-codo'], excepciones: [{ musculo: 'biceps', factor: 1 }] }), 'Cada excepción necesita su referencia');

console.log('acciones.test.js: todo bien');
