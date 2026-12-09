// Pruebas de las carpetas de rutinas y la copia de una rutina (bloque 16). Sin dependencias: desde
// la raíz, node compartido/carpetas.test.js

import { readFileSync } from 'node:fs';
import { MAX_NOMBRE_CARPETA, MAX_NOMBRE_RUTINA, agruparPorCarpeta, alternarPlegada, errorNombreCarpeta, nombreCopia, nombrePlantilla, textoCabeceraCarpeta } from './carpetas.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

ok('un nombre normal vale', errorNombreCarpeta('Gimnasio'), null);
ok('vacío no vale', errorNombreCarpeta(''), 'Escribe el nombre de la carpeta');
ok('solo espacios no vale', errorNombreCarpeta('   '), 'Escribe el nombre de la carpeta');
ok('sin nombre no vale', errorNombreCarpeta(undefined), 'Escribe el nombre de la carpeta');
ok('40 caracteres valen', errorNombreCarpeta('a'.repeat(MAX_NOMBRE_CARPETA)), null);
ok('41 no', errorNombreCarpeta('a'.repeat(MAX_NOMBRE_CARPETA + 1)), 'El nombre no puede superar los 40 caracteres');

ok('la copia lleva el sufijo', nombreCopia('Torso'), 'Torso (copia)');
ok('la copia de una copia, también', nombreCopia('Torso (copia)'), 'Torso (copia) (copia)');
const largo = 'a'.repeat(MAX_NOMBRE_RUTINA);
ok('un nombre de 60 se recorta para que quepa', nombreCopia(largo).length, MAX_NOMBRE_RUTINA);
ok('y conserva el sufijo entero', nombreCopia(largo).endsWith(' (copia)'), true);
ok('sin espacio suelto antes del sufijo', nombreCopia(`${'a'.repeat(51)} bbbbbbbb`), `${'a'.repeat(51)} (copia)`);

// El tope de 60 es el del modelo Workout: si allí cambia, aquí también.
const modelo = readFileSync(new URL('../server/models/Workout.js', import.meta.url), 'utf8');
ok('MAX_NOMBRE_RUTINA es el maxlength del nombre de Workout', modelo.includes(`maxlength: [${MAX_NOMBRE_RUTINA}, 'El nombre no puede superar los ${MAX_NOMBRE_RUTINA} caracteres']`), true);

// Agrupar la lista
const gim = { _id: 'g', nombre: 'Gimnasio' };
const casa = { _id: 'c', nombre: 'Casa' };
const viaje = { _id: 'v', nombre: 'Viaje' };
const rutinas = [
  { _id: 'r1', nombre: 'Torso corta', carpetaId: 'g', plantillaId: 'r3' },
  { _id: 'r2', nombre: 'Movilidad' },
  { _id: 'r3', nombre: 'Torso', carpetaId: 'g' },
  { _id: 'r4', nombre: 'Bandas', carpetaId: 'c' },
  { _id: 'r5', nombre: 'Huérfana', carpetaId: 'quitada' },
];
const resumen = (secciones) => secciones.map((s) => [s.carpeta?.nombre ?? null, s.rutinas.map((r) => r._id)]);
ok('sin carpetas, una sola sección con todas', resumen(agruparPorCarpeta(rutinas, [])), [[null, ['r1', 'r2', 'r3', 'r4', 'r5']]]);
ok('una sección por carpeta, en su orden, y Sin carpeta al final',
  resumen(agruparPorCarpeta(rutinas, [casa, gim, viaje])),
  [['Casa', ['r4']], ['Gimnasio', ['r1', 'r3']], ['Viaje', []], [null, ['r2', 'r5']]]);
ok('sin rutinas sueltas, no hay Sin carpeta', resumen(agruparPorCarpeta(rutinas.slice(0, 1), [gim])), [['Gimnasio', ['r1']]]);
ok('ids como ObjectId (objetos con toString) también', agruparPorCarpeta([{ _id: 'x', carpetaId: { toString: () => 'g' } }], [gim])[0].rutinas.length, 1);
ok('sin rutinas todavía', resumen(agruparPorCarpeta(undefined, [gim])), [['Gimnasio', []]]);

// La plantilla de una copia
ok('"de Torso"', nombrePlantilla(rutinas, rutinas[0]), 'Torso');
ok('no es una copia', nombrePlantilla(rutinas, rutinas[2]), null);
ok('la plantilla ya no está', nombrePlantilla(rutinas, { plantillaId: 'nada' }), null);

// La cabecera y plegar
ok('VoiceOver, varias', textoCabeceraCarpeta('Gimnasio', 3, false), 'Gimnasio, 3 rutinas, abierta');
ok('VoiceOver, una y plegada', textoCabeceraCarpeta('Viaje', 1, true), 'Viaje, 1 rutina, plegada');
ok('plegar', alternarPlegada([], 'g'), ['g']);
ok('desplegar', alternarPlegada(['g', 'c'], 'g'), ['c']);
ok('plegar con un ObjectId guarda el texto', alternarPlegada([], { toString: () => 'c' }), ['c']);

console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien');
if (fallos) process.exit(1);
