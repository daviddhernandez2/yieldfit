// Pruebas de compartido/fuerza.js (bloque 13e). Desde la raíz:
//   node compartido/fuerza.test.js

import {
  PERIODOS_FUERZA,
  PERIODO_FUERZA_POR_DEFECTO,
  REPS_RECORD,
  ZONAS_INTENSIDAD,
  zonaDeIntensidad,
  base100,
  serieTemporal,
  textoCambio,
  textoKgMes,
  sentidoCambio,
  textoRecord,
  textoFechaCorta,
  textoTeFalta,
  textoAccesibleFuerza,
} from './fuerza.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}${bien ? '' : `\n      real:     ${JSON.stringify(real)}\n      esperado: ${JSON.stringify(esperado)}`}`);
};

ok('periodos de Fuerza, 3M por defecto', [PERIODOS_FUERZA.map((x) => x.etiqueta), PERIODOS_FUERZA.some((x) => x.valor === PERIODO_FUERZA_POR_DEFECTO)], [['1M', '3M', '6M', '1A', 'Total'], true]);
ok('reps de los récords', REPS_RECORD, [1, 3, 5, 8, 10]);
ok('cinco zonas, la última sin techo', [ZONAS_INTENSIDAD.length, ZONAS_INTENSIDAD.at(-1).hasta], [5, null]);
ok('zona de cada %: el borde entra en la de arriba', [0, 59.9, 60, 75, 80, 89.99, 90, 130].map(zonaDeIntensidad), [0, 0, 1, 2, 3, 3, 4, 4]);

const f = (d) => new Date(`2026-0${d}-01T00:00:00Z`);
ok('base 100: el primero vale 100',
  base100([{ fecha: f(1), valor: 80 }, { fecha: f(2), valor: 84 }, { fecha: f(3), valor: 78 }]).map((p) => p.valor), [100, 105, 97.5]);
ok('base 100 conserva las fechas', base100([{ fecha: f(1), valor: 8 }])[0].fecha, f(1));
ok('base 100 sin puntos o empezando en 0', [base100([]), base100(null), base100([{ fecha: f(1), valor: 0 }])], [[], [], []]);
ok('serie temporal: la forma común', serieTemporal({ id: 'press', etiqueta: 'Press banca', unidad: 'kg', puntos: [] }),
  { id: 'press', etiqueta: 'Press banca', unidad: 'kg', puntos: [] });

ok('cambio con signo menos de verdad', [textoCambio(5.63), textoCambio(-1.94), textoCambio(0.02), textoCambio(null)], ['+5,6 %', '−1,9 %', '0,0 %', '—']);
ok('kg al mes', [textoKgMes(1.84), textoKgMes(-0.4), textoKgMes(undefined)], ['+1,8 kg/mes', '−0,4 kg/mes', '—']);
ok('sentido: lo que redondea a 0,0 es igual', [sentidoCambio(1), sentidoCambio(-0.3), sentidoCambio(0.04), sentidoCambio(null)], ['sube', 'baja', 'igual', 'igual']);

const ahora = new Date('2026-12-08T12:00:00Z');
ok('fecha corta: sin año este año, con año otro', [textoFechaCorta('2026-11-12T18:00:00Z', ahora), textoFechaCorta('2025-07-14T18:00:00Z', ahora)], ['12 nov', '14 jul 2025']);
ok('récord: en él (con y sin fecha) o a cuánto', [
  textoRecord({ enRecord: true, distanciaRecord: 0, fechaRecord: null }),
  textoRecord({ enRecord: false, distanciaRecord: 4.2 }),
  textoRecord({ enRecord: false, distanciaRecord: 0.3 }), // redondea a 0: ya se lee como el récord
], ['En su récord', 'A 4 % de su récord', 'En su récord']);
ok('récord con fecha', textoRecord({ enRecord: true, fechaRecord: new Date() }).startsWith('En su récord · '), true);
ok('te falta: kg y %', textoTeFalta({ enRecord: false, actual: 100, record: 104.2, distanciaRecord: 4.03 }), { valor: '4,2 kg', detalle: 'un 4 %' });
ok('te falta: en el récord', textoTeFalta({ enRecord: true, actual: 104, record: 104, distanciaRecord: 0 }), { valor: 'Nada', detalle: 'estás en él' });
ok('texto para el lector', textoAccesibleFuerza({ nombre: 'Press banca', actual: 102.3, cambio: 5.6, enRecord: false, distanciaRecord: 2 }),
  'Press banca: 1RM 102,3 kg, +5,6 % en el periodo. A un 2 % de su récord');

console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
