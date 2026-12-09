// Pruebas de las estadísticas de fuerza (utils/fuerza.js, bloque 13e). Desde /server:
//   node utils/fuerza.test.js
import {
  tendencia,
  actualDe,
  calcularListaFuerza,
  calcularDetalleFuerza,
  recordsPorReps,
  distribucionIntensidad,
  esfuerzoPorSesion,
  PUNTOS_LISTA,
  mejoresPorReps,
  ultimos1RM,
} from './fuerza.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};
const dia = (n) => new Date(Date.UTC(2026, 0, 1) + n * 24 * 60 * 60 * 1000); // día n desde el 1 de enero
const p = (n, valor) => ({ fecha: dia(n), valor });

// --- Tendencia ---
ok('sin puntos o con uno, no hay tendencia', [tendencia([]), tendencia([p(0, 100)])], [null, null]);
ok('todos el mismo día, tampoco', tendencia([p(3, 100), p(3, 110)]), null);
// Sube 1 kg cada 10 días: 3,044 kg al mes; de 100 a 106 en 60 días es un 6 %.
const recta = [0, 10, 20, 30, 40, 50, 60].map((n) => p(n, 100 + n / 10));
const t = tendencia(recta);
ok('una recta perfecta: kg al mes y % del periodo', [t.kgMes, t.porcentaje], [3.04, 6]);
ok('y sus dos extremos, para dibujarla', t.recta.map((x) => [x.fecha.toISOString().slice(5, 10), x.valor]), [['01-01', 100], ['03-02', 106]]);
// Un día malo en medio (descarga) apenas mueve la recta; el primer día contra el último sí lo notaría.
const conDescarga = recta.map((x, i) => (i === 3 ? { ...x, valor: 90 } : x));
ok('una descarga en medio no cambia la pendiente', tendencia(conDescarga).kgMes, 3.04);
ok('bajando: negativa', [tendencia([p(0, 100), p(30, 98)]).kgMes, tendencia([p(0, 100), p(30, 98)]).porcentaje], [-2.03, -2]);

// --- 1RM actual: el mejor de las 3 últimas ---
ok('actual: el mejor de las 3 últimas', actualDe([p(0, 120), p(1, 100), p(2, 104), p(3, 95)]), 104);
ok('actual con menos de 3', actualDe([p(0, 80)]), 80);
ok('actual sin puntos', actualDe([]), null);

// --- Lista ---
const ej = (exerciseId, mejor1RM, sets, extra = {}) => ({ exerciseId, mejor1RM, sets, ...extra });
const sesion = (n, ejs) => ({ fecha: dia(n), ejercicios: ejs });
const sesiones = [
  sesion(0, [ej('press', 100), ej('remo', 80)]),
  sesion(7, [ej('press', 102), ej('cardio', null)]),
  sesion(14, [ej('press', 95), ej('press', 104)]), // dos veces en la sesión: cuenta el mejor
  sesion(21, [ej('press', 103), ej('borrado', 50), ej('sinPeso', 0)]),
];
const ejercicios = [
  { _id: 'remo', nombre: 'Remo con barra', presetId: 'remo-barra', grupoMuscular: 'Espalda', record1RM: 85 },
  { _id: 'press', nombre: 'Press banca', presetId: 'press-banca', grupoMuscular: 'Pecho', record1RM: 104 },
  { _id: 'sinPeso', nombre: 'Plancha con disco', record1RM: null },
  { _id: 'nuevo', nombre: 'Sin sesiones en el periodo', record1RM: 70 },
];
const lista = calcularListaFuerza({ sesiones, ejercicios, fechasRecord: new Map([['press', dia(14)]]) });
ok('solo los que tienen 1RM en el periodo, los más entrenados primero', lista.map((e) => [e.exerciseId, e.sesiones]), [['press', 4], ['remo', 1]]);
const press = lista[0];
ok('press: actual (mejor de las 3 últimas), récord y en récord', [press.actual, press.record, press.enRecord, press.distanciaRecord], [104, 104, true, 0]);
ok('press: fecha del récord y datos del ejercicio', [press.fechaRecord.toISOString().slice(0, 10), press.presetId, press.grupoMuscular], ['2026-01-15', 'press-banca', 'Pecho']);
ok('press: puntos de la serie (uno por sesión)', press.puntos.map((x) => x.valor), [100, 102, 104, 103]);
const remo = lista[1];
ok('remo: una sola sesión, sin tendencia y a 5,9 % del récord', [remo.kgMes, remo.cambio, remo.distanciaRecord, remo.enRecord], [null, null, 5.9, false]);
// Sin récord guardado todavía, la marca es la mejor del periodo.
ok('sin record1RM, el mejor del periodo', calcularListaFuerza({ sesiones, ejercicios: [{ _id: 'remo', nombre: 'Remo', record1RM: null }] })[0].record, 80);
ok('a igual número de sesiones, por nombre', calcularListaFuerza({
  sesiones: [sesion(0, [ej('b', 50), ej('a', 60)])],
  ejercicios: [{ _id: 'b', nombre: 'Zancada' }, { _id: 'a', nombre: 'Abdominal con peso' }],
}).map((e) => e.nombre), ['Abdominal con peso', 'Zancada']);
const muchas = Array.from({ length: 200 }, (_, i) => sesion(i, [ej('press', 100 + i / 10)]));
const listaLarga = calcularListaFuerza({ sesiones: muchas, ejercicios: [ejercicios[1]] })[0];
ok(`la serie de la lista se reduce a ${PUNTOS_LISTA} puntos, con el primero y el último`,
  [listaLarga.puntos.length, listaLarga.puntos[0].valor, listaLarga.puntos.at(-1).valor, listaLarga.sesiones], [PUNTOS_LISTA, 100, 119.9, 200]);

// --- Detalle: récords por reps, intensidad y esfuerzo ---
const s = (peso, reps, extra = {}) => ({ peso, reps, ...extra });
const historial = [
  // Antes del periodo: marca un 1RM de 120 (100 × 6 reps).
  sesion(0, [ej('press', 120, [s(60, 10, { tipoSerie: 'calentamiento' }), s(100, 6, { rpe: 8 }), s(100, 6, { rpe: 9 })])]),
  // En el periodo (desde el día 10).
  sesion(10, [ej('press', 116.67, [s(100, 5, { rpe: 7 }), s(90, 8), s(110, 1, { rpe: 9.5 })])]),
  sesion(20, [ej('press', 125, [s(60, 12, { tipoSerie: 'calentamiento' }), s(75, 20), s(105, 3, { rpe: 8 })]), ej('press', 0, [s(0, 10)])]),
];
const sinPeso = () => null;
ok('récords por reps (todo el historial; sin calentamientos)', recordsPorReps(historial, 'press', sinPeso).map((r) => [r.reps, r.peso, r.fecha?.toISOString().slice(5, 10) ?? null]),
  [[1, 110, '01-11'], [3, 105, '01-21'], [5, 100, '01-01'], [8, 90, '01-11'], [10, 75, '01-21']]);
ok('con un empate, la primera vez', recordsPorReps([sesion(0, [ej('x', 1, [s(50, 5)])]), sesion(5, [ej('x', 1, [s(50, 5)])])], 'x', sinPeso)[2].fecha.toISOString().slice(5, 10), '01-01');
ok('sin series de 10 reps, peso y fecha null', recordsPorReps([sesion(0, [ej('x', 1, [s(50, 5)])])], 'x', sinPeso)[4], { reps: 10, peso: null, fecha: null });

// Intensidad del periodo (desde el día 10). El día 10 el mejor 1RM es 120 (el de antes); el día 20, 125.
//   día 10: 100/120 = 83 % (80–90), 90/120 = 75 % (70–80), 110/120 = 92 % (≥ 90)
//   día 20: 75/125 = 60 % (60–70), 105/125 = 84 % (80–90); la serie de 0 kg no cuenta
const int = distribucionIntensidad(historial, 'press', dia(10), sinPeso);
ok('intensidad: series por zona', [int.series, int.zonas.map((z) => z.series)], [5, [0, 1, 1, 2, 1]]);
ok('intensidad: % de las series', int.zonas.map((z) => z.porcentaje), [0, 20, 20, 40, 20]);
ok('intensidad sin series', distribucionIntensidad([], 'press', null, sinPeso).zonas.map((z) => z.porcentaje), [0, 0, 0, 0, 0]);

ok('esfuerzo: la media del RPE de cada sesión (sin las que no tienen)', esfuerzoPorSesion(historial, 'press', sinPeso).map((x) => x.valor), [8.5, 8.3, 8]);

// Dominadas: la carga es el peso corporal más el lastre (D3); sin registro de peso no cuentan.
const dominadas = [sesion(0, [ej('dom', 93.33, [s(0, 10), s(10, 5)], { sumaPesoCorporalSnapshot: true })])];
ok('dominadas: carga = peso corporal + lastre', recordsPorReps(dominadas, 'dom', () => 80).map((r) => r.peso), [90, 90, 90, 80, 80]);
ok('dominadas sin peso registrado: no cuentan', recordsPorReps(dominadas, 'dom', sinPeso).map((r) => r.peso), [null, null, null, null, null]);

const detalle = calcularDetalleFuerza({
  sesiones: historial,
  ejercicio: { _id: 'press', nombre: 'Press banca', record1RM: 125 },
  desde: dia(10),
  fechaRecord: dia(20),
  pesoEn: (fecha) => (fecha < dia(15) ? 80 : 78),
});
ok('detalle: solo los puntos del periodo', detalle.puntos.map((x) => x.valor), [116.67, 125]);
ok('detalle: actual, récord y en récord', [detalle.actual, detalle.record, detalle.enRecord], [125, 125, true]);
ok('detalle: la recta de la tendencia', detalle.recta.map((x) => x.valor), [116.67, 125]);
ok('detalle: la intensidad usa el historial de antes', detalle.intensidad.series, 5);
ok('detalle: fuerza relativa con el peso de cada día', detalle.relativa.map((x) => x.valor), [1.46, 1.6]);
ok('detalle: sin peso registrado, sin fuerza relativa',
  calcularDetalleFuerza({ sesiones: historial, ejercicio: { _id: 'press', nombre: 'Press' } }).relativa, null);
ok('detalle: sin sesiones en el periodo, null',
  calcularDetalleFuerza({ sesiones: historial, ejercicio: { _id: 'press', nombre: 'Press' }, desde: dia(30) }), null);

// Filtro de lugar (bloque 19): solo la sesión del día 20 es "en casa". El periodo y sus gráficas
// solo la ven a ella; los récords por reps y la referencia de la intensidad siguen siendo de todas.
{
  const enCasa = (sesion) => sesion.fecha.getTime() === dia(20).getTime();
  const enLugar = calcularDetalleFuerza({ sesiones: historial, ejercicio: { _id: 'press', nombre: 'Press', record1RM: 125 }, desde: dia(10), cuenta: enCasa });
  ok('lugar: solo los puntos de sus sesiones', enLugar.puntos.map((x) => x.valor), [125]);
  ok('lugar: el récord sigue siendo el de todos los sitios', enLugar.record, 125);
  ok('lugar: los récords por reps, de todas las sesiones', enLugar.recordsPorReps.map((r) => r.peso), detalle.recordsPorReps.map((r) => r.peso));
  ok('lugar: la intensidad cuenta solo sus series (el día 20: 2)', enLugar.intensidad.series, 2);
  ok('lugar sin sesiones en el periodo: null',
    calcularDetalleFuerza({ sesiones: historial, ejercicio: { _id: 'press', nombre: 'Press' }, cuenta: () => false }), null);
}

// Personalizado (bloque 20): un periodo con final. Del día 5 al 15 solo entra la sesión del día 10;
// la intensidad la mide contra el mejor de antes (120) y no mira lo posterior.
{
  const tramo = calcularDetalleFuerza({ sesiones: historial, ejercicio: { _id: 'press', nombre: 'Press', record1RM: 125 }, desde: dia(5), hasta: dia(15) });
  ok('hasta: solo los puntos del tramo', tramo.puntos.map((x) => x.valor), [116.67]);
  ok('hasta: la intensidad, solo las series del tramo (3)', tramo.intensidad.series, 3);
  ok('hasta: los récords por reps, de todo el historial', tramo.recordsPorReps.map((r) => r.peso), detalle.recordsPorReps.map((r) => r.peso));
  ok('hasta: sin sesiones en el tramo, null',
    calcularDetalleFuerza({ sesiones: historial, ejercicio: { _id: 'press', nombre: 'Press' }, desde: dia(1), hasta: dia(5) }), null);
  ok('intensidad con hasta (día 15): las 3 series del día 10', distribucionIntensidad(historial, 'press', dia(10), sinPeso, () => true, dia(15)).series, 3);
}

// --- Panel de la sesión en curso (13f) ---
{
  const h = [
    sesion(0, [ej('press', 100, [s(80, 8), s(90, 3), s(40, 10, { tipoSerie: 'calentamiento' })])]),
    sesion(7, [ej('press', 0, [s(0, 12)])]), // sin peso: no es marca ni punto de la tendencia
    sesion(14, [ej('press', 104, [s(85, 6)]), ej('remo', 90, [s(70, 8)])]),
    sesion(21, [ej('dominadas', 95, [s(10, 5)], { sumaPesoCorporalSnapshot: true })]),
  ];
  const m = mejoresPorReps(h, 'press', () => null, 10);
  ok('mejoresPorReps: con al menos N reps, el mayor peso', m, [90, 90, 90, 85, 85, 85, 80, 80, null, null]);
  ok('mejoresPorReps: el calentamiento no cuenta', m[9], null);
  ok('mejoresPorReps: con más reps que el máximo, cuenta en el último', mejoresPorReps([sesion(0, [ej('press', 90, [s(50, 25)])])], 'press', () => null, 3), [50, 50, 50]);
  ok('mejoresPorReps: suma el peso corporal de ese día', mejoresPorReps(h, 'dominadas', () => 80, 5), [90, 90, 90, 90, 90]);
  ok('mejoresPorReps: sin peso corporal registrado no cuenta', mejoresPorReps(h, 'dominadas', () => null, 2), [null, null]);
  ok('ultimos1RM: solo las sesiones con 1RM, de la más antigua a la más reciente', ultimos1RM(h, 'press').map((p) => p.valor), [100, 104]);
  ok('ultimos1RM: como mucho n', ultimos1RM(h, 'press', 1).map((p) => p.valor), [104]);
}

console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
