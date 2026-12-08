// La sección Volumen de Inicio (bloque 13d, tarjeta Volumen), igual en la web y en la app: la banda
// de referencia, el estado de cada músculo y los textos. El cálculo lo hace el servidor
// (server/utils/volumen.js); aquí solo cómo se enseña.

// Referencia orientativa de series efectivas por músculo y semana (en unidades fraccionadas: el
// primario cuenta 1 y el secundario 0,5, compartido/musculos.js). No es una recomendación: se dice
// "orientativa" en la pantalla.
export const BANDA_VOLUMEN = { min: 10, max: 20 };

// Hasta dónde llega la barra de cada músculo: 25 series. Más, la barra va llena y la cifra lo dice.
export const ESCALA_VOLUMEN = 25;

// 'sin' (ninguna serie) | 'bajo' | 'en' | 'sobre'. Gris, verde y blanco en la pantalla; nunca rojo,
// que en la app es pérdida o peligro.
export const estadoVolumen = (series) => {
  if (!(series > 0)) return 'sin';
  if (series < BANDA_VOLUMEN.min) return 'bajo';
  if (series <= BANDA_VOLUMEN.max) return 'en';
  return 'sobre';
};

const TEXTOS_ESTADO = {
  sin: 'Sin series',
  bajo: 'Por debajo de la referencia',
  en: 'En la referencia',
  sobre: 'Por encima de la referencia',
};
export const textoEstadoVolumen = (series) => TEXTOS_ESTADO[estadoVolumen(series)];

// 12,5 (las series fraccionadas van de 0,5 en 0,5; por si acaso, como mucho un decimal).
export const formatSeries = (n) => (Math.round(n * 10) / 10).toLocaleString('es-ES', { maximumFractionDigits: 1 });

// Lo que mide la barra: de 0 a 1, lleno a partir de ESCALA_VOLUMEN.
export const fraccionBarra = (series) => Math.min(Math.max(series, 0), ESCALA_VOLUMEN) / ESCALA_VOLUMEN;

// "Esta semana", "La semana pasada", "Hace 3 semanas".
export const textoSemanaVolumen = (semana) => {
  if (semana === 0) return 'Esta semana';
  if (semana === 1) return 'La semana pasada';
  return `Hace ${semana} semanas`;
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const partes = (dia) => {
  const [, mes, d] = dia.split('-').map(Number);
  return { d, mes: MESES[mes - 1] };
};

// De "2026-12-07" y "2026-12-13" (días de calendario, sin hora) a "lun 7 – dom 13 dic"; si la
// semana cruza de mes, "lun 30 nov – dom 6 dic".
export const textoFechasSemana = (inicio, fin) => {
  const a = partes(inicio);
  const b = partes(fin);
  return a.mes === b.mes ? `lun ${a.d} – dom ${b.d} ${b.mes}` : `lun ${a.d} ${a.mes} – dom ${b.d} ${b.mes}`;
};

// "7 dic" del lunes de una semana, para el eje de la tendencia.
export const textoLunes = (dia) => {
  const { d, mes } = partes(dia);
  return `${d} ${mes}`;
};

// Lo que lee VoiceOver en la fila de un músculo: "Pecho: 14 series efectivas, 2 días. En la referencia".
export const textoAccesibleMusculo = (nombre, series, dias) =>
  `${nombre}: ${formatSeries(series)} series efectivas, ${dias} ${dias === 1 ? 'día' : 'días'}. ${textoEstadoVolumen(series)}`;
