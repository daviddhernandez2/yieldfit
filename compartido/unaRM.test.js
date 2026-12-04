// Pruebas del 1RM estimado (Epley). Desde la raíz: node compartido/unaRM.test.js
import { calcularUnaRM, mejor1RMDeEjercicio, mejor1RMDeSets } from './unaRM.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

ok('Epley: 100 kg × 10 = 133,3', Math.round(calcularUnaRM(100, 10) * 10) / 10, 133.3);
ok('acepta texto (lo que llega de un campo)', calcularUnaRM('80', '5'), calcularUnaRM(80, 5));
ok('sin peso o sin reps: 0', [calcularUnaRM(0, 5), calcularUnaRM(60, 0), calcularUnaRM('', '')], [0, 0, 0]);
ok('mejor serie, con 2 decimales', mejor1RMDeSets([{ peso: 100, reps: 5 }, { peso: 90, reps: 10 }]), 120);
ok('el calentamiento no cuenta (bloque 13, D1)', mejor1RMDeSets([{ peso: 140, reps: 3, tipoSerie: 'calentamiento' }, { peso: 100, reps: 5 }]), 116.67);
ok('solo calentamientos: 0', mejor1RMDeSets([{ peso: 60, reps: 10, tipoSerie: 'calentamiento' }]), 0);
ok('cardio: null (no aplica)', mejor1RMDeEjercicio({ trackingSnapshot: 'tiempo_distancia', sets: [] }), null);
ok('fuerza: el mejor de sus series', mejor1RMDeEjercicio({ trackingSnapshot: '1RM', sets: [{ peso: 60, reps: 3 }] }), 66);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
