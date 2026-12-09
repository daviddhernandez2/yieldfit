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

// ---- Textos (los mismos en la web y en la app) ----

const SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const SEMANA_CORTA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Las partes de un día 'AAAA-MM-DD', leídas en UTC (es un día, no un instante).
const partes = (dia) => {
  const f = new Date(`${dia}T00:00:00Z`);
  return { semana: f.getUTCDay(), numero: f.getUTCDate(), mes: f.getUTCMonth(), anio: f.getUTCFullYear() };
};

// "Jue" y 10: la columna de Próximos.
export const diaCorto = (dia) => {
  const p = partes(dia);
  return { semana: SEMANA_CORTA[p.semana], numero: p.numero };
};

// "Jueves, 10 de diciembre": el título de la hoja o del panel de un día.
export const fechaLarga = (dia) => {
  const p = partes(dia);
  const nombre = SEMANA[p.semana];
  return `${nombre[0].toUpperCase()}${nombre.slice(1)}, ${p.numero} de ${MESES[p.mes]}`;
};

// "el miércoles 9": el botón de mover ("Mover al miércoles 9").
export const diaConSemana = (dia) => {
  const p = partes(dia);
  return `${SEMANA[p.semana]} ${p.numero}`;
};

const unir = (lista) => (lista.length < 2 ? lista.join('') : `${lista.slice(0, -1).join(', ')} y ${lista.at(-1)}`);

// Cuándo toca un plan, corto: "Hoy" o "Jue 10" (el dato del widget Próximo entrenamiento).
export const textoCuando = (dia, hoy) => {
  if (dia === hoy) return 'Hoy';
  const { semana, numero } = diaCorto(dia);
  return `${semana} ${numero}`;
};

// Lo que viene después del próximo: "Después: Pierna B · sáb 12 · Torso A · mar 15" (widget, M y G).
// Sin nada, ''.
export const textoDespues = (planes) => {
  if (planes.length === 0) return '';
  const partes = planes.map((p) => {
    const { semana, numero } = diaCorto(p.fecha);
    return `${p.nombre} · ${semana.toLowerCase()} ${numero}`;
  });
  return `Después: ${partes.join(' · ')}`;
};

// Las fechas que va a crear "repetir", para decirlas antes de crearlas:
//   ['2026-12-10']                               → "El jueves 10 de diciembre."
//   ['2026-12-10', '2026-12-17', '2026-12-24']   → "Los jueves 10, 17 y 24 de diciembre."
//   ['2026-12-15', …, '2027-01-05']              → "Los martes 15, 22 y 29 de diciembre y el 5 de enero."
// Todas caen el mismo día de la semana (son semanas seguidas).
export const fraseDias = (dias) => {
  if (dias.length === 0) return '';
  const semana = SEMANA[partes(dias[0]).semana];
  // Agrupadas por mes, en orden.
  const grupos = [];
  for (const dia of dias) {
    const p = partes(dia);
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.mes === p.mes && ultimo.anio === p.anio) ultimo.numeros.push(p.numero);
    else grupos.push({ mes: p.mes, anio: p.anio, numeros: [p.numero] });
  }
  const texto = (g) => `${unir(g.numeros)} de ${MESES[g.mes]}`;
  if (dias.length === 1) return `El ${semana} ${texto(grupos[0])}.`;
  // "sábado" y "domingo" hacen el plural con -s; los demás no cambian.
  const plural = semana.endsWith('o') ? `${semana}s` : semana;
  const [primero, ...resto] = grupos;
  const siguientes = resto.map((g) => `${g.numeros.length === 1 ? 'el' : 'los'} ${texto(g)}`);
  return `Los ${plural} ${unir([texto(primero), ...siguientes])}.`;
};

// El rango de un año para GET /api/planificados (?desde&hasta): del 1 de enero al 1 de enero
// siguiente, en días. Como rangoDelAnio de calendario.js, pero en texto.
export const rangoPlanesDelAnio = (anio) => ({ desde: `${anio}-01-01`, hasta: `${anio + 1}-01-01` });
