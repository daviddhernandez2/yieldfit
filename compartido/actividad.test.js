// Pruebas de compartido/actividad.js. Desde la raíz: node compartido/actividad.test.js
import assert from 'node:assert/strict';
import { semanasDeFrecuencia, mediaPorSemana, mesesDeSemanas, semanasQueCaben, textoRacha, textoSemana, textosRacha } from './actividad.js';

const s = (...n) => n.map((sesiones) => ({ sesiones }));
assert.equal(mediaPorSemana(s(3, 4, 3, 3, 2, 4, 3, 3, 4, 3, 2, 3)), 3.1);
assert.equal(mediaPorSemana([]), 0);
assert.equal(textoRacha({ semanas: 5, masDe: false }), '5 semanas');
assert.equal(textoRacha({ semanas: 1, masDe: false }), '1 semana');
assert.equal(textoRacha({ semanas: 104, masDe: true }), 'más de 104 semanas');
// En M (por defecto): sin pie; "seguidas" en la unidad y el aviso en la cabecera (dato).
assert.deepEqual(textosRacha({ semanas: 3, masDe: false, estado: 'activa' }), { etiqueta: 'Racha', cifra: '3', unidad: 'semanas seguidas', pie: null, dato: null, accesible: 'Racha: 3 semanas seguidas entrenando' });
assert.equal(textosRacha({ semanas: 1, masDe: false, estado: 'activa' }).unidad, 'semana seguida');
assert.deepEqual(textosRacha({ semanas: 3, masDe: false, estado: 'enRiesgo' }, 'M'), { etiqueta: 'Racha · en riesgo', cifra: '3', unidad: 'semanas', pie: null, dato: 'Entrena esta semana', accesible: 'Racha en riesgo: 3 semanas. Entrena esta semana para mantenerla' });
assert.deepEqual([textosRacha({ semanas: 0, masDe: false, estado: 'rota' }).cifra, textosRacha({ semanas: 0, masDe: false, estado: 'rota' }).pie, textosRacha({ semanas: 0, masDe: false, estado: 'rota' }).dato], [null, null, 'Empieza una nueva']);
// En P: sin unidad junto a la cifra (no cabía a 375 px); "semanas" va al pie. Sin dato.
assert.deepEqual(textosRacha({ semanas: 3, masDe: false, estado: 'activa' }, 'P'), { etiqueta: 'Racha', cifra: '3', unidad: null, pie: 'semanas seguidas', dato: null, accesible: 'Racha: 3 semanas seguidas entrenando' });
assert.equal(textosRacha({ semanas: 1, masDe: false, estado: 'activa' }, 'P').pie, 'semana seguida');
assert.equal(textosRacha({ semanas: 3, masDe: false, estado: 'enRiesgo' }, 'P').pie, 'semanas · entrena esta semana');
assert.equal(textosRacha({ semanas: 0, masDe: false, estado: 'rota' }, 'P').pie, 'Empieza una racha nueva');
assert.equal(textosRacha({ semanas: 104, masDe: true, estado: 'activa' }).cifra, '+104');
assert.equal(semanasQueCaben(422, 32), 21);
assert.equal(semanasQueCaben(310, 32), 15);
assert.equal(semanasQueCaben(636, 32), 32);
assert.equal(semanasQueCaben(2000, 32), 32);
assert.equal(semanasQueCaben(0, 32), 0);

// Frecuencia semanal (revisión del 2026-12-07).
assert.equal(textoSemana({ inicio: '2026-11-23' }, true), 'Esta semana');
assert.equal(textoSemana({ inicio: '2026-11-23' }, false), 'Semana del 23 al 29 nov');
assert.equal(textoSemana({ inicio: '2026-11-30' }, false), 'Semana del 30 nov al 6 dic', 'cambia de mes');
assert.equal(textoSemana({ inicio: '2026-12-28' }, false), 'Semana del 28 dic al 3 ene', 'cambia de año');
assert.equal(textoSemana({ inicio: '2026-11-23' }, false, true), '23 nov – 29 nov');
assert.deepEqual(
  mesesDeSemanas([{ inicio: '2026-09-21' }, { inicio: '2026-09-28' }, { inicio: '2026-10-05' }, { inicio: '2026-10-12' }, { inicio: '2026-11-02' }]),
  [{ indice: 0, mes: 'sept' }, { indice: 2, mes: 'oct' }, { indice: 4, mes: 'nov' }],
);
assert.deepEqual(mesesDeSemanas([]), []);
assert.deepEqual(['3M', '6M', '1A', undefined].map(semanasDeFrecuencia), [13, 26, 53, 13], 'semanas de Frecuencia por rango');
console.log('actividad: todo correcto');
