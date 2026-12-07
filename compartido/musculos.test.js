// Pruebas de compartido/musculos.js. Sin dependencias: desde la raíz,
//   node compartido/musculos.test.js
import assert from 'node:assert/strict';
import { alternarMusculo, errorMusculos, estadoMusculo, mapaLleno } from './musculos.js';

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

// Chips: sin marcar → primario → secundario → sin marcar.
let mapa = alternarMusculo(undefined, 'pecho');
assert.deepEqual(mapa, [p('pecho')], 'un ejercicio sin mapa: el primer toque lo hace primario');
assert.equal(estadoMusculo(mapa, 'pecho'), 'primario');
mapa = alternarMusculo(mapa, 'triceps');
assert.deepEqual(mapa, [p('pecho'), p('triceps')], 'el nuevo va al final');
mapa = alternarMusculo(mapa, 'triceps');
assert.deepEqual(mapa, [p('pecho'), s('triceps')], 'segundo toque: secundario, en su sitio');
assert.equal(estadoMusculo(mapa, 'triceps'), 'secundario');
mapa = alternarMusculo(mapa, 'triceps');
assert.deepEqual(mapa, [p('pecho')], 'tercer toque: sin marcar');
assert.equal(estadoMusculo(mapa, 'triceps'), null);

// No modifica la lista recibida (React compara por referencia).
const original = [p('pecho')];
alternarMusculo(original, 'pecho');
assert.deepEqual(original, [p('pecho')]);

// El único primario se puede pasar a secundario y quitar; el aviso lo da errorMusculos.
mapa = alternarMusculo([p('pecho')], 'pecho');
assert.deepEqual(mapa, [s('pecho')]);
assert.equal(errorMusculos(mapa), 'Hace falta al menos un músculo primario');
assert.deepEqual(alternarMusculo(mapa, 'pecho'), [], 'y al quitarlo queda sin detallar, que es válido');

// Con 5, uno sin marcar no entra; los marcados siguen cambiando.
const lleno = [p('pecho'), s('triceps'), s('deltoides-anterior'), s('biceps'), s('antebrazo')];
assert.equal(mapaLleno(lleno), true);
assert.equal(mapaLleno([p('pecho')]), false);
assert.deepEqual(alternarMusculo(lleno, 'dorsal'), lleno, 'lleno: no entra');
assert.equal(alternarMusculo(lleno, 'triceps').length, 4, 'lleno: quitar sí');

console.log('musculos.test.js: todo bien');
