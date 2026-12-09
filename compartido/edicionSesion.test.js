// Pruebas de compartido/edicionSesion.js (bloque 13-4c). Desde la raíz:
//   TZ=Europe/Madrid node compartido/edicionSesion.test.js

import { sesionDesdeGuardada, construirEdicion, partesDeFecha, leerFecha, horasYMinutos, leerDuracion } from './edicionSesion.js';
import { sesionReducer, accionReemplazar, accionAñadir } from './sesionActiva.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}${bien ? '' : `\n      real:     ${JSON.stringify(real)}\n      esperado: ${JSON.stringify(esperado)}`}`);
};

let n = 0;
const crearId = () => `i${++n}`;
const guardada = {
  _id: 's1',
  updatedAt: '2026-12-01T19:00:00.000Z',
  workoutId: 'w1',
  nombre: 'Empuje',
  fecha: '2026-12-01T18:00:00.000Z',
  duracionSegundos: 3600,
  notas: 'Bien',
  ejercicios: [
    { _id: 'e-a', exerciseId: 'press', nombreSnapshot: 'Press banca', trackingSnapshot: '1RM', grupoMuscularSnapshot: 'Pecho', presetIdSnapshot: 'press-banca', descansoSegundos: 120, mejor1RM: 116.67, esPR: true,
      sets: [{ _id: 'x1', numeroSerie: 1, peso: 82.5, reps: 5, rpe: 8 }, { _id: 'x2', numeroSerie: 2, peso: 60, reps: 10, tipoSerie: 'calentamiento' }] },
    { _id: 'e-b', exerciseId: 'cinta', nombreSnapshot: 'Cinta', trackingSnapshot: 'tiempo_distancia', sets: [{ numeroSerie: 1, tiempoSegundos: 600, distanciaMetros: 2000 }] },
  ],
};
const sesion = sesionDesdeGuardada(guardada, crearId);

ok('desde guardada: el calentamiento delante, todo hecho, peso con coma', sesion.ejercicios[0].sets.map((s) => [s.peso, s.reps, s.tipoSerie ?? '-', s.completada]), [['60', '10', 'calentamiento', true], ['82,5', '5', '-', true]]);
ok('desde guardada: recuerda el _id, el nombre y el pictograma; nada calculado', [sesion.ejercicios[0].idGuardado, sesion.ejercicios[0].exerciseNombre, sesion.ejercicios[0].presetId, 'mejor1RM' in sesion.ejercicios[0], 'esPR' in sesion.ejercicios[0]], ['e-a', 'Press banca', 'press-banca', false, false]);
ok('desde guardada: el cardio queda bloqueado con sus series tal cual', [sesion.ejercicios[1].bloqueado, sesion.ejercicios[1].sets.length, sesion.ejercicios[1].setsGuardados.length], [true, 0, 1]);
ok('desde guardada: fecha, duración, notas y versión', [sesion.startTime, sesion.duracionSegundos, sesion.notas, sesion.updatedAt], [Date.UTC(2026, 11, 1, 18), 3600, 'Bien', '2026-12-01T19:00:00.000Z']);

// Sin tocar nada, lo que se envía es lo mismo que había.
const igual = construirEdicion(sesion);
ok('sin cambios: mismas series (renumeradas por grupo y orden)', igual.ejercicios[0].sets, [
  { numeroSerie: 1, peso: 60, reps: 10, tipoSerie: 'calentamiento' },
  { numeroSerie: 2, peso: 82.5, reps: 5, rpe: 8 },
]);
ok('sin cambios: el _id de cada ejercicio y el cardio tal cual', [igual.ejercicios.map((e) => e._id), igual.ejercicios[1].sets], [['e-a', 'e-b'], guardada.ejercicios[1].sets]);
ok('sin cambios: versión, fecha y notas', [igual.updatedAt, igual.fecha, igual.notas], ['2026-12-01T19:00:00.000Z', '2026-12-01T18:00:00.000Z', 'Bien']);
// El lugar (bloque 19): sin lugar, null (y se manda null, que no cambia nada); con uno, se conserva y se
// puede cambiar o quitar con el reducer.
ok('lugar: sin lugar guardado, null', [sesion.lugarId, igual.lugarId], [null, null]);
const conLugar = sesionDesdeGuardada({ ...guardada, lugarId: 'g1' }, crearId);
ok('lugar: el guardado se conserva', construirEdicion(conLugar).lugarId, 'g1');
ok('lugar: cambiarlo', construirEdicion(sesionReducer(conLugar, { type: 'elegirLugar', lugarId: 'c1' })).lugarId, 'c1');
ok('lugar: quitarlo', construirEdicion(sesionReducer(conLugar, { type: 'elegirLugar', lugarId: null })).lugarId, null);

// Cambiar el tipo: la normal pasa a calentamiento y va al final de su grupo.
let t = sesionReducer(sesion, { type: 'cambiarTipoSerie', exerciseIndex: 0, setIndex: 1 });
ok('cambiarTipoSerie: normal → calentamiento, detrás del otro', t.ejercicios[0].sets.map((s) => s.tipoSerie ?? '-'), ['calentamiento', 'calentamiento']);
t = sesionReducer(t, { type: 'cambiarTipoSerie', exerciseIndex: 0, setIndex: 0 });
ok('cambiarTipoSerie: calentamiento → normal, sin el campo', [t.ejercicios[0].sets.map((s) => s.tipoSerie ?? '-'), 'tipoSerie' in t.ejercicios[0].sets[1]], [['calentamiento', '-'], false]);

// Añadir una serie y dejarla vacía: no se envía. Quitar todas las de un ejercicio: tampoco él.
t = sesionReducer(sesion, { type: 'añadirSerie', exerciseIndex: 0, id: 'vacia' });
ok('serie vacía: no se envía', construirEdicion(t).ejercicios[0].sets.length, 2);
t = sesionReducer(sesion, { type: 'quitarSerie', exerciseIndex: 0, setIndex: 0 });
t = sesionReducer(t, { type: 'quitarSerie', exerciseIndex: 0, setIndex: 0 });
ok('ejercicio sin series: no se envía', construirEdicion(t).ejercicios.map((e) => e.exerciseId), ['cinta']);

// Reemplazar o añadir: sin _id (el servidor toma los snapshots de hoy).
t = sesionReducer(sesion, accionReemplazar(sesion, 0, { _id: 'remo', nombre: 'Remo' }, crearId));
t = sesionReducer(t, { type: 'actualizarSerie', exerciseIndex: 0, setIndex: 0, cambios: { peso: '70', reps: '8' } });
t = sesionReducer(t, accionAñadir([{ _id: 'curl', nombre: 'Curl' }], crearId));
t = sesionReducer(t, { type: 'actualizarSerie', exerciseIndex: 2, setIndex: 0, cambios: { peso: '12', reps: '12' } });
const env = construirEdicion(t);
ok('reemplazado y añadido: sin _id, con sus series rellenas', env.ejercicios.map((e) => [e._id ?? null, e.exerciseId, e.sets.length]), [[null, 'remo', 1], ['e-b', 'cinta', 1], [null, 'curl', 1]]);

// Fecha, duración y notas.
t = sesionReducer(sesion, { type: 'editarDatos', startTime: Date.UTC(2026, 10, 30, 17), duracionSegundos: 4320 });
t = sesionReducer(t, { type: 'escribirNotas', texto: '   ' });
const datos = construirEdicion(t);
ok('editarDatos y notas borradas', [datos.fecha, datos.duracionSegundos, datos.notas], ['2026-11-30T17:00:00.000Z', 4320, '']);

// Campos de fecha y hora (zona del dispositivo: estas pruebas van con TZ=Europe/Madrid).
const ahora = new Date(2026, 11, 8, 12, 0).getTime();
ok('partesDeFecha', partesDeFecha(new Date(2026, 10, 30, 18, 5).getTime()), { fecha: '30/11/2026', hora: '18:05' });
ok('leerFecha dd/mm/aaaa', leerFecha('30/11/2026', '18:05', ahora), { ms: new Date(2026, 10, 30, 18, 5).getTime() });
ok('leerFecha del navegador (aaaa-mm-dd) y hora con punto', leerFecha('2026-11-30', '18.05', ahora), { ms: new Date(2026, 10, 30, 18, 5).getTime() });
ok('leerFecha: un día que no existe', leerFecha('31/02/2026', '10:00', ahora), { error: 'Esa fecha u hora no existe.' });
ok('leerFecha: hora 24:00', leerFecha('30/11/2026', '24:00', ahora), { error: 'Esa fecha u hora no existe.' });
ok('leerFecha: futura', leerFecha('09/12/2026', '10:00', ahora), { error: 'La fecha no puede ser futura.' });
ok('leerFecha: formato raro', leerFecha('30-11-26', '10:00', ahora), { error: 'Escribe la fecha como 30/11/2026.' });

// Duración.
ok('horasYMinutos', [horasYMinutos(4320), horasYMinutos(59), horasYMinutos(undefined)], [{ horas: 1, minutos: 12 }, { horas: 0, minutos: 1 }, { horas: 0, minutos: 0 }]);
ok('leerDuracion', [leerDuracion('1', '12'), leerDuracion('', '45'), leerDuracion('0', '')], [{ segundos: 4320 }, { segundos: 2700 }, { segundos: 0 }]);
ok('leerDuracion: minutos de más, decimales y negativos', [leerDuracion('1', '75').error, leerDuracion('1,5', '0').error, leerDuracion('-1', '0').error], ['Los minutos van de 0 a 59.', 'Escribe la duración en números enteros.', 'Escribe la duración en números enteros.']);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
