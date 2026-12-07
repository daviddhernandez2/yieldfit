// Pruebas de compartido/musculos.js. Sin dependencias: desde la raíz,
//   node compartido/musculos.test.js
import assert from 'node:assert/strict';
import { AVISO_MAPA_LLENO, AVISO_ULTIMO_PRIMARIO, alternarMusculo, errorMusculos, estadoMusculo, etiquetaCorta, mapaLleno, mismosMusculos, resumenMusculos } from './musculos.js';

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
const toque = (mapa, musculo) => alternarMusculo(mapa, musculo);
let r = toque(undefined, 'pecho');
assert.deepEqual(r, { musculos: [p('pecho')], aviso: null }, 'un ejercicio sin mapa: el primer toque lo hace primario');
assert.equal(estadoMusculo(r.musculos, 'pecho'), 'primario');
r = toque(r.musculos, 'triceps');
assert.deepEqual(r.musculos, [p('pecho'), p('triceps')], 'el nuevo va al final');
r = toque(r.musculos, 'triceps');
assert.deepEqual(r.musculos, [p('pecho'), s('triceps')], 'segundo toque: secundario, en su sitio');
assert.equal(estadoMusculo(r.musculos, 'triceps'), 'secundario');
r = toque(r.musculos, 'triceps');
assert.deepEqual(r.musculos, [p('pecho')], 'tercer toque: sin marcar');
assert.equal(estadoMusculo(r.musculos, 'triceps'), null);

// No modifica la lista recibida (React compara por referencia).
const original = [p('pecho'), s('triceps')];
toque(original, 'triceps');
toque(original, 'pecho');
assert.deepEqual(original, [p('pecho'), s('triceps')]);

// El único primario: si es el único músculo, el toque lo quita; si hay más, no cambia y avisa.
assert.deepEqual(toque([p('pecho')], 'pecho'), { musculos: [], aviso: null });
assert.deepEqual(toque([p('pecho'), s('triceps')], 'pecho'),
  { musculos: [p('pecho'), s('triceps')], aviso: AVISO_ULTIMO_PRIMARIO });
assert.equal(AVISO_ULTIMO_PRIMARIO, 'Hace falta al menos un primario: marca otro como P antes');
// Con dos primarios, cualquiera de los dos sí pasa a secundario.
assert.deepEqual(toque([p('pecho'), p('triceps')], 'pecho').musculos, [s('pecho'), p('triceps')]);
// Ningún toque deja un mapa no válido.
for (const mapa of [[p('pecho')], [p('pecho'), s('triceps')], [p('pecho'), p('triceps')], [s('triceps'), p('pecho')]]) {
  for (const m of ['pecho', 'triceps', 'dorsal']) assert.equal(errorMusculos(toque(mapa, m).musculos), null, `${JSON.stringify(mapa)} + ${m}`);
}

// Con 5, uno sin marcar no entra y avisa; los marcados siguen cambiando.
const lleno = [p('pecho'), s('triceps'), s('deltoides-anterior'), s('biceps'), s('antebrazo')];
assert.equal(mapaLleno(lleno), true);
assert.equal(mapaLleno([p('pecho')]), false);
assert.deepEqual(toque(lleno, 'dorsal'), { musculos: lleno, aviso: AVISO_MAPA_LLENO });
assert.equal(AVISO_MAPA_LLENO, 'Máximo 5 músculos: quita uno para añadir otro');
assert.equal(toque(lleno, 'triceps').musculos.length, 4, 'lleno: quitar sí');

// Textos de los chips y del resumen.
assert.equal(etiquetaCorta('Espalda alta (trapecio y romboides)'), 'Espalda alta');
assert.equal(etiquetaCorta('Pantorrilla (gemelos y sóleo)'), 'Pantorrilla');
assert.equal(etiquetaCorta('Tríceps'), 'Tríceps');
const OPC = [{ value: 'pecho', label: 'Pecho' }, { value: 'triceps', label: 'Tríceps' }, { value: 'gemelos', label: 'Pantorrilla (gemelos y sóleo)' }];
assert.deepEqual(resumenMusculos([s('triceps'), p('pecho'), s('gemelos')], OPC), { primarios: ['Pecho'], secundarios: ['Tríceps', 'Pantorrilla'] });
assert.deepEqual(resumenMusculos(undefined, OPC), { primarios: [], secundarios: [] });
assert.equal(mismosMusculos([p('pecho'), s('triceps')], [s('triceps'), p('pecho')]), true, 'el orden no importa');
assert.equal(mismosMusculos([p('pecho'), s('triceps')], [p('pecho'), p('triceps')]), false, 'el factor sí');
assert.equal(mismosMusculos(undefined, []), true);

console.log('musculos.test.js: todo bien');
