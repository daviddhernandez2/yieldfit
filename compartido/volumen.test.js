// Pruebas de compartido/volumen.js (bloque 13d). Desde la raíz:
//   node compartido/volumen.test.js

import { estadoVolumen, textoEstadoVolumen, formatSeries, fraccionBarra, textoSemanaVolumen, textoFechasSemana, textoLunes, textoAccesibleMusculo, musculosPorZona, musculosEntrenados, nombrePerfil, repartoPerfiles, textoPerfilesMusculo } from './volumen.js';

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

if (fallos) {
  console.log(`\n${fallos} prueba(s) fallida(s)`);
  process.exit(1);
}
console.log('\nTodas las pruebas pasan');
