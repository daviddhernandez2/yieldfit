// Estadísticas de fuerza (bloque 13e): lo que necesitan a la vez el servidor, la web y la app.
// Las cuentas sobre el historial están en server/utils/fuerza.js; aquí quedan las constantes, la
// base 100 y los textos. Funciones puras: prueba en fuerza.test.js.

import { formatKg } from './formato.js';

// Periodos de la sección (decisión de David, 2026-12-08). No son los de los grupos (1S … 10A): con una
// semana no hay tendencia y entre 1M y 1A faltaba lo que dura un bloque de entrenamiento. La fecha
// de inicio la calcula el cliente con su reloj (compartido/rangos.js → desdeDeRango).
export const PERIODOS_FUERZA = [
  { valor: '1M', etiqueta: '1M', titulo: '1 mes' },
  { valor: '3M', etiqueta: '3M', titulo: '3 meses' },
  { valor: '6M', etiqueta: '6M', titulo: '6 meses' },
  { valor: '1A', etiqueta: '1A', titulo: '1 año' },
  { valor: 'TOTAL', etiqueta: 'Total', titulo: 'todo el historial' },
];
export const PERIODO_FUERZA_POR_DEFECTO = '3M';

// Repeticiones de la tarjeta "Récords por repeticiones": el mayor peso levantado con al menos
// esas reps.
export const REPS_RECORD = [1, 3, 5, 8, 10];

// Panel de datos de la sesión en curso (13f): la mejor marca se manda para cada número de reps de
// 1 a MAX_REPS_PANEL (con más, se usa la de MAX_REPS_PANEL), y la tendencia, con el 1RM de las
// últimas SESIONES_TENDENCIA_PANEL sesiones.
export const MAX_REPS_PANEL = 20;
export const SESIONES_TENDENCIA_PANEL = 8;

// Zonas de intensidad, en % del mejor 1RM que tenías ese día. `hasta` no entra en la zona
// (70 % es de la zona 70–80); la última no tiene techo.
export const ZONAS_INTENSIDAD = [
  { desde: 0, hasta: 60, etiqueta: '< 60 %' },
  { desde: 60, hasta: 70, etiqueta: '60–70 %' },
  { desde: 70, hasta: 80, etiqueta: '70–80 %' },
  { desde: 80, hasta: 90, etiqueta: '80–90 %' },
  { desde: 90, hasta: null, etiqueta: '≥ 90 %' },
];

// Posición en ZONAS_INTENSIDAD de una serie al `porcentaje` % de su 1RM.
export const zonaDeIntensidad = (porcentaje) =>
  ZONAS_INTENSIDAD.findIndex((z) => porcentaje >= z.desde && (z.hasta === null || porcentaje < z.hasta));

// El 1RM "actual" de un ejercicio es el mejor de sus últimas sesiones, y no el de la última: así
// una semana de descarga no parece una caída.
export const SESIONES_1RM_ACTUAL = 3;

// Cuántos ejercicios se comparan a la vez en base 100 (colores chart-series-1..4).
export const MAX_COMPARAR = 4;

// La forma común de una serie temporal (13e): la usan el 1RM, el esfuerzo, la fuerza relativa y la
// comparación, y vale para el volumen o el peso si algún día se comparan también.
// puntos: [{ fecha, valor }] de más antiguo a más reciente.
export const serieTemporal = ({ id, etiqueta, unidad, puntos }) => ({ id, etiqueta, unidad, puntos });

// Base 100, como al comparar valores en bolsa: el primer punto vale 100 y cada uno, su valor /
// primero × 100. Así se comparan cosas de escala distinta (100 kg de press y 140 de sentadilla, o
// el 1RM y el RPE) por lo que han cambiado. Sin puntos, o si el primero es 0 (no se puede dividir),
// una lista vacía.
export const base100 = (puntos) => {
  if (!puntos?.length || !(puntos[0].valor > 0)) return [];
  const primero = puntos[0].valor;
  return puntos.map((p) => ({ fecha: p.fecha, valor: Math.round((p.valor / primero) * 10000) / 100 }));
};

const DIA_MS = 24 * 60 * 60 * 1000;
// Días de un mes medio (365,25 / 12): la tendencia se da en kg al mes.
const DIAS_MES = 30.44;
const redondear = (n, decimales = 2) => {
  const f = 10 ** decimales;
  return Math.round(n * f) / f;
};

// Tendencia de una serie [{ fecha, valor }] (de más antigua a más reciente): la recta que mejor
// se ajusta a TODOS los puntos (mínimos cuadrados), y no el primer día contra el último, que
// depende de un solo día bueno o malo.
//   - kgMes: la pendiente de la recta, en kg al mes.
//   - porcentaje: cuánto sube la recta entre el primer y el último día, en % de donde empieza.
//   - recta: sus dos extremos, [{ fecha, valor }] del primer y el último día (la línea discontinua
//     de la gráfica; se calcula aquí, con todos los puntos, y no en el cliente con los reducidos).
// null con menos de dos días distintos: con un solo día no hay recta.
export const tendencia = (puntos) => {
  if (!puntos || puntos.length < 2) return null;
  const t0 = new Date(puntos[0].fecha).getTime();
  const xs = puntos.map((p) => (new Date(p.fecha).getTime() - t0) / DIA_MS);
  const ys = puntos.map((p) => p.valor);
  const n = puntos.length;
  const xMedia = xs.reduce((a, b) => a + b, 0) / n;
  const yMedia = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - xMedia) * (ys[i] - yMedia);
    den += (xs[i] - xMedia) ** 2;
  }
  if (den === 0) return null; // todos el mismo día
  const pendiente = num / den; // kg por día
  const inicio = yMedia + pendiente * (xs[0] - xMedia);
  const fin = yMedia + pendiente * (xs[n - 1] - xMedia);
  return {
    kgMes: redondear(pendiente * DIAS_MES),
    porcentaje: inicio > 0 ? redondear(((fin - inicio) / inicio) * 100) : null,
    recta: [
      { fecha: puntos[0].fecha, valor: redondear(inicio) },
      { fecha: puntos[n - 1].fecha, valor: redondear(fin) },
    ],
  };
};

// --- Textos (web y app) ---

// Signo menos de verdad (U+2212), como en Volumen: el guion se lee peor junto a las cifras.
const conSigno = (n, texto) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${texto}`;
const unDecimal = (n) => Math.abs(n).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Cambio del periodo: "+5,6 %", "−1,9 %", "0,0 %"; sin tendencia, "—".
export const textoCambio = (porcentaje) =>
  porcentaje === null || porcentaje === undefined ? '—' : `${conSigno(Number(porcentaje.toFixed(1)), unDecimal(porcentaje))} %`;

// Ritmo: "+1,8 kg/mes"; sin tendencia, "—".
export const textoKgMes = (kgMes) =>
  kgMes === null || kgMes === undefined ? '—' : `${conSigno(Number(kgMes.toFixed(1)), unDecimal(kgMes))} kg/mes`;

// Si sube, baja o se queda igual (para el color: verde, rojo o gris). Lo que redondea a 0,0 es igual.
export const sentidoCambio = (n) => {
  if (n === null || n === undefined) return 'igual';
  const redondeado = Number(n.toFixed(1));
  return redondeado > 0 ? 'sube' : redondeado < 0 ? 'baja' : 'igual';
};

// La línea bajo el nombre en la lista: "En su récord · 12 nov" o "A 4 % de su récord". Por debajo
// del 0,5 % se redondea a 0 y ya se lee como el récord: no tiene sentido "A 0 % de su récord".
export const textoRecord = ({ enRecord, distanciaRecord, fechaRecord }) => {
  if (enRecord || Math.round(distanciaRecord ?? 0) === 0) {
    return fechaRecord ? `En su récord · ${textoFechaCorta(fechaRecord)}` : 'En su récord';
  }
  return `A ${Math.round(distanciaRecord)} % de su récord`;
};

// Fecha corta de los récords: "12 nov" este año, "12 nov 2025" otro año. En UTC no: la fecha de
// una sesión es un instante y se lee en la zona del dispositivo, como en el historial.
export const textoFechaCorta = (fecha, ahora = new Date()) => {
  const d = new Date(fecha);
  const opciones = { day: 'numeric', month: 'short' };
  if (d.getFullYear() !== ahora.getFullYear()) opciones.year = 'numeric';
  return d.toLocaleDateString('es-ES', opciones).replace('.', '');
};

// El dato "Te falta" de la tarjeta principal: { valor: '4,2 kg', detalle: 'un 4 %' } o, en el
// récord, { valor: 'Nada', detalle: 'estás en él' }.
export const textoTeFalta = ({ enRecord, actual, record, distanciaRecord }) => {
  if (enRecord || record === null || record === undefined || Math.round(distanciaRecord ?? 0) === 0) {
    return { valor: 'Nada', detalle: 'estás en él' };
  }
  return { valor: `${formatKg(Math.round((record - actual) * 10) / 10)} kg`, detalle: `un ${Math.round(distanciaRecord)} %` };
};

// Texto para el lector de pantalla de una fila de la lista.
export const textoAccesibleFuerza = ({ nombre, actual, cambio, enRecord, distanciaRecord }) =>
  `${nombre}: 1RM ${formatKg(actual)} kg, ${textoCambio(cambio)} en el periodo. ${
    enRecord || Math.round(distanciaRecord ?? 0) === 0 ? 'En su récord' : `A un ${Math.round(distanciaRecord)} % de su récord`
  }`;
