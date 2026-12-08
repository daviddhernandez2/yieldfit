// Pruebas del recálculo del 1RM al cambiar el peso corporal (utils/pesoCorporal.js →
// cambios1RMPorPeso) y al activar o desactivar sumaPesoCorporal (cambiosPorSumaPeso). Sin base de datos: desde /server,
//   node utils/pesoCorporal.test.js
import { cambios1RMPorPeso, cambiosPorSumaPeso } from './pesoCorporal.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const dia = (texto) => new Date(`${texto}T00:00:00Z`);
// Una sesión con un press (no suma el peso corporal) y unas dominadas con 10 kg de lastre x 5.
const sesion = (_id, fecha, mejorDominadas) => ({
  _id,
  fecha: new Date(`${fecha}T18:00:00Z`),
  ejercicios: [
    { exerciseId: 'press', trackingSnapshot: '1RM', sets: [{ peso: 60, reps: 3 }], mejor1RM: 66 },
    { exerciseId: 'dom', trackingSnapshot: '1RM', sumaPesoCorporalSnapshot: true, sets: [{ peso: 10, reps: 5 }], mejor1RM: mejorDominadas },
  ],
});

const registros = [{ fecha: dia('2026-02-01'), kg: 80 }, { fecha: dia('2026-03-01'), kg: 70 }];

// Primer registro de peso: las dominadas guardadas sin 1RM (null) pasan a tenerlo.
const r1 = cambios1RMPorPeso([sesion('a', '2026-02-10', null), sesion('b', '2026-03-10', null)], registros);
ok('sin 1RM → con el peso de cada fecha (90 y 80 kg x 5)', r1.cambios, [
  { _id: 'a', set: { 'ejercicios.1.mejor1RM': 105 } },
  { _id: 'b', set: { 'ejercicios.1.mejor1RM': 93.33 } },
]);
ok('y se recalculan los récords de las dominadas, no los del press', [...r1.exerciseIds], ['dom']);

// Datos ya correctos: no se escribe nada (repetirlo no cambia nada).
const r2 = cambios1RMPorPeso([sesion('a', '2026-02-10', 105)], registros);
ok('ya correcto: sin cambios', [r2.cambios, [...r2.exerciseIds]], [[], []]);

// Antes del primer registro: usa el primero (aproximado).
ok('antes del primer registro, el primero', cambios1RMPorPeso([sesion('c', '2026-01-05', null)], registros).cambios, [
  { _id: 'c', set: { 'ejercicios.1.mejor1RM': 105 } },
]);

// Se borran todos los registros: las dominadas vuelven a no tener 1RM.
ok('sin registros: el 1RM pasa a null', cambios1RMPorPeso([sesion('a', '2026-02-10', 105)], []).cambios, [
  { _id: 'a', set: { 'ejercicios.1.mejor1RM': null } },
]);

// --- Activar o desactivar sumaPesoCorporal en un ejercicio con historial (D3) ---
// Unos fondos guardados sin sumar el peso corporal: 10 kg x 5 → 11,67.
const fondos = (_id, fecha, extra = {}) => ({
  _id,
  fecha: new Date(`${fecha}T18:00:00Z`),
  ejercicios: [
    { exerciseId: 'press', trackingSnapshot: '1RM', sets: [{ peso: 60, reps: 3 }], mejor1RM: 66 },
    { exerciseId: 'fondos', trackingSnapshot: '1RM', sets: [{ peso: 10, reps: 5 }], mejor1RM: 11.67, ...extra },
  ],
});
ok('activar: marca el snapshot y suma el peso de cada fecha', cambiosPorSumaPeso([fondos('a', '2026-02-10'), fondos('b', '2026-03-10')], 'fondos', true, registros), [
  { _id: 'a', set: { 'ejercicios.1.sumaPesoCorporalSnapshot': true, 'ejercicios.1.mejor1RM': 105 }, unset: {} },
  { _id: 'b', set: { 'ejercicios.1.sumaPesoCorporalSnapshot': true, 'ejercicios.1.mejor1RM': 93.33 }, unset: {} },
]);
ok('activar sin ningún registro de peso: 1RM null (no se inventa un peso)',
  cambiosPorSumaPeso([fondos('a', '2026-02-10')], 'fondos', true, [])[0].set['ejercicios.1.mejor1RM'], null);
const conSuma = fondos('a', '2026-02-10', { sumaPesoCorporalSnapshot: true, mejor1RM: 105 });
ok('desactivar: quita el snapshot y vuelve al 1RM del lastre', cambiosPorSumaPeso([conSuma], 'fondos', false, []), [
  { _id: 'a', set: { 'ejercicios.1.mejor1RM': 11.67 }, unset: { 'ejercicios.1.sumaPesoCorporalSnapshot': '' } },
]);
ok('ya como se pide: sin cambios (se puede repetir)', [
  cambiosPorSumaPeso([conSuma], 'fondos', true, registros),
  cambiosPorSumaPeso([fondos('a', '2026-02-10')], 'fondos', false, []),
], [[], []]);
ok('no toca los demás ejercicios de la sesión', cambiosPorSumaPeso([fondos('a', '2026-02-10')], 'press', false, []), []);
ok('el id puede llegar como ObjectId o como texto', cambiosPorSumaPeso([fondos('a', '2026-02-10')], { toString: () => 'fondos' }, true, registros).length, 1);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
