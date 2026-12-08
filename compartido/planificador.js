// Planificador del Calendario (bloque 8c): reglas comunes a la API, la web y la app. Puro, sin
// dependencias: pruebas en planificador.test.js.
//
// Un plan es { _id, fecha: 'AAAA-MM-DD', workoutId, nombre, nota? }. La fecha es un DÍA del
// calendario del usuario, no un instante: el servidor lo guarda a las 00:00 UTC (como el peso
// corporal) y lo devuelve como texto, así que "el jueves 10" es el jueves 10 en cualquier zona.

// "Repetir cada semana durante N semanas" (decisión de David): de 2 a 12; 4 al encenderlo. Con 1
// es un día suelto, así que la API acepta de 1 a 12.
export const SEMANAS_REPETIR = { min: 2, max: 12, porDefecto: 4 };

// Como mucho, planes de hoy en adelante por usuario: la colección no crece sin límite (0015). Son
// casi cuatro años a un entreno por semana; con repetir, 12 por vez.
export const MAX_PLANES_FUTUROS = 200;

// La nota de un plan: una línea ("Subir sentadilla a 105").
export const MAX_NOTA_PLAN = 120;

const MS_DIA = 24 * 60 * 60 * 1000;

// "2026-12-10" + n días → "2026-12-17". En UTC, para que el cambio de hora no mueva el día.
export const sumarDias = (dia, n) => new Date(Date.parse(`${dia}T00:00:00Z`) + n * MS_DIA).toISOString().slice(0, 10);

// Los días de "repetir cada semana": el elegido y los mismos días de la semana siguientes.
// diasRepetidos('2026-12-10', 4) → ['2026-12-10', '2026-12-17', '2026-12-24', '2026-12-31'].
export const diasRepetidos = (dia, semanas = 1) => Array.from({ length: semanas }, (_, i) => sumarDias(dia, i * 7));

// El estado de un plan, con las sesiones de su día (las de GET /api/sessions/days, que traen su
// workoutId) y el día de hoy del usuario ('AAAA-MM-DD', en su zona):
//   - 'hecho': ese día hay una sesión de esa rutina (decisión de David). Empezar desde el plan
//     crea justo esa sesión, así que también cuenta.
//   - 'planificado': todavía no ha llegado (o es hoy y aún no se ha hecho).
//   - 'nohecho': su día ya pasó sin esa sesión. Se pinta en gris, nunca en rojo: no es perder.
export const estadoPlan = (plan, sesionesDelDia = [], hoy) => {
  if (sesionesDelDia.some((s) => s.workoutId && String(s.workoutId) === String(plan.workoutId))) return 'hecho';
  return plan.fecha >= hoy ? 'planificado' : 'nohecho';
};

// El estado de un día del mes, para su círculo (móvil) o su celda (escritorio). Con sesiones, hecho
// (verde, como siempre), aunque el plan fuera de otra rutina; si no, planificado si queda algo por
// hacer, y no hecho si todo lo planificado se quedó sin hacer. Sin nada, null.
export const estadoDia = (sesiones = [], planes = [], hoy) => {
  if (sesiones.length > 0) return 'hecho';
  const estados = planes.map((p) => estadoPlan(p, sesiones, hoy));
  if (estados.includes('planificado')) return 'planificado';
  if (estados.includes('nohecho')) return 'nohecho';
  return null;
};

// Próximos: los planes de hoy en adelante que no están hechos, por fecha (y en el orden en que
// llegaron dentro de un día). `sesionesPorDia`: { 'AAAA-MM-DD': [sesiones] }, para saber si lo de
// hoy ya se hizo.
export const proximos = (planes, sesionesPorDia, hoy, n = 3) =>
  planes
    .filter((p) => p.fecha >= hoy && estadoPlan(p, sesionesPorDia[p.fecha], hoy) === 'planificado')
    .sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0))
    .slice(0, n);
