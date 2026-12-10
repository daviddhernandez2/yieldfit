// Pruebas del texto del aviso de conexión (bloque 14). Desde mobile/:  node src/api/conexion.test.js

import { textoDatosDe } from './conexion.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const ahora = new Date(2026, 11, 10, 18, 0).getTime();
ok('de hoy: la hora con dos cifras', textoDatosDe(new Date(2026, 11, 10, 9, 5).getTime(), ahora), 'datos de las 09:05');
ok('de otro día: el día y el mes', textoDatosDe(new Date(2026, 11, 9, 23, 59).getTime(), ahora), 'datos del 9/12');
ok('sin hora: null', textoDatosDe(null, ahora), null);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
