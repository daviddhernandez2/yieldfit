// Pruebas de la validación del planificador (bloque 8c). Sin base de datos: desde /server,
//   node utils/planificados.test.js
import { leerCambioPlan, leerConsulta, leerPlanNuevo, primerDiaPermitido } from './planificados.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

// Martes 8 de diciembre, por la tarde en UTC.
const AHORA = new Date('2026-12-08T19:00:00Z');
const RUTINA = '64b7f0c2a1b2c3d4e5f60718';
const dias = (r) => r.fechas?.map((f) => f.toISOString().slice(0, 10));

ok('el primer día permitido es ayer en UTC', primerDiaPermitido(AHORA).toISOString().slice(0, 10), '2026-12-07');

const suelto = leerPlanNuevo({ fecha: '2026-12-10', workoutId: RUTINA }, AHORA);
ok('un día suelto', [dias(suelto), suelto.workoutId, suelto.nota], [['2026-12-10'], RUTINA, undefined]);
ok('repetir 4 semanas', dias(leerPlanNuevo({ fecha: '2026-12-10', workoutId: RUTINA, semanas: 4 }, AHORA)), ['2026-12-10', '2026-12-17', '2026-12-24', '2026-12-31']);
ok('hoy se puede', dias(leerPlanNuevo({ fecha: '2026-12-08', workoutId: RUTINA }, AHORA)), ['2026-12-08']);
ok('ayer en UTC también (en América aún es hoy)', dias(leerPlanNuevo({ fecha: '2026-12-07', workoutId: RUTINA }, AHORA)), ['2026-12-07']);
ok('antes, no', leerPlanNuevo({ fecha: '2026-12-06', workoutId: RUTINA }, AHORA).error, 'No se puede planificar un día que ya ha pasado');
ok('una fecha que no existe', leerPlanNuevo({ fecha: '2026-02-31', workoutId: RUTINA }, AHORA).error, 'La fecha no es válida (AAAA-MM-DD)');
ok('sin rutina', leerPlanNuevo({ fecha: '2026-12-10' }, AHORA).error, 'Elige una rutina');
ok('una rutina que no es un id', leerPlanNuevo({ fecha: '2026-12-10', workoutId: { $ne: null } }, AHORA).error, 'Elige una rutina');
ok('más de 12 semanas', leerPlanNuevo({ fecha: '2026-12-10', workoutId: RUTINA, semanas: 13 }, AHORA).error, 'Se puede repetir de 1 a 12 semanas');
ok('semanas como texto', leerPlanNuevo({ fecha: '2026-12-10', workoutId: RUTINA, semanas: '4' }, AHORA).error, 'Se puede repetir de 1 a 12 semanas');
ok('la nota se recorta', leerPlanNuevo({ fecha: '2026-12-10', workoutId: RUTINA, nota: '  Subir a 105 ' }, AHORA).nota, 'Subir a 105');
ok('una nota vacía no se guarda', leerPlanNuevo({ fecha: '2026-12-10', workoutId: RUTINA, nota: '   ' }, AHORA).nota, undefined);
ok('una nota larga', leerPlanNuevo({ fecha: '2026-12-10', workoutId: RUTINA, nota: 'x'.repeat(121) }, AHORA).error, 'La nota no puede superar los 120 caracteres');

const mover = leerCambioPlan({ fecha: '2026-12-09' }, AHORA);
ok('mover a otro día', [mover.cambios.fecha.toISOString().slice(0, 10), mover.quitarNota], ['2026-12-09', false]);
ok('mover al pasado, no', leerCambioPlan({ fecha: '2026-12-01' }, AHORA).error, 'No se puede planificar un día que ya ha pasado');
ok('quitar la nota', leerCambioPlan({ nota: '' }, AHORA), { cambios: {}, quitarNota: true });
ok('sin cambios', leerCambioPlan({}, AHORA).error, 'No hay nada que cambiar');

const rango = leerConsulta({ desde: '2026-01-01', hasta: '2027-01-01' });
ok('un año', [rango.desde.toISOString().slice(0, 10), rango.hasta.toISOString().slice(0, 10)], ['2026-01-01', '2027-01-01']);
ok('un rango demasiado largo', Boolean(leerConsulta({ desde: '2025-01-01', hasta: '2027-01-01' }).error), true);
ok('hasta antes que desde', Boolean(leerConsulta({ desde: '2026-02-01', hasta: '2026-01-01' }).error), true);
ok('los primeros 3', leerConsulta({ desde: '2026-12-08', limite: '3' }).limite, 3);
ok('ni rango ni límite', Boolean(leerConsulta({ desde: '2026-12-08' }).error), true);
ok('límite demasiado alto', Boolean(leerConsulta({ desde: '2026-12-08', limite: '50' }).error), true);
ok('sin desde', Boolean(leerConsulta({}).error), true);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
