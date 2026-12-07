// Pruebas de compartido/acciones.js. Sin dependencias: desde la raíz,
//   node compartido/acciones.test.js
import assert from 'node:assert/strict';
import { ACCIONES, BIARTICULARES, PLANOS, derivarMusculos, errorAcciones } from './acciones.js';
import { errorMusculos } from './musculos.js';

const mapa = (d) => derivarMusculos(d).map((m) => `${m.factor === 1 ? 'P' : 'S'} ${m.musculo}`);

// Motor de las principales = primario; asistentes de las principales = secundario.
assert.deepEqual(mapa({ principales: ['aduccion-horizontal-hombro'] }), ['P pecho', 'S deltoides-anterior']);
// Motor de las secundarias = secundario; sus asistentes no cuentan (el antebrazo en un jalón).
assert.deepEqual(mapa({ principales: ['aduccion-hombro'], secundarias: ['flexion-codo'] }), ['P dorsal', 'S biceps']);
// Si sale como primario y como secundario, se queda primario (el pecho en el press inclinado).
assert.deepEqual(
  mapa({ principales: ['aduccion-horizontal-hombro'], secundarias: ['flexion-hombro', 'extension-codo'] }),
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

// Motor null (iliopsoas): de secundaria no suma nada (la elevación de piernas con retroversión).
assert.deepEqual(mapa({ principales: ['flexion-columna'], secundarias: ['flexion-cadera'] }), ['P abdomen']);
// De principal, solo sus asistentes (y errorAcciones lo rechaza si no hay otra con motor).
assert.deepEqual(mapa({ principales: ['rotacion-externa-hombro'] }), ['S deltoides-posterior']);
// Extensión y aducción del hombro, separadas: el deltoides posterior solo asiste a la extensión.
assert.deepEqual(mapa({ principales: ['extension-hombro', 'retraccion-escapular'], secundarias: ['flexion-codo'] }),
  ['P dorsal', 'P espalda-alta', 'S deltoides-posterior', 'S biceps']);
assert.deepEqual(mapa({ principales: ['aduccion-hombro'], secundarias: ['flexion-codo'] }), ['P dorsal', 'S biceps']);

// Cada acción tiene plano conocido; las de la escápula, el suyo.
for (const [id, a] of Object.entries(ACCIONES)) assert.ok(PLANOS.includes(a.plano), id);
assert.equal(ACCIONES['retraccion-escapular'].plano, 'escapulotorácica');

// Toda la tabla usa músculos válidos y cada acción con motor, sola, da un mapa válido.
const MUSCULOS = ['pecho', 'dorsal', 'espalda-alta', 'erectores', 'deltoides-anterior', 'deltoides-lateral',
  'deltoides-posterior', 'biceps', 'triceps', 'antebrazo', 'cuadriceps', 'isquios', 'gluteo', 'aductores', 'gemelos', 'abdomen'];
for (const [id, a] of Object.entries(ACCIONES)) {
  for (const m of [a.motor, ...a.asistentes].filter(Boolean)) assert.ok(MUSCULOS.includes(m), `${id}: ${m}`);
  if (a.motor) assert.equal(errorMusculos(derivarMusculos({ principales: [id] }), MUSCULOS), null, id);
}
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
assert.equal(errorAcciones({ principales: ['flexion-cadera'] }), 'Hace falta una principal con motor (si no, no hay primario)');
assert.equal(errorAcciones({ principales: ['flexion-columna'], secundarias: ['flexion-cadera'] }), null);

console.log('acciones.test.js: todo bien');
