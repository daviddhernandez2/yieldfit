// Pruebas de compartido/cambiosRutina.js (bloque 13c-bis). Desde la raíz:
//   node compartido/cambiosRutina.test.js

import { cambiosRutina, textoCambio, rutinaActualizada } from './cambiosRutina.js';
import { buildActiveSessionFromWorkout, sesionReducer, accionReemplazar, accionAñadir } from './sesionActiva.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}${bien ? '' : `\n      real:     ${JSON.stringify(real)}\n      esperado: ${JSON.stringify(esperado)}`}`);
};

let n = 0;
const crearId = () => `i${++n}`;
const rutina = {
  _id: 'w1',
  nombre: 'Tirón',
  ejercicios: [
    { exerciseId: 'pm', numSeries: 3, descansoSegundos: 120, numCalentamientos: 0, descansoCalentamientoSegundos: 60 },
    { exerciseId: 'jp', numSeries: 3, descansoSegundos: 90, numCalentamientos: 1, descansoCalentamientoSegundos: 45 },
    { exerciseId: 'rb', numSeries: 3, descansoSegundos: 90 },
  ],
};
const nombres = new Map([['pm', 'Peso muerto'], ['jp', 'Jalón al pecho'], ['rb', 'Remo con barra']]);
const empezar = (conCalentamiento) => buildActiveSessionFromWorkout(rutina, nombres, new Set(), new Map(), crearId, { conCalentamiento });
const tipos = (cambios) => cambios.map((c) => c.tipo);

// Sin cambios.
const pro = empezar(true);
ok('sin tocar nada: no hay cambios', cambiosRutina(pro, { conCalentamiento: true }), []);
ok('sin plan (sesión empezada antes del 13c-bis): no se compara', cambiosRutina({ ...pro, plan: undefined }), []);
ok('sin rutina: no se compara', cambiosRutina({ ...pro, workoutId: undefined }), []);

// Marcar series o cambiar pesos no es un cambio de la rutina.
let s = sesionReducer(pro, { type: 'alternarCompletada', exerciseIndex: 0, setIndex: 0 });
s = sesionReducer(s, { type: 'actualizarSerie', exerciseIndex: 0, setIndex: 1, cambios: { peso: '200' } });
ok('marcar y escribir pesos: no hay cambios', cambiosRutina(s, { conCalentamiento: true }), []);

// Series y calentamientos presentes, hechas o no.
s = sesionReducer(pro, { type: 'añadirSerie', exerciseIndex: 0, id: 'x' });
s = sesionReducer(s, { type: 'añadirSerie', exerciseIndex: 0, id: 'c', calentamiento: true });
ok('Pro: series y calentamiento del mismo ejercicio', cambiosRutina(s, { conCalentamiento: true }), [
  { tipo: 'series', nombre: 'Peso muerto', antes: 3, despues: 4 },
  { tipo: 'calentamientos', nombre: 'Peso muerto', antes: 0, despues: 1 },
]);
ok('Lite: los calentamientos no se comparan', tipos(cambiosRutina(s, { conCalentamiento: false })), ['series']);
const lite = empezar(false);
ok('sesión en Lite de una rutina con calentamientos: sin cambios', cambiosRutina(lite, { conCalentamiento: false }), []);

// Quitar series hasta dejar 0 normales: el ejercicio cuenta como quitado.
s = pro;
for (let k = 0; k < 3; k++) s = sesionReducer(s, { type: 'quitarSerie', exerciseIndex: 2, setIndex: 0 });
ok('sin series: quitado', cambiosRutina(s, { conCalentamiento: true }), [{ tipo: 'quitado', nombre: 'Remo con barra' }]);

// Reemplazar, añadir y mover.
s = sesionReducer(pro, accionReemplazar(pro, 1, { _id: 'dom', nombre: 'Dominadas' }, crearId));
s = sesionReducer(s, accionAñadir([{ _id: 'fp', nombre: 'Face pull' }], crearId));
ok('reemplazado y añadido', cambiosRutina(s, { conCalentamiento: true }), [
  { tipo: 'reemplazado', nombre: 'Dominadas', enLugarDe: 'Jalón al pecho' },
  { tipo: 'añadido', nombre: 'Face pull', series: 3 },
]);
s = sesionReducer(pro, { type: 'moverEjercicio', desde: 2, hasta: 0 });
ok('mover: orden cambiado', cambiosRutina(s, { conCalentamiento: true }), [{ tipo: 'orden' }]);
s = sesionReducer(pro, accionAñadir([{ _id: 'fp', nombre: 'Face pull' }], crearId));
s = sesionReducer(s, { type: 'moverEjercicio', desde: 3, hasta: 0 });
ok('un añadido movido delante no es "orden"', tipos(cambiosRutina(s, { conCalentamiento: true })), ['añadido']);

// Un ejercicio repetido en la rutina se distingue por su posición en el plan.
const doble = buildActiveSessionFromWorkout(
  { _id: 'w2', nombre: 'R', ejercicios: [{ exerciseId: 'pm', numSeries: 2, descansoSegundos: 90 }, { exerciseId: 'pm', numSeries: 1, descansoSegundos: 90 }] },
  nombres, new Set(), new Map(), crearId, { conCalentamiento: true },
);
s = sesionReducer(doble, { type: 'añadirSerie', exerciseIndex: 1, id: 'z' });
ok('repetido: el cambio es del segundo', cambiosRutina(s, { conCalentamiento: true }), [{ tipo: 'series', nombre: 'Peso muerto', antes: 1, despues: 2 }]);

// Bloqueado (cardio): no tiene series en la sesión y no es un cambio.
const conCardio = buildActiveSessionFromWorkout(rutina, nombres, new Set(['rb']), new Map(), crearId, { conCalentamiento: true });
ok('bloqueado: no cuenta como quitado ni como cambio de series', cambiosRutina(conCardio, { conCalentamiento: true }), []);

// Textos.
ok('texto: series', textoCambio({ tipo: 'series', nombre: 'Peso muerto', antes: 3, despues: 4 }), { que: 'Peso muerto', como: 'Series', cifras: '3 → 4', hablado: 'Peso muerto. Series: de 3 a 4' });
ok('texto: calentamiento', textoCambio({ tipo: 'calentamientos', nombre: 'A', antes: 0, despues: 1 }).como, 'Calentamiento');
ok('texto: reemplazado', textoCambio({ tipo: 'reemplazado', nombre: 'Dominadas', enLugarDe: 'Jalón al pecho' }).como, 'en lugar de Jalón al pecho');
ok('texto: añadido con 1 serie', textoCambio({ tipo: 'añadido', nombre: 'Face pull', series: 1 }).como, 'añadido · 1 serie');
ok('texto: quitado y orden', [textoCambio({ tipo: 'quitado', nombre: 'Remo' }).como, textoCambio({ tipo: 'orden' }).que], ['quitado', 'Orden de los ejercicios']);

// La rutina actualizada.
s = sesionReducer(pro, { type: 'añadirSerie', exerciseIndex: 0, id: 'x' });
s = sesionReducer(s, { type: 'añadirSerie', exerciseIndex: 0, id: 'c', calentamiento: true });
s = sesionReducer(s, accionReemplazar(s, 1, { _id: 'dom', nombre: 'Dominadas' }, crearId));
for (let k = 0; k < 3; k++) s = sesionReducer(s, { type: 'quitarSerie', exerciseIndex: 2, setIndex: 0 });
s = sesionReducer(s, accionAñadir([{ _id: 'fp', nombre: 'Face pull' }], crearId));
ok('Pro: en el orden de la sesión, con los descansos del plan', rutinaActualizada(s, { conCalentamiento: true }), [
  { exerciseId: 'pm', numSeries: 4, descansoSegundos: 120, numCalentamientos: 1, descansoCalentamientoSegundos: 60 },
  { exerciseId: 'dom', numSeries: 3, descansoSegundos: 90, numCalentamientos: 1, descansoCalentamientoSegundos: 45 },
  { exerciseId: 'fp', numSeries: 3, descansoSegundos: 90, numCalentamientos: 0, descansoCalentamientoSegundos: 60 },
]);
ok('Lite: sin los campos del calentamiento (el servidor conserva los suyos)', rutinaActualizada(s, { conCalentamiento: false }).map((e) => Object.keys(e)), [
  ['exerciseId', 'numSeries', 'descansoSegundos'],
  ['exerciseId', 'numSeries', 'descansoSegundos'],
  ['exerciseId', 'numSeries', 'descansoSegundos'],
]);
ok('bloqueado: se queda como en el plan', rutinaActualizada(conCardio, { conCalentamiento: true })[2], { exerciseId: 'rb', numSeries: 3, descansoSegundos: 90, numCalentamientos: 0, descansoCalentamientoSegundos: 60 });

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
