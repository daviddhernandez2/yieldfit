// Pruebas de los textos de la sesión en la app (bloque 12). Desde mobile/:
//   node src/sesion/textos.test.js

import { etiquetaDe } from '../../../compartido/opciones.js';
import { lineaGrupoTipo, textoPorSubir, textoSiguiente } from './textos.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const series = (...hechas) => hechas.map((completada) => ({ completada }));
const sesion = {
  ejercicios: [
    { exerciseNombre: 'Press banca', sets: series(true, false, false) },
    { exerciseNombre: 'Cinta', bloqueado: true, sets: [] },
    { exerciseNombre: 'Fondos', sets: series(false, false) },
  ],
};
ok('queda otra serie del mismo ejercicio', textoSiguiente(sesion, 0, 0), 'Press banca · serie 2');
const sinMas = { ejercicios: [{ ...sesion.ejercicios[0], sets: series(true, true, true) }, sesion.ejercicios[1], sesion.ejercicios[2]] };
ok('ese ejercicio acabado: el siguiente con series, saltando el bloqueado', textoSiguiente(sinMas, 0, 2), 'Fondos · serie 1');
const casiTodo = { ejercicios: [{ exerciseNombre: 'A', sets: series(false, true) }, { exerciseNombre: 'B', sets: series(true) }] };
ok('vuelve al principio si quedó algo atrás', textoSiguiente(casiTodo, 1, 0), 'A · serie 1');
const conCal = { ejercicios: [{ exerciseNombre: 'A', sets: [{ completada: false, tipoSerie: 'calentamiento' }, { completada: false }, { completada: false }] }] };
ok('calentamiento: se nombra aparte y las series cuentan desde 1', [textoSiguiente(conCal, 0, -1), textoSiguiente(conCal, 0, 0)], ['A · calentamiento 1', 'A · serie 1']);
ok('nada pendiente: terminar', textoSiguiente({ ejercicios: [{ exerciseNombre: 'A', sets: series(true) }] }, 0, 0), 'Terminar la sesión');

const opciones = { gruposMusculares: [{ value: 'pecho', label: 'Pecho' }], tipos: [{ value: 'Maquinas', label: 'Máquinas' }] };
ok('grupo y tipo con tildes del servidor', lineaGrupoTipo({ grupoMuscular: 'pecho', tipo: 'Maquinas' }, opciones, etiquetaDe), 'Pecho · Máquinas');
ok('sin opciones (sin red): el valor guardado', lineaGrupoTipo({ grupoMuscular: 'pecho', tipo: 'Maquinas' }, null, etiquetaDe), 'pecho · Maquinas');
ok('si el tipo dice lo mismo que el grupo, una vez', lineaGrupoTipo({ grupoMuscular: 'Cardio', tipo: 'Cardio' }, null, etiquetaDe), 'Cardio');
ok('sesión antigua sin grupo: vacío', lineaGrupoTipo({}, opciones, etiquetaDe), '');

// --- La línea de "Por subir" (bloque 14) ---
{
  const ahora = new Date(2026, 11, 10, 18, 0).getTime();
  const envio = (fecha, series) => ({ fecha: fecha.toISOString(), ejercicios: [{ sets: Array.from({ length: series }, () => ({})) }] });
  ok('de hoy', textoPorSubir(envio(new Date(2026, 11, 10, 10, 40), 18), ahora), 'Hoy, 10:40 · 18 series');
  ok('de ayer, una serie', textoPorSubir(envio(new Date(2026, 11, 9, 9, 5), 1), ahora), 'Ayer, 09:05 · 1 serie');
  ok('de antes: el día de la semana, el día y el mes', textoPorSubir(envio(new Date(2026, 11, 7, 19, 5), 16), ahora), 'lun 7 dic, 19:05 · 16 series');
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
