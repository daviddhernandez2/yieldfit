// Pruebas del lugar del entrenamiento (bloque 19). Sin dependencias: desde la raíz,
//   node compartido/lugares.test.js

import { MAX_LUGARES, MAX_NOMBRE_LUGAR, errorNombreLugar, nombreDeLugar } from './lugares.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

ok('como mucho 20 lugares', MAX_LUGARES, 20);
ok('un nombre normal vale', errorNombreLugar('Gimnasio Centro'), null);
ok('vacío no vale', errorNombreLugar(''), 'Escribe el nombre del lugar');
ok('solo espacios no vale', errorNombreLugar('   '), 'Escribe el nombre del lugar');
ok('sin nombre no vale', errorNombreLugar(undefined), 'Escribe el nombre del lugar');
ok('un número no es un nombre', errorNombreLugar(3), 'Escribe el nombre del lugar');
ok('40 caracteres valen', errorNombreLugar('a'.repeat(MAX_NOMBRE_LUGAR)), null);
ok('los espacios de los lados no cuentan', errorNombreLugar(` ${'a'.repeat(MAX_NOMBRE_LUGAR)} `), null);
ok('41 no', errorNombreLugar('a'.repeat(MAX_NOMBRE_LUGAR + 1)), 'El nombre no puede superar los 40 caracteres');

const lugares = [{ _id: 'g1', nombre: 'Gimnasio' }, { _id: 'c1', nombre: 'Casa' }];
ok('el nombre por id', nombreDeLugar(lugares, 'c1'), 'Casa');
ok('sin lugar', nombreDeLugar(lugares, null), null);
ok('un lugar que ya no está cuenta como sin lugar', nombreDeLugar(lugares, 'x9'), null);
ok('sin lista todavía', nombreDeLugar(undefined, 'c1'), null);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
