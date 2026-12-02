// Pruebas de compartido/pasos.js (bloque 12c). Desde la raíz: node compartido/pasos.test.js
import { siguientePaso } from './pasos.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const descanso = { paso: 15, min: 0, max: 900 };
ok('+15 s', siguientePaso(90, 1, descanso), 105);
ok('−15 s', siguientePaso(90, -1, descanso), 75);
ok('100 s no cuadra: + va a 105', siguientePaso(100, 1, descanso), 105);
ok('100 s no cuadra: − va a 90', siguientePaso(100, -1, descanso), 90);
ok('no baja de 0', siguientePaso(0, -1, descanso), 0);
ok('no pasa de 900', siguientePaso(900, 1, descanso), 900);
ok('series: de 1 en 1, entre 1 y 20', [siguientePaso(1, -1, { min: 1, max: 20 }), siguientePaso(3, 1, { min: 1, max: 20 })], [1, 4]);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
