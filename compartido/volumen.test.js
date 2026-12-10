// Pruebas de compartido/volumen.js (bloque 13d). Desde la raíz:
//   node compartido/volumen.test.js

import { estadoVolumen, textoEstadoVolumen, formatSeries, fraccionBarra, textoSemanaVolumen, textoFechasSemana, textoLunes, textoAccesibleMusculo, musculosPorZona, PERIODOS_VOLUMEN, MARCAS_ESCALA, diferenciaReferencia, textoEstadoConDiferencia, textoFechasRango, textoMediaRango, textoDias, textoSeriesEjercicio, musculosEntrenados, nombrePerfil, repartoPerfiles, textoPerfilesMusculo, cuentaParaVolumen, sumarAporte, textoAccesibleGrupo, geometriaRadar, repartoPorGrupo, semanasGraficaTonelaje, cambioTonelaje, sentidoTonelaje, textoCambioTonelaje, textoPeriodoAnterior, formatKgTonelaje, textoFrenteAnterior, textoAccesibleTonelaje, resumenTonelajeEjercicio } from './volumen.js';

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
ok('VoiceOver', textoAccesibleMusculo('Pecho', 14), 'Pecho: 14 series efectivas. En la referencia');
ok('VoiceOver por debajo, con lo que falta', textoAccesibleMusculo('Deltoides lateral', 8.5), 'Deltoides lateral: 8,5 series efectivas. Por debajo de la referencia (−1,5)');
ok('VoiceOver con un rango', textoAccesibleMusculo('Glúteo', 21, 4), 'Glúteo: 21 series efectivas de media a la semana. Por encima de la referencia (+1)');
ok('periodos: semana y rangos de hasta un año', PERIODOS_VOLUMEN.map((p) => [p.semanas, p.etiqueta]), [[1, 'Semana'], [4, '1M'], [13, '3M'], [26, '6M'], [52, '1A']]);
ok('marcas de la escala', MARCAS_ESCALA.map((m) => [m.texto, m.posicion]), [['0', 0], ['10', 0.4], ['20', 0.8], ['25+', 1]]);
ok('diferencia: sin series, falta, dentro, en los bordes y sobra', [0, 6, 8.5, 10, 20, 21.5].map(diferenciaReferencia), ['—', '−4', '−1,5', '', '', '+1,5']);
ok('diferencia con decimales de una media', diferenciaReferencia(11.333 - 5), '−3,7');
ok('estado con diferencia', [textoEstadoConDiferencia(7), textoEstadoConDiferencia(14), textoEstadoConDiferencia(0)], ['Por debajo de la referencia (−3)', 'En la referencia', 'Sin series']);
ok('fechas de un rango del mismo año', textoFechasRango('2026-11-09', '2026-12-06'), '9 nov – 6 dic');
ok('fechas de un rango que cruza de año', textoFechasRango('2025-12-08', '2026-12-06'), '8 dic 2025 – 6 dic 2026');
ok('texto de la media', textoMediaRango(4), 'Media semanal de las 4 semanas completas');
ok('días', [textoDias(1), textoDias(3)], ['1 día de entrenamiento', '3 días de entrenamiento']);
ok('series de un ejercicio: semana y rango', [textoSeriesEjercicio(1), textoSeriesEjercicio(3), textoSeriesEjercicio(2.5, 4)], ['1 serie', '3 series', '2,5 series/sem']);

const OPC = [
  { value: 'pecho', label: 'Pecho', zona: 'Pecho' },
  { value: 'dorsal', label: 'Dorsal', zona: 'Espalda' },
  { value: 'espalda-alta', label: 'Espalda alta (trapecio y romboides)', zona: 'Espalda' },
  { value: 'biceps', label: 'Bíceps', zona: 'Brazos' },
];
const P = (alargado, medio = 0) => ({ alargado, medio, acortado: 0, constante: 0, sinClasificar: 0 });
const zonas = musculosPorZona(
  [
    { musculo: 'pecho', series: 14, perfiles: P(10, 4) },
    { musculo: 'dorsal', series: 12.5, perfiles: P(2.5, 10) },
    { musculo: 'espalda-alta', series: 0, perfiles: P(0) },
    { musculo: 'biceps', series: 0, perfiles: P(0) },
  ],
  OPC,
);
ok('por zona, en orden y con el nombre corto', zonas.map((z) => [z.zona, z.filas.map((f) => f.nombre)]), [['Pecho', ['Pecho']], ['Espalda', ['Dorsal', 'Espalda alta']], ['Brazos', ['Bíceps']]]);
ok('total y media por músculo de cada zona', zonas.map((z) => [z.total, z.media]), [[14, 14], [12.5, 6.25], [0, 0]]);
ok('lector: un grupo de varios músculos', textoAccesibleGrupo(zonas[1]), 'Espalda: 12,5 series en 2 músculos, 6,3 de media por músculo. Por debajo de la referencia');
ok('lector: un grupo de un músculo, con un rango', textoAccesibleGrupo(zonas[0], 4), 'Pecho: 14 series de media a la semana en 1 músculo. En la referencia');

const radar = geometriaRadar(zonas, 300, 50);
ok('radar: centro y radio', [radar.centro, radar.radio], [150, 100]);
ok('radar: el primer eje apunta arriba y llega al borde con 25', radar.ejes[0].fin, [150, 50]);
ok('radar: la media en su sitio (14 de 25 → 56 del radio)', radar.ejes[0].punto, [150, 94]);
ok('radar: sin series, en el centro', radar.ejes[2].punto, [150, 150]);
ok('radar: estado del eje por la media', radar.ejes.map((e) => e.estado), ['en', 'bajo', 'sin']);
ok('radar: anclas de los nombres (arriba, derecha, izquierda)', radar.ejes.map((e) => e.etiqueta.ancla), ['middle', 'start', 'end']);
ok('radar: anillos cada 5, con las guías en 10 y 20', radar.anillos.map((a) => [a.valor, a.guia]), [[5, false], [10, true], [15, false], [20, true], [25, false]]);
ok('radar: la banda son dos contornos', radar.banda.split('Z').filter((t) => t.trim()).length, 2);
ok('radar: más de 25 se queda en el borde', geometriaRadar([{ zona: 'A', media: 40, total: 40 }], 300, 50).ejes[0].punto, [150, 50]);

const porGrupo = repartoPorGrupo(zonas, P(12.5, 14));
ok('reparto por grupo: Todos primero y luego cada zona', porGrupo.map((g) => g.grupo), ['Todos', 'Pecho', 'Espalda', 'Brazos']);
ok('reparto por grupo: suma los perfiles de sus músculos', porGrupo[2].filas.map((f) => [f.perfil, f.porcentaje]), [['alargado', 20], ['medio', 80]]);
ok('reparto por grupo: sin series, vacío', porGrupo[3].filas, []);
ok('músculos entrenados', musculosEntrenados([{ series: 1 }, { series: 0 }, { series: 0.5 }]), 2);
ok('nombres de perfil', ['alargado', 'sinClasificar'].map(nombrePerfil), ['Alargado', 'Sin clasificar']);
ok('reparto en %, sin los vacíos y sumando 100', repartoPerfiles({ alargado: 2, medio: 0, acortado: 1, constante: 0, sinClasificar: 0 }).map((f) => [f.perfil, f.porcentaje]), [['alargado', 67], ['acortado', 33]]);
ok('reparto vacío', repartoPerfiles({ alargado: 0 }), []);
ok('texto del reparto de un músculo', textoPerfilesMusculo({ alargado: 7, medio: 0, acortado: 0, constante: 3, sinClasificar: 0 }), '70 % alargado · 30 % constante');

// La regla de qué cuenta, compartida con la sesión en curso (13f).
ok('cuenta una serie con reps', cuentaParaVolumen({ peso: 80, reps: 8 }), true);
ok('no cuenta el calentamiento', cuentaParaVolumen({ peso: 40, reps: 10, tipoSerie: 'calentamiento' }), false);
ok('no cuenta sin reps', cuentaParaVolumen({ peso: 80, reps: 0 }), false);
const musculosPress = [{ musculo: 'pecho', factor: 1 }, { musculo: 'triceps', factor: 0.5 }];
ok('sumarAporte: cada serie suma su factor', sumarAporte({ pecho: 2 }, musculosPress, [{ reps: 8 }, { reps: 8 }]), { pecho: 4, triceps: 1 });
ok('sumarAporte: sin mapa no suma nada', sumarAporte({}, [], [{ reps: 8 }]), {});

// --- Tonelaje por ejercicio (13h) ---
ok('gráfica del tonelaje: 2N semanas, entre 12 y 104', [1, 4, 13, 26, 52].map(semanasGraficaTonelaje), [12, 12, 26, 52, 104]);
ok('cambio en % entero', [cambioTonelaje(86650, 74700), cambioTonelaje(3920, 4100), cambioTonelaje(100, 100), cambioTonelaje(500, 0)], [16, -4, 0, null]);
ok('sentido del cambio', [16, -4, 0, null].map(sentidoTonelaje), ['sube', 'baja', 'igual', 'nuevo']);
ok('texto del cambio, con el signo menos de verdad', [16, -4, 0, null].map(textoCambioTonelaje), ['+16 %', '−4 %', '0 %', 'nuevo']);
ok('con qué se compara', [textoPeriodoAnterior(1), textoPeriodoAnterior(4)], ['la semana anterior', 'las 4 semanas anteriores']);
ok('kg con el punto de los miles, también con 4 cifras', [86650, 8130, 750, 1234567, 99.6].map(formatKgTonelaje), ['86.650', '8.130', '750', '1.234.567', '100']);
ok('la línea bajo el total', [textoFrenteAnterior(74700, 4), textoFrenteAnterior(0, 1)], ['frente a las 4 semanas anteriores (74.700\u00a0kg)', 'sin nada en la semana anterior']);
ok('VoiceOver de una fila', [textoAccesibleTonelaje({ nombre: 'Sentadilla', kg: 22870, anterior: 21176 }, 4), textoAccesibleTonelaje({ nombre: 'Prensa', kg: 10550, anterior: 0 }, 13)],
  ['Sentadilla: 22.870 kg, +8 % frente a las 4 semanas anteriores', 'Prensa: 10.550 kg, nuevo en este periodo']);
ok('hoja: media del periodo y mejor semana (la más reciente si empatan)',
  resumenTonelajeEjercicio({ kg: 900, semanas: [100, 500, 200, 500] }, 2, ['2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30']),
  { media: 450, mejor: 500, lunesMejor: '2026-11-30' });

if (fallos) {
  console.log(`\n${fallos} prueba(s) fallida(s)`);
  process.exit(1);
}
console.log('\nTodas las pruebas pasan');
