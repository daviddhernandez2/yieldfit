// Pruebas del icono de rutina (bloque 10) y del calentamiento (13c-bis). Sin dependencias ni base de datos: desde /server,
//   node models/Workout.test.js
// Solo valida documentos en memoria (validate()), no guarda nada.

import Workout from './Workout.js';
import { ICONOS_RUTINA } from '../../compartido/pictogramas.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

// Mensaje de error del campo icono, o null si la rutina es válida.
const errorIcono = async (datos) => {
  const rutina = new Workout({
    userId: '64b000000000000000000001',
    nombre: 'Empuje A',
    ejercicios: [{ exerciseId: '64b000000000000000000002', numSeries: 3, descansoSegundos: 90, orden: 0 }],
    ...datos,
  });
  try {
    await rutina.validate();
    return null;
  } catch (error) {
    return error.errors?.icono?.message ?? `otro error: ${error.message}`;
  }
};

ok('sin icono es válida', await errorIcono({}), null);
const sinError = [];
for (const clave of Object.keys(ICONOS_RUTINA)) {
  if ((await errorIcono({ icono: clave })) !== null) sinError.push(clave);
}
ok('los 13 iconos de la lista son válidos', [Object.keys(ICONOS_RUTINA).length, sinError], [13, []]);
ok('un icono que no existe se rechaza', await errorIcono({ icono: 'yoga' }), 'Icono de rutina no válido');
ok('el id de la figura no vale, solo la clave', await errorIcono({ icono: 'r-empuje' }), 'Icono de rutina no válido');
ok('mayúsculas: no se normaliza', await errorIcono({ icono: 'Empuje' }), 'Icono de rutina no válido');

// Calentamiento (bloque 13c-bis): defaults para las rutinas de antes y límites.
const conEjercicio = async (extra) => {
  const rutina = new Workout({
    userId: '64b000000000000000000001',
    nombre: 'Tirón',
    ejercicios: [{ exerciseId: '64b000000000000000000002', numSeries: 3, descansoSegundos: 90, orden: 0, ...extra }],
  });
  try {
    await rutina.validate();
    const ej = rutina.ejercicios[0];
    return [ej.numCalentamientos, ej.descansoCalentamientoSegundos];
  } catch (error) {
    return Object.values(error.errors).map((e) => e.message);
  }
};
ok('sin calentamiento: 0 y 60 s por defecto', await conEjercicio({}), [0, 60]);
ok('2 calentamientos con 45 s', await conEjercicio({ numCalentamientos: 2, descansoCalentamientoSegundos: 45 }), [2, 45]);
ok('más de 10 se rechaza', await conEjercicio({ numCalentamientos: 11 }), ['No se permiten más de 10 series de calentamiento por ejercicio']);
ok('negativo se rechaza', await conEjercicio({ numCalentamientos: -1 }), ['Las series de calentamiento no pueden ser negativas']);
ok('descanso de más de 15 min se rechaza', await conEjercicio({ descansoCalentamientoSegundos: 901 }), ['El descanso máximo es 15 minutos (900 segundos)']);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
