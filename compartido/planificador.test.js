// Pruebas del planificador (bloque 8c). Sin dependencias: desde la raíz,
//   node compartido/planificador.test.js

import { diaConSemana, diaCorto, diasRepetidos, estadoDia, estadoPlan, fechaLarga, fraseDias, proximos, rangoPlanesDelAnio, sumarDias, textoCuando, textoDespues } from './planificador.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const HOY = '2026-12-08';

ok('sumar días cruza el mes', sumarDias('2026-12-29', 7), '2027-01-05');
ok('el cambio de hora no mueve el día', sumarDias('2026-03-23', 7), '2026-03-30');
ok('repetir 4 semanas', diasRepetidos('2026-12-10', 4), ['2026-12-10', '2026-12-17', '2026-12-24', '2026-12-31']);
ok('sin repetir, un día', diasRepetidos('2026-12-10'), ['2026-12-10']);

const torso = { fecha: '2026-12-02', workoutId: 'torso' };
ok('pasado sin sesión: no hecho', estadoPlan(torso, [], HOY), 'nohecho');
ok('pasado con una sesión de esa rutina: hecho', estadoPlan(torso, [{ workoutId: 'torso' }], HOY), 'hecho');
ok('pasado con otra rutina: sigue sin hacer', estadoPlan(torso, [{ workoutId: 'pierna' }], HOY), 'nohecho');
ok('una sesión sin rutina no cuenta', estadoPlan(torso, [{}], HOY), 'nohecho');
ok('hoy sin sesión: planificado', estadoPlan({ fecha: HOY, workoutId: 'torso' }, [], HOY), 'planificado');
ok('futuro: planificado', estadoPlan({ fecha: '2026-12-10', workoutId: 'torso' }, undefined, HOY), 'planificado');

ok('día con sesión de otra rutina: hecho (se entrenó)', estadoDia([{ workoutId: 'pierna' }], [torso], HOY), 'hecho');
ok('día pasado con el plan sin hacer: no hecho', estadoDia([], [torso], HOY), 'nohecho');
ok('día futuro con plan: planificado', estadoDia([], [{ fecha: '2026-12-10', workoutId: 'x' }], HOY), 'planificado');
ok('día sin nada', estadoDia([], [], HOY), null);

const planes = [
  { _id: 'c', fecha: '2026-12-12', workoutId: 'pierna' },
  { _id: 'a', fecha: HOY, workoutId: 'pierna' },
  { _id: 'z', fecha: '2026-12-02', workoutId: 'torso' },
  { _id: 'b', fecha: '2026-12-10', workoutId: 'torso' },
  { _id: 'd', fecha: '2026-12-15', workoutId: 'torso' },
];
ok('próximos: de hoy en adelante, por fecha, tres', proximos(planes, {}, HOY).map((p) => p._id), ['a', 'b', 'c']);
ok('lo de hoy ya hecho no sale', proximos(planes, { [HOY]: [{ workoutId: 'pierna' }] }, HOY).map((p) => p._id), ['b', 'c', 'd']);

ok('día corto', diaCorto('2026-12-10'), { semana: 'Jue', numero: 10 });
ok('fecha larga', fechaLarga('2026-12-09'), 'Miércoles, 9 de diciembre');
ok('día con semana', diaConSemana('2026-12-09'), 'miércoles 9');
ok('un día', fraseDias(['2026-12-10']), 'El jueves 10 de diciembre.');
ok('cuatro jueves', fraseDias(diasRepetidos('2026-12-10', 4)), 'Los jueves 10, 17, 24 y 31 de diciembre.');
ok('cruza de mes, uno', fraseDias(diasRepetidos('2026-12-15', 4)), 'Los martes 15, 22 y 29 de diciembre y el 5 de enero.');
ok('cruza de mes, varios', fraseDias(diasRepetidos('2026-12-19', 4)), 'Los sábados 19 y 26 de diciembre y los 2 y 9 de enero.');
ok('dos domingos', fraseDias(diasRepetidos('2026-12-06', 2)), 'Los domingos 6 y 13 de diciembre.');
ok('el rango de un año', rangoPlanesDelAnio(2026), { desde: '2026-01-01', hasta: '2027-01-01' });
ok('cuándo: hoy', textoCuando('2026-12-08', '2026-12-08'), 'Hoy');
ok('cuándo: otro día', textoCuando('2026-12-10', '2026-12-08'), 'Jue 10');
ok('después: nada', textoDespues([]), '');
ok('después: dos', textoDespues([{ nombre: 'Pierna B', fecha: '2026-12-12' }, { nombre: 'Torso A', fecha: '2026-12-15' }]), 'Después: Pierna B · sáb 12 · Torso A · mar 15');

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
