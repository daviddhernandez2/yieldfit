// Pruebas de seriesAnteriores (utils/seriesAnteriores.js). Sin dependencias: desde /server,
//   node utils/seriesAnteriores.test.js

import { seriesAnteriores } from './seriesAnteriores.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const fecha = new Date('2026-12-08T18:00:00Z');
const [cal, normal] = seriesAnteriores([
  { numeroSerie: 1, peso: 40, reps: 10, tipoSerie: 'calentamiento', completadaEn: fecha, _id: 'x' },
  { numeroSerie: 2, peso: 100, reps: 8, rpe: 8, esPR: true, completadaEn: fecha },
]);
ok('el calentamiento lleva su tipo', cal.tipoSerie, 'calentamiento');
ok('la normal no lleva tipoSerie', 'tipoSerie' in normal, false);
ok('peso, reps y rpe se mantienen', [normal.peso, normal.reps, normal.rpe], [100, 8, 8]);
ok('ni la hora, ni el récord, ni el _id', ['completadaEn' in cal, 'esPR' in normal, '_id' in cal], [false, false, false]);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
