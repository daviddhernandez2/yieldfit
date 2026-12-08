// Pruebas de compartido/grafica.js (bloque 12c). Desde la raíz: node compartido/grafica.test.js
import { areaLineal, dominioFuerza, escalarSerie, escalarTiempo, formatoFechasGrafica, indiceMasCercano, trazoArea, trazoLineal, trazoMonotono } from './grafica.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const serie = [
  { fecha: '2026-01-01', indice: 100 },
  { fecha: '2026-02-01', indice: 110 },
  { fecha: '2026-03-01', indice: 105 },
];
const p = escalarSerie(serie, 200, 104);
ok('x repartidas de 0 al ancho', p.map((q) => q.x), [0, 100, 200]);
// Eje de 98 a 112 (mín − 2, máx + 2) en 100 px útiles, con 4 libres arriba.
ok('el máximo queda a 2 unidades del techo', Math.round(p[1].y * 100) / 100, Math.round((4 + (2 / 14) * 100) * 100) / 100);
ok('el mínimo queda a 2 unidades del suelo', Math.round(p[0].y * 100) / 100, Math.round((4 + (12 / 14) * 100) * 100) / 100);
ok('un punto solo: en el centro', escalarSerie([{ indice: 100 }], 200, 100)[0].x, 100);
ok('serie vacía', escalarSerie([], 200, 100), []);

ok('dos puntos: recta', trazoMonotono([{ x: 0, y: 10 }, { x: 10, y: 0 }]), 'M0 10 L10 0');
const d = trazoMonotono(p);
ok('tres puntos: empieza en el primero y tiene dos curvas', [d.startsWith('M0 '), (d.match(/C/g) ?? []).length], [true, 2]);
ok('termina en el último punto', d.endsWith(`200 ${Math.round(p[2].y * 10) / 10}`), true);
// Monótona: entre dos puntos iguales en y, la curva no se sale (las pendientes son 0).
const plano = trazoMonotono([{ x: 0, y: 50 }, { x: 10, y: 50 }, { x: 20, y: 50 }]);
ok('datos planos: curva plana', plano, 'M0 50 C3.3 50 6.7 50 10 50 C13.3 50 16.7 50 20 50');
ok('el área se cierra por abajo', trazoArea(p, 104).endsWith('L200 104 L0 104 Z'), true);

ok('punto más cercano', [indiceMasCercano(p, 40), indiceMasCercano(p, 60), indiceMasCercano(p, 190)], [0, 1, 2]);
ok('menos de un año: día y mes', formatoFechasGrafica(serie), { day: 'numeric', month: 'short' });
ok('más de un año: mes y año', formatoFechasGrafica([{ fecha: '2024-01-01' }, { fecha: '2026-01-01' }]), { month: 'short', year: 'numeric' });

// Fuerza (13e): eje de tiempo y dominio con más margen abajo.
ok('dominio: 40 % de la amplitud abajo y 25 % arriba', dominioFuerza([100, 110]), [96, 112.5]);
ok('dominio: sin amplitud, una unidad', dominioFuerza([100, 100]), [99.6, 100.25]);
ok('dominio fijo', dominioFuerza([7, 8], [6, 10]), [6, 10]);
const tiempo = escalarTiempo(
  [
    { id: 'a', puntos: [{ fecha: '2026-01-01', valor: 100 }, { fecha: '2026-01-11', valor: 110 }] },
    { id: 'b', puntos: [{ fecha: '2026-01-06', valor: 100 }] },
  ],
  112,
  112,
  { margen: 6 },
);
ok('tiempo: los extremos en el margen', tiempo.series[0].xy.map((q) => q.x), [6, 106]);
ok('tiempo: otra serie, en su fecha (a mitad)', tiempo.series[1].xy[0].x, 56);
// Dominio 96–112,5: 110 está a 2,5 del techo → 6 + 2,5 / 16,5 · 100.
ok('tiempo: y del valor', Math.round(tiempo.series[0].xy[1].y * 100) / 100, Math.round((6 + (2.5 / 16.5) * 100) * 100) / 100);
ok('tiempo: la y de una referencia', Math.round(tiempo.y(112.5)), 6);
ok('tiempo: las fechas de los extremos', [tiempo.t0, tiempo.t1], [Date.parse('2026-01-01'), Date.parse('2026-01-11')]);
ok('tiempo: sin puntos', escalarTiempo([{ id: 'a', puntos: [] }], 100, 100), null);
ok('tiempo: una sola fecha, en el centro', escalarTiempo([{ id: 'a', puntos: [{ fecha: '2026-01-01', valor: 5 }] }], 100, 100).series[0].xy[0].x, 50);
ok('trazo lineal', trazoLineal([{ x: 0, y: 10 }, { x: 5, y: 2.25 }, { x: 10, y: 0 }]), 'M0 10 L5 2.3 L10 0');
ok('área lineal cerrada abajo', areaLineal([{ x: 0, y: 10 }, { x: 10, y: 0 }], 20), 'M0 10 L10 0 L10 20 L0 20 Z');
ok('área de un punto: nada', areaLineal([{ x: 0, y: 10 }], 20), '');

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
