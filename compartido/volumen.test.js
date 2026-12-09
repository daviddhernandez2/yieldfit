// Pruebas de compartido/volumen.js (bloque 13d). Desde la raíz:
//   node compartido/volumen.test.js

import { estadoVolumen, textoEstadoVolumen, formatSeries, fraccionBarra, textoSemanaVolumen, textoFechasSemana, textoLunes, textoAccesibleMusculo, musculosPorZona, PERIODOS_VOLUMEN, MARCAS_ESCALA, diferenciaReferencia, textoEstadoConDiferencia, textoFechasRango, textoMediaRango, textoDias, textoSeriesEjercicio, musculosEntrenados, nombrePerfil, repartoPerfiles, textoPerfilesMusculo, cuentaParaVolumen, sumarAporte } from './volumen.js';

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
ok('periodos: semana y rangos de hasta un año', PERIODOS_VOLUMEN.map((p) => [p.semanas, p.etiqueta]), [[1, 'Semana'], [4, '4S'], [13, '3M'], [26, '6M'], [52, '1A']]);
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
  { value: 'pecho', label: 'Pecho', zona: 'Torso' },
  { value: 'espalda-alta', label: 'Espalda alta (trapecio y romboides)', zona: 'Torso' },
  { value: 'biceps', label: 'Bíceps', zona: 'Brazo' },
];
const zonas = musculosPorZona([{ musculo: 'pecho', series: 14 }, { musculo: 'espalda-alta', series: 0 }, { musculo: 'biceps', series: 4 }], OPC);
ok('por zona, en orden y con el nombre corto', zonas.map((z) => [z.zona, z.filas.map((f) => f.nombre)]), [['Torso', ['Pecho', 'Espalda alta']], ['Brazo', ['Bíceps']]]);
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

if (fallos) {
  console.log(`\n${fallos} prueba(s) fallida(s)`);
  process.exit(1);
}
console.log('\nTodas las pruebas pasan');
