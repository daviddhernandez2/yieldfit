// Pruebas de compartido/musculos.js. Sin dependencias: desde la raíz,
//   node compartido/musculos.test.js
import assert from 'node:assert/strict';
import { errorMusculos } from './musculos.js';

const p = (musculo) => ({ musculo, factor: 1 });
const s = (musculo) => ({ musculo, factor: 0.5 });

// Vacío: el ejercicio queda sin detallar.
assert.equal(errorMusculos(undefined), null);
assert.equal(errorMusculos(null), null);
assert.equal(errorMusculos([]), null);

// Los ejemplos del plan (bloque 13, D2).
assert.equal(errorMusculos([p('pecho'), s('triceps'), s('deltoides-anterior')]), null); // press banca
assert.equal(errorMusculos([p('cuadriceps'), p('gluteo'), s('aductores')]), null); // sentadilla
assert.equal(errorMusculos([p('gluteo'), p('isquios'), s('erectores'), s('espalda-alta')]), null); // peso muerto
// El máximo: 5 músculos, con cualquier reparto (13a-bis: los primarios salen de las acciones).
assert.equal(errorMusculos([p('a'), p('b'), s('c'), s('d'), s('e')]), null);
assert.equal(errorMusculos([p('a'), p('b'), p('c')]), null);
assert.equal(errorMusculos([p('a'), s('b'), s('c'), s('d'), s('e')]), null);

// Límites.
assert.equal(errorMusculos([s('triceps')]), 'Hace falta al menos un músculo primario');
assert.equal(errorMusculos([p('a'), p('b'), s('c'), s('d'), s('e'), s('f')]), 'Como mucho 5 músculos');

// Forma.
assert.equal(errorMusculos('pecho'), 'Los músculos tienen que ser una lista');
assert.equal(errorMusculos([{ factor: 1 }]), 'Cada músculo necesita su nombre');
assert.equal(errorMusculos([{ musculo: 'pecho', factor: 0.75 }]), 'Cada músculo es primario (1) o secundario (0,5)');
assert.equal(errorMusculos([p('pecho'), s('pecho')]), 'Un músculo no puede estar dos veces');

// Con la lista de válidos.
assert.equal(errorMusculos([p('pecho')], ['pecho', 'triceps']), null);
assert.equal(errorMusculos([p('pectoral')], ['pecho', 'triceps']), 'Músculo no válido: pectoral');

console.log('musculos.test.js: todo bien');
