// Pruebas de los datos del widget Racha (bloque 12a, paso 5). Desde mobile/:
//   node src/widget/datosWidget.test.js

import { actividadDelLunes, lineaDeTiempo, lunesSiguiente, propsWidget, SEMANAS_WIDGET } from './datosWidget.js';

let fallos = 0;
const ok = (desc, real, esperado) => {
  const bien = JSON.stringify(real) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLO'} ${desc}: ${JSON.stringify(real)}${bien ? '' : '  (esperado ' + JSON.stringify(esperado) + ')'}`);
};

const semanas = (...n) => n.map((sesiones, i) => ({ inicio: `s${i}`, sesiones, segundos: 0 }));
const fecha = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()} ${d.getHours()}:${d.getMinutes()}`;

// --- El lunes siguiente, a las 00:00 locales ---
ok('desde un miércoles por la tarde', fecha(lunesSiguiente(new Date(2026, 11, 2, 18, 30))), '2026-12-7 0:0');
ok('desde un domingo a las 23:59', fecha(lunesSiguiente(new Date(2026, 11, 6, 23, 59))), '2026-12-7 0:0');
ok('desde un lunes por la mañana: el de la semana que viene', fecha(lunesSiguiente(new Date(2026, 11, 7, 9, 0))), '2026-12-14 0:0');

// --- Cómo cambia la racha el lunes si no abres la app ---
const activa = { semanas: semanas(1, 1, 2), racha: { semanas: 3, masDe: false, estado: 'activa' } };
const enRiesgo = { semanas: semanas(1, 1, 0), racha: { semanas: 2, masDe: false, estado: 'enRiesgo' } };
const rota = { semanas: semanas(0, 0, 0), racha: { semanas: 0, masDe: false, estado: 'rota' } };
ok('activa: el lunes sigue, pero en riesgo', actividadDelLunes(activa, 'L').racha, { semanas: 3, masDe: false, estado: 'enRiesgo' });
ok('en riesgo: el lunes se rompe', actividadDelLunes(enRiesgo, 'L').racha, { semanas: 0, masDe: false, estado: 'rota' });
ok('rota: sigue rota', actividadDelLunes(rota, 'L').racha.estado, 'rota');
ok('las semanas avanzan una, con la nueva vacía al final', actividadDelLunes(activa, 'L').semanas.map((s) => [s.inicio, s.sesiones]), [['s1', 1], ['s2', 2], ['L', 0]]);
ok('"más de" se conserva si sigue', actividadDelLunes({ ...activa, racha: { semanas: 104, masDe: true, estado: 'activa' } }, 'L').racha.masDe, true);

// --- Lo que recibe el widget ---
const muchas = { semanas: semanas(...Array(32).fill(0).map((_, i) => i % 3)), racha: { semanas: 1, masDe: false, estado: 'activa' } };
const p = propsWidget(muchas);
ok('solo las últimas semanas, como sí/no', [p.semanas.length, p.semanas.at(-1)], [SEMANAS_WIDGET, true]);
ok('textos de la web (compartido/) para cada tamaño', [p.pequeno.cifra, p.pequeno.pie, p.mediano.unidad], ['1', 'semana seguida', 'semana seguida']);
ok('en riesgo: el aviso de la web', propsWidget(enRiesgo).mediano.dato, 'Entrena esta semana');
ok('rota: sin cifra', [propsWidget(rota).pequeno.cifra, propsWidget(rota).pequeno.pie], [undefined, 'Empieza una racha nueva']);
const tieneNull = (v) => v === null || (typeof v === 'object' && Object.values(v).some(tieneNull));
ok('ningún null (iOS no los guarda en el App Group)', [activa, enRiesgo, rota].map((a) => tieneNull(propsWidget(a))), [false, false, false]);
ok('sin sesión: pide iniciarla', propsWidget(null), { conSesion: false });

// --- Línea de tiempo: ahora y el lunes ---
const ahora = new Date(2026, 11, 2, 18, 30);
const linea = lineaDeTiempo(activa, ahora);
ok('dos entradas: ahora y el lunes a las 00:00', linea.map((e) => fecha(e.date)), ['2026-12-2 18:30', '2026-12-7 0:0']);
ok('la del lunes ya en riesgo, con la semana nueva vacía', [linea[1].props.estado, linea[1].props.semanas.at(-1)], ['enRiesgo', false]);
ok('sin sesión: una sola entrada', lineaDeTiempo(null, ahora).length, 1);

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`);
if (fallos > 0) process.exitCode = 1;
