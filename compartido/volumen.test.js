// Pruebas de compartido/volumen.js (bloque 13d). Desde la raíz:
//   node compartido/volumen.test.js

import { estadoVolumen, textoEstadoVolumen, formatSeries, fraccionBarra, textoSemanaVolumen, textoFechasSemana, textoLunes, textoAccesibleMusculo } from './volumen.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}${bien ? '' : `\n      real:     ${JSON.stringify(real)}\n      esperado: ${JSON.stringify(esperado)}`}`);
};

ok('estado: 0, 9,5, 10, 20, 20,5', [0, 9.5, 10, 20, 20.5].map(estadoVolumen), ['sin', 'bajo', 'en', 'en', 'sobre']);
ok('texto del estado', [textoEstadoVolumen(0), textoEstadoVolumen(14)], ['Sin series', 'En la referencia']);
ok('series con coma y sin ceros', [formatSeries(12.5), formatSeries(14), formatSeries(0)], ['12,5', '14', '0']);
ok('barra: mitad, llena a partir de 25, nunca negativa', [fraccionBarra(12.5), fraccionBarra(30), fraccionBarra(-1)], [0.5, 1, 0]);
ok('semanas en texto', [0, 1, 3].map(textoSemanaVolumen), ['Esta semana', 'La semana pasada', 'Hace 3 semanas']);
ok('fechas del mismo mes', textoFechasSemana('2026-12-07', '2026-12-13'), 'lun 7 – dom 13 dic');
ok('fechas que cruzan de mes', textoFechasSemana('2026-11-30', '2026-12-06'), 'lun 30 nov – dom 6 dic');
ok('lunes para el eje', textoLunes('2026-09-15'), '15 sept');
ok('VoiceOver', textoAccesibleMusculo('Pecho', 14, 2), 'Pecho: 14 series efectivas, 2 días. En la referencia');
ok('VoiceOver con un día', textoAccesibleMusculo('Bíceps', 4.5, 1), 'Bíceps: 4,5 series efectivas, 1 día. Por debajo de la referencia');

if (fallos) {
  console.log(`\n${fallos} prueba(s) fallida(s)`);
  process.exit(1);
}
console.log('\nTodas las pruebas pasan');
