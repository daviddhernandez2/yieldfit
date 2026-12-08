// Pruebas de conservarCalentamientos (bloque 13c-bis). Desde /server:
//   node utils/calentamientosRutina.test.js

import { conservarCalentamientos } from './calentamientosRutina.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const guardados = [
  { exerciseId: 'a', numSeries: 3, descansoSegundos: 90, numCalentamientos: 2, descansoCalentamientoSegundos: 45 },
  { exerciseId: 'b', numSeries: 3, descansoSegundos: 90, numCalentamientos: 0, descansoCalentamientoSegundos: 60 },
  { exerciseId: 'a', numSeries: 2, descansoSegundos: 60, numCalentamientos: 1, descansoCalentamientoSegundos: 30 },
];

ok('sin los campos (Lite), se copian del mismo ejercicio',
  conservarCalentamientos([{ exerciseId: 'b', numSeries: 4 }, { exerciseId: 'a', numSeries: 5 }], guardados),
  [{ exerciseId: 'b', numSeries: 4, numCalentamientos: 0, descansoCalentamientoSegundos: 60 },
    { exerciseId: 'a', numSeries: 5, numCalentamientos: 2, descansoCalentamientoSegundos: 45 }]);

ok('un ejercicio repetido se empareja por orden de aparición',
  conservarCalentamientos([{ exerciseId: 'a' }, { exerciseId: 'a' }], guardados).map((e) => e.numCalentamientos),
  [2, 1]);

ok('con los campos, manda la petición (también 0)',
  conservarCalentamientos([{ exerciseId: 'a', numCalentamientos: 0 }], guardados),
  [{ exerciseId: 'a', numCalentamientos: 0 }]);

ok('un ejercicio nuevo se queda sin ellos (el modelo pone 0 y 60 s)',
  conservarCalentamientos([{ exerciseId: 'c', numSeries: 3 }], guardados),
  [{ exerciseId: 'c', numSeries: 3 }]);

ok('una rutina de antes del 13c-bis (sin los campos guardados) no añade nada',
  conservarCalentamientos([{ exerciseId: 'a' }], [{ exerciseId: 'a', numSeries: 3 }]),
  [{ exerciseId: 'a' }]);

ok('ids de Mongoose (objetos) se comparan como texto',
  conservarCalentamientos([{ exerciseId: 'a' }], [{ exerciseId: { toString: () => 'a' }, numCalentamientos: 3, descansoCalentamientoSegundos: 60 }])[0].numCalentamientos,
  3);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
