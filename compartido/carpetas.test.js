// Pruebas de las carpetas de rutinas y la copia de una rutina (bloque 16). Sin dependencias: desde
// la raíz, node compartido/carpetas.test.js

import { readFileSync } from 'node:fs';
import { MAX_NOMBRE_CARPETA, MAX_NOMBRE_RUTINA, errorNombreCarpeta, nombreCopia } from './carpetas.js';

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

console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien');
if (fallos) process.exit(1);
