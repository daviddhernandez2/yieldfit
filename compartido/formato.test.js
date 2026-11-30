// Pruebas de compartido/formato.js. Desde la raíz: node compartido/formato.test.js
import assert from 'node:assert/strict';
import { formatConSigno, formatCronometro, formatDuracion, formatFechaRelativa, formatHace, formatKg, formatPorcentaje } from './formato.js';

assert.equal(formatConSigno(3.14), '+3,1');
assert.equal(formatConSigno(-2), '-2');
assert.equal(formatConSigno(0), '0');
assert.equal(formatConSigno(0.04), '0'); // redondea a 0: sin signo
assert.equal(formatConSigno(12.45), '+12,4'); // un decimal (redondeo de toFixed)
assert.equal(formatPorcentaje(3.14), '+3,1%');
assert.equal(formatPorcentaje(-7.25), '-7,3%');

// Fechas relativas, con un "ahora" fijo: martes 24 de noviembre de 2026 a las 12:00.
const ahora = new Date(2026, 10, 24, 12, 0);
assert.equal(formatFechaRelativa(new Date(2026, 10, 24, 8, 5), ahora), 'hoy, 08:05');
assert.equal(formatFechaRelativa(new Date(2026, 10, 23, 18, 15), ahora), 'ayer, 18:15');
assert.equal(formatFechaRelativa(new Date(2026, 10, 20, 18, 15), ahora), 'viernes, 18:15');
assert.equal(formatFechaRelativa(new Date(2026, 10, 12, 18, 15), ahora), '12 nov, 18:15');
assert.equal(formatFechaRelativa(new Date(2025, 10, 12, 18, 15), ahora), '12 nov 2025, 18:15');

assert.equal(formatCronometro(7), '00:07');
assert.equal(formatCronometro(90), '01:30');
assert.equal(formatCronometro(59 * 60 + 59), '59:59');
assert.equal(formatCronometro(3600), '1:00:00');
assert.equal(formatCronometro(5405), '1:30:05');
assert.equal(formatCronometro(10 * 3600 + 1), '10:00:01');
assert.equal(formatCronometro(-3), '00:00');

assert.equal(formatKg(103.33), '103,3');
assert.equal(formatKg(110), '110');
assert.equal(formatKg(129.17), '129,2');

assert.equal(formatDuracion(59), '0 min');
assert.equal(formatDuracion(52 * 60), '52 min');
assert.equal(formatDuracion(65 * 60 + 30), '1h 5 min');
assert.equal(formatDuracion(120 * 60), '2h 0 min');
assert.equal(formatDuracion(undefined), '—'); // sesión importada sin duración (bloque 7b)
assert.equal(formatDuracion(null), '—');

// formatHace (bloque 9d): días de calendario, no horas.
const hoy = new Date(2026, 10, 25, 9, 0);
assert.equal(formatHace(null, hoy), 'aún sin hacer');
assert.equal(formatHace(new Date(2026, 10, 25, 8, 0), hoy), 'hoy');
assert.equal(formatHace(new Date(2026, 10, 24, 23, 30), hoy), 'ayer');
assert.equal(formatHace(new Date(2026, 10, 22), hoy), 'hace 3 días');
assert.equal(formatHace(new Date(2026, 10, 12), hoy), 'hace 13 días');
assert.equal(formatHace(new Date(2026, 10, 11), hoy), 'hace 2 semanas');
assert.equal(formatHace(new Date(2026, 7, 25), hoy), 'hace 3 meses');
assert.equal(formatHace(new Date(2025, 10, 1), hoy), 'hace más de un año');

console.log('formato: todas las pruebas pasan');
