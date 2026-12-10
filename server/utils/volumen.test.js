// Pruebas del volumen (utils/volumen.js, bloque 13d). Desde /server:
//   node utils/volumen.test.js
import { calcularVolumen, calcularTonelaje, lunesDeSemana, ventanaDeLectura, SEMANAS_TENDENCIA, desdeEstaSemana, seriesDeEstaSemana } from './volumen.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};
const M = 'Europe/Madrid';
// Miércoles 9 de diciembre de 2026, 12:00 en Madrid: la semana va del lunes 7 al domingo 13.
const ahora = new Date('2026-12-09T11:00:00Z');
const MUSCULOS = ['pecho', 'triceps', 'deltoides-anterior', 'dorsal'];
const PERFILES = ['alargado', 'medio', 'acortado', 'constante'];
const ejercicios = new Map([
  ['press', { nombre: 'Press banca', grupoMuscular: 'Pecho', perfilResistencia: 'alargado', cargaPorLado: false, sumaPesoCorporal: false,
    musculos: [{ musculo: 'pecho', factor: 1 }, { musculo: 'triceps', factor: 0.5 }, { musculo: 'deltoides-anterior', factor: 0.5 }] }],
  ['fondos', { nombre: 'Fondos', grupoMuscular: 'Pecho', cargaPorLado: false, sumaPesoCorporal: true,
    musculos: [{ musculo: 'triceps', factor: 1 }, { musculo: 'pecho', factor: 0.5 }] }],
  ['curl', { nombre: 'Curl mancuernas', grupoMuscular: 'Brazos', cargaPorLado: true, sumaPesoCorporal: false }], // sin detallar
]);
const serie = (peso, reps, tipoSerie) => ({ peso, reps, ...(tipoSerie && { tipoSerie }) });
const ej = (exerciseId, sets, extra = {}) => ({ exerciseId, trackingSnapshot: '1RM', sets, ...extra });
const sesion = (iso, ejs) => ({ fecha: new Date(iso), ejercicios: ejs });

ok('lunes de esta semana y de hace 2', [lunesDeSemana(0, M, ahora), lunesDeSemana(2, M, ahora)], ['2026-12-07', '2026-11-23']);
const v0 = ventanaDeLectura(0, M, ahora);
ok('ventana: 12 semanas con un día de margen', [v0.desde.toISOString().slice(0, 10), v0.hasta.toISOString().slice(0, 10)], ['2026-09-20', '2026-12-15']);

const sesiones = [
  // Esta semana: lunes y miércoles.
  sesion('2026-12-07T17:00:00Z', [ej('press', [serie(40, 10, 'calentamiento'), serie(80, 8), serie(80, 8), serie(80, 0)]), ej('curl', [serie(14, 10), serie(14, 10)])]),
  sesion('2026-12-09T08:00:00Z', [ej('press', [serie(82.5, 6)]), ej('fondos', [serie(10, 8), serie(10, 8)], { sumaPesoCorporalSnapshot: true })]),
  // Domingo 6 a las 23:30 en Madrid (22:30 UTC): es de la semana pasada.
  sesion('2026-12-06T22:30:00Z', [ej('press', [serie(80, 8)])]),
  // Cardio, un ejercicio borrado y uno sin series que cuenten: no suman.
  sesion('2026-12-08T17:00:00Z', [ej('press', [serie(0, 0)], { trackingSnapshot: 'tiempo_distancia' }), ej('borrado', [serie(50, 10)]), ej('press', [serie(60, 10, 'calentamiento')])]),
  // Fuera de las 12 semanas.
  sesion('2026-01-05T17:00:00Z', [ej('press', [serie(80, 8)])]),
];
const v = calcularVolumen({ sesiones, ejercicios, musculos: MUSCULOS, perfiles: PERFILES, zona: M, ahora });
const de = (m) => v.musculos.find((x) => x.musculo === m);
ok('periodo: fechas, sesiones con algo que cuenta y series de verdad', v.periodo, { semanas: 1, inicio: '2026-12-07', fin: '2026-12-13', sesiones: 2, series: 7 });
ok('12 semanas, la última es la que se ve', [v.semanas.length, v.semanas.at(-1), v.semanas[0]], [SEMANAS_TENDENCIA, '2026-12-07', '2026-09-21']);
ok('los 4 músculos, en su orden, también sin series', v.musculos.map((m) => m.musculo), MUSCULOS);
// Pecho: press 3 series × 1 + fondos 2 × 0,5 = 4. Tríceps: press 3 × 0,5 + fondos 2 × 1 = 3,5.
ok('pecho: sin calentamientos ni series sin reps', [de('pecho').series, de('pecho').dias], [4, 2]);
ok('tríceps con los dos factores', de('triceps').series, 3.5);
ok('dorsal sin series', [de('dorsal').series, de('dorsal').dias, de('dorsal').ejercicios], [0, 0, []]);
ok('tendencia: la semana pasada (domingo en Madrid) y esta', de('pecho').tendencia.slice(-2), [1, 4]);
ok('qué suma al pecho, de más a menos', de('pecho').ejercicios, [
  { exerciseId: 'press', nombre: 'Press banca', series: 3, factor: 1, aporte: 3 },
  { exerciseId: 'fondos', nombre: 'Fondos', series: 2, factor: 0.5, aporte: 1 },
]);
ok('sin detallar: por su grupo', v.sinDetallar, [{ grupoMuscular: 'Brazos', series: 2, ejercicios: ['Curl mancuernas'] }]);
// Press (alargado): 3 × (1 + 0,5 + 0,5) = 6. Fondos (sin perfil): 2 × 1,5 = 3.
ok('reparto por perfil de la semana', v.perfiles, { alargado: 6, medio: 0, acortado: 0, constante: 0, sinClasificar: 3 });
ok('reparto por perfil del pecho', de('pecho').perfiles, { alargado: 3, medio: 0, acortado: 0, constante: 0, sinClasificar: 1 });

const hace3 = calcularVolumen({ sesiones, ejercicios, musculos: MUSCULOS, perfiles: PERFILES, zona: M, semana: 1, ahora });
ok('la semana pasada', [hace3.periodo.inicio, hace3.musculos[0].series], ['2026-11-30', 1]);
ok('tonelaje de la semana a la vista (sin peso corporal: solo el lastre)', v.tonelaje.map((f) => [f.exerciseId, f.kg]), [['press', 1775], ['curl', 560], ['fondos', 160]]);
// Con una semana, el anterior es la semana pasada: el press del domingo 6 (640).
ok('semana: el anterior es la semana pasada', [v.tonelaje[0].anterior, v.tonelajeTotal.anterior, v.tonelajeTotal.kg], [640, 640, 2495]);
ok('semana: 12 semanas de gráfica, como la tendencia', [v.tonelajeTotal.semanas.length, v.tonelajeTotal.semanas.at(-1), v.tonelaje[0].semanas.slice(-2)], [12, '2026-12-07', [640, 1775]]);

// Un rango de 4 semanas: las 4 COMPLETAS anteriores (del 9 nov al 6 dic), sin la de hoy.
const masSesiones = [
  ...sesiones,
  sesion('2026-11-10T17:00:00Z', [ej('press', [serie(80, 8), serie(80, 8), serie(80, 8)])]),
  sesion('2026-11-02T17:00:00Z', [ej('press', [serie(80, 8)])]), // fuera del rango (semana del 2 nov)
];
const r4 = calcularVolumen({ sesiones: masSesiones, ejercicios, musculos: MUSCULOS, perfiles: PERFILES, zona: M, semanas: 4, ahora, pesoEn: () => 80 });
const de4 = (m) => r4.musculos.find((x) => x.musculo === m);
ok('rango: del 9 nov al 6 dic, sin esta semana', [r4.periodo.inicio, r4.periodo.fin, r4.periodo.semanas], ['2026-11-09', '2026-12-06', 4]);
// Pecho en el rango: 1 (domingo 6) + 3 (10 nov) = 4 series → media 1 a la semana.
ok('rango: media semanal y sesiones del rango', [de4('pecho').series, r4.periodo.sesiones, r4.periodo.series], [1, 2, 1]);
ok('rango: lo que aporta cada ejercicio, de media', de4('pecho').ejercicios, [{ exerciseId: 'press', nombre: 'Press banca', series: 1, factor: 1, aporte: 1 }]);
ok('rango corto: 12 semanas de tendencia, hasta la pasada', [r4.semanas.length, r4.semanas.at(-1), de4('pecho').tendencia.slice(-5)], [12, '2026-11-30', [1, 3, 0, 0, 1]]);
ok('rango: perfil de media', r4.perfiles.alargado, 2);
// Tonelaje del rango (13h): 4 semanas del 9 nov al 6 dic y las 4 anteriores (del 12 oct al 8 nov).
// Press: 640 (6 dic) + 1920 (10 nov) = 2560 en el periodo; 640 (2 nov) en el anterior.
ok('rango: tonelaje del periodo y del anterior', r4.tonelaje.map(({ exerciseId, kg, anterior }) => ({ exerciseId, kg, anterior })), [{ exerciseId: 'press', kg: 2560, anterior: 640 }]);
ok('rango: 12 semanas de gráfica hasta la pasada, con las del anterior', [r4.tonelaje[0].semanas.length, r4.tonelaje[0].semanas.slice(-5), r4.tonelajeTotal.semanas.at(-1)], [12, [640, 1920, 0, 0, 640], '2026-11-30']);
ok('rango: total y anterior', [r4.tonelajeTotal.kg, r4.tonelajeTotal.anterior], [2560, 640]);
const r52 = calcularVolumen({ sesiones: masSesiones, ejercicios, musculos: MUSCULOS, perfiles: PERFILES, zona: M, semanas: 52, ahora });
ok('rango de un año: 52 semanas de tendencia', [r52.semanas.length, r52.semanas[0], r52.periodo.inicio], [52, '2025-12-08', '2025-12-08']);
// El año anterior va del 9 dic 2024 al 7 dic 2025; la sesión del 5 ene 2026 es del periodo, así que el
// anterior se queda vacío. La gráfica tiene 104 semanas.
ok('rango de un año: 104 semanas de gráfica, de dos años', [r52.tonelajeTotal.semanas.length, r52.tonelajeTotal.semanas[0], r52.tonelajeTotal.anterior], [104, '2024-12-09', 0]);
ok('ventana de un año: lee dos (el anterior)', ventanaDeLectura(0, M, ahora, 52).desde.toISOString().slice(0, 10), '2024-12-08');
ok('ventana de 4 semanas: 12, como antes', ventanaDeLectura(0, M, ahora, 4).desde.toISOString().slice(0, 10), '2026-09-13');

// Personalizado (bloque 20): 2 semanas que acaban hace 3 (las del 9 y el 16 nov). Solo la sesión del
// 10 nov cae dentro: pecho 3 series → media 1,5.
const r2 = calcularVolumen({ sesiones: masSesiones, ejercicios, musculos: MUSCULOS, perfiles: PERFILES, zona: M, semanas: 2, semana: 3, ahora });
ok('tramo del pasado: fechas', [r2.periodo.inicio, r2.periodo.fin, r2.periodo.semanas], ['2026-11-09', '2026-11-22', 2]);
ok('tramo del pasado: media y sesiones', [r2.musculos.find((x) => x.musculo === 'pecho').series, r2.periodo.sesiones], [1.5, 1]);
ok('tramo del pasado: la tendencia acaba en su última semana', r2.semanas.at(-1), '2026-11-16');
ok('ventana del tramo: un día antes y uno después', [ventanaDeLectura(3, M, ahora, 2).desde.toISOString().slice(0, 10), ventanaDeLectura(3, M, ahora, 2).hasta.toISOString().slice(0, 10)], ['2026-08-30', '2026-11-24']);
ok('tramo del pasado: tonelaje frente a las 2 semanas de antes (la del 2 nov)', [r2.tonelajeTotal.kg, r2.tonelajeTotal.anterior, r2.tonelaje[0].anterior], [1920, 640, 640]);
ok('un rango con semana 0 sigue siendo hasta la pasada (clientes de antes)', calcularVolumen({ sesiones: masSesiones, ejercicios, musculos: MUSCULOS, perfiles: PERFILES, zona: M, semanas: 4, semana: 0, ahora }).periodo.fin, '2026-12-06');

// Tonelaje: press 80×8×2 + 82,5×6 = 1775; curl (por lado) 14×2×10×2 = 560; fondos (80 kg + 10) × 8 × 2 = 1440.
const t = calcularTonelaje({ sesiones: sesiones.slice(0, 2), ejercicios, pesoEn: () => 80 });
ok('tonelaje con la convención de carga, de más a menos', t, {
  ejercicios: [
    { exerciseId: 'press', nombre: 'Press banca', kg: 1775, anterior: 0, semanas: [1775] },
    { exerciseId: 'fondos', nombre: 'Fondos', kg: 1440, anterior: 0, semanas: [1440] },
    { exerciseId: 'curl', nombre: 'Curl mancuernas', kg: 560, anterior: 0, semanas: [560] },
  ],
  total: { kg: 3775, anterior: 0 },
});
ok('sin peso corporal registrado, solo el lastre', calcularTonelaje({ sesiones: sesiones.slice(1, 2), ejercicios }).ejercicios.find((f) => f.exerciseId === 'fondos').kg, 160);
// Un ejercicio que solo se hizo en el periodo anterior (curl por lado: 10 × 2 × 10 = 200): suma al
// total anterior pero no tiene fila.
{
  const dos = [sesion('2026-11-30T17:00:00Z', [ej('curl', [serie(10, 10)])]), sesion('2026-12-07T17:00:00Z', [ej('press', [serie(100, 5)])])];
  const semanaDe = (s) => (s === dos[0] ? 0 : 1);
  ok('solo en el anterior: sin fila, en el total', calcularTonelaje({ sesiones: dos, ejercicios, semanaDe, semanas: 2, periodo: 1 }),
    { ejercicios: [{ exerciseId: 'press', nombre: 'Press banca', kg: 500, anterior: 0, semanas: [0, 500] }], total: { kg: 500, anterior: 200 } });
}

// --- Esta semana, para la sesión en curso (13f) ---
ok('desdeEstaSemana: un día antes del lunes', desdeEstaSemana(M, ahora).toISOString(), '2026-12-06T00:00:00.000Z');
{
  const semana = [
    sesion('2026-12-06T23:30:00Z', [ej('press', [serie(80, 8)])]), // domingo en UTC, lunes 7 a las 00:30 en Madrid: cuenta
    sesion('2026-12-06T20:00:00Z', [ej('press', [serie(80, 8)])]), // domingo 6 en Madrid: no
    sesion('2026-12-08T18:00:00Z', [ej('press', [serie(80, 8), serie(40, 10, 'calentamiento')]), ej('fondos', [serie(0, 10), serie(0, 10)])]),
    sesion('2026-12-08T19:00:00Z', [ej('carrera', [serie(0, 0)], { trackingSnapshot: 'tiempo_distancia' })]),
  ];
  ok('seriesDeEstaSemana: con factor, sin calentamiento ni lo de antes del lunes',
    seriesDeEstaSemana({ sesiones: semana, ejercicios, musculos: ['pecho', 'triceps', 'dorsal'], zona: M, ahora }),
    { pecho: 3, triceps: 3, dorsal: 0 });
}

if (fallos) {
  console.log(`\n${fallos} prueba(s) fallida(s)`);
  process.exit(1);
}
console.log('\nTodas las pruebas pasan');
