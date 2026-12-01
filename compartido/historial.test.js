// Pruebas de compartido/historial.js (bloque 12c). Desde la raíz: node compartido/historial.test.js
// Se fuerza la zona de Madrid para que las fechas no dependan del ordenador.
process.env.TZ = 'Europe/Madrid';

const { formatFechaSesion, pesoTotal, totalSeries } = await import('./historial.js');

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const fecha = '2026-11-30T17:34:00.000Z'; // 18:34 en Madrid
ok('lista: mes corto y hora', formatFechaSesion(fecha), 'lunes, 30 de nov de 2026 · 18:34');
ok('detalle: mes largo', formatFechaSesion(fecha, { mesLargo: true }), 'lunes, 30 de noviembre de 2026 · 18:34');

const sesion = {
  ejercicios: [
    { sets: [{ peso: 100, reps: 5 }, { peso: 100, reps: 3 }] },
    { sets: [{ peso: 20, reps: 10 }, { peso: null, reps: 8 }, { peso: 10 }] },
  ],
};
ok('peso total: peso × reps, sin peso o sin reps cuenta 0', pesoTotal(sesion), 1000);
ok('series: todas las de todos los ejercicios', totalSeries(sesion), 5);
ok('sesión sin ejercicios', [pesoTotal({ ejercicios: [] }), totalSeries({ ejercicios: [] })], [0, 0]);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
