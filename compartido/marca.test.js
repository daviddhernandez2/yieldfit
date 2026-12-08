// Pruebas de los datos de la marca (bloque 12c). Sin dependencias: desde la raíz,
//   node compartido/marca.test.js

import { ICONO_MARCA, INTRO, LOGOTIPO } from './marca.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

ok('el viewBox es un cuadrado del lado del dibujo', ICONO_MARCA.viewBox, `0 0 ${ICONO_MARCA.lado} ${ICONO_MARCA.lado}`);
ok('la pata tiene 5 puntos (x y)', ICONO_MARCA.pata.puntos.split(' ').length, 10);
ok('el degradado va de 0 a 0,8', ICONO_MARCA.degradado.paradas.map((p) => p.offset), [0, 0.8]);
ok('el verde del isotipo es el de la marca', ICONO_MARCA.trazo.color, '#3ef87e');
ok('el contorno es el token del cristal de la navegación', ICONO_MARCA.contorno.token, 'color-glass-border');
ok('la intro: entra, se va y termina en orden', INTRO.entrada < INTRO.salida && INTRO.salida < INTRO.fin, true);

ok('logotipo: "Yield" en 5 trazos y "FIT" en 3', [LOGOTIPO.letras.yield.length, LOGOTIPO.letras.fit.length], [5, 3]);
ok('logotipo: la proporción de su caja', Math.round(LOGOTIPO.proporcion * 10) / 10, 5.9);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
