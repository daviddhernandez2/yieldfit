// La sección Volumen de Inicio (bloque 13d, tarjeta Volumen), igual en la web y en la app: la banda
// de referencia, el estado de cada músculo y los textos. El cálculo lo hace el servidor
// (server/utils/volumen.js); aquí, cómo se enseña y la regla de qué cuenta, que comparte con la sesión
// en curso (13f).

import { esCalentamiento } from './series.js';

// Qué serie cuenta para el volumen (D2 del bloque 13): de fuerza, que no sea calentamiento y con reps.
// Lo usan el servidor (utils/volumen.js) y la sesión en curso (13f), para que sumen igual.
export const cuentaParaVolumen = (serie) => !esCalentamiento(serie) && Number(serie?.reps) > 0;

// Suma a `acumulado` ({ musculo: series }) lo que aportan unas series de un ejercicio: cada serie que
// cuenta suma su factor a cada músculo (1 al primario, 0,5 al secundario). Devuelve `acumulado`.
export const sumarAporte = (acumulado, musculos = [], sets = []) => {
  const n = sets.filter(cuentaParaVolumen).length;
  if (n === 0) return acumulado;
  for (const { musculo, factor } of musculos) acumulado[musculo] = (acumulado[musculo] ?? 0) + n * factor;
  return acumulado;
};

// Referencia orientativa de series efectivas por músculo y semana (en unidades fraccionadas: el
// primario cuenta 1 y el secundario 0,5, compartido/musculos.js). No es una recomendación: se dice
// "orientativa" en la pantalla.
export const BANDA_VOLUMEN = { min: 10, max: 20 };

// Hasta dónde llega la barra de cada músculo: 25 series. Más, la barra va llena y la cifra lo dice.
export const ESCALA_VOLUMEN = 25;

// Los periodos de la sección (revisión del 13d): uno para las tres tarjetas. "Semana" se recorre
// con flechas; los demás son las N semanas COMPLETAS anteriores, con las series como media semanal.
// Como mucho un año: el volumen se calcula al leer y así no crece con el historial. El servidor
// valida `semanas` con esta misma lista.
export const PERIODOS_VOLUMEN = [
  { semanas: 1, etiqueta: 'Semana', titulo: 'Una semana' },
  { semanas: 4, etiqueta: '4S', titulo: 'Las últimas 4 semanas' },
  { semanas: 13, etiqueta: '3M', titulo: 'Los últimos 3 meses' },
  { semanas: 26, etiqueta: '6M', titulo: 'Los últimos 6 meses' },
  { semanas: 52, etiqueta: '1A', titulo: 'El último año' },
];

// Las marcas de la escala que va sobre la lista: 0, 10, 20 y "25+", con su posición de 0 a 1.
export const MARCAS_ESCALA = [
  { texto: '0', posicion: 0 },
  { texto: String(BANDA_VOLUMEN.min), posicion: BANDA_VOLUMEN.min / ESCALA_VOLUMEN },
  { texto: String(BANDA_VOLUMEN.max), posicion: BANDA_VOLUMEN.max / ESCALA_VOLUMEN },
  { texto: `${ESCALA_VOLUMEN}+`, posicion: 1 },
];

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

// Lo que falta o sobra hasta la banda, junto a la cifra: "−4", "+1,5". Dentro de la banda, nada
// (""); sin series, "—". El menos es el signo de verdad (U+2212), como en las variaciones.
export const diferenciaReferencia = (series) => {
  const estado = estadoVolumen(series);
  if (estado === 'sin') return '—';
  if (estado === 'bajo') return `−${formatSeries(BANDA_VOLUMEN.min - series)}`;
  if (estado === 'sobre') return `+${formatSeries(series - BANDA_VOLUMEN.max)}`;
  return '';
};

// El estado con la diferencia, para el detalle: "Por debajo de la referencia (−1,5)".
export const textoEstadoConDiferencia = (series) => {
  const estado = estadoVolumen(series);
  const texto = textoEstadoVolumen(series);
  return estado === 'bajo' || estado === 'sobre' ? `${texto} (${diferenciaReferencia(series)})` : texto;
};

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

// Las fechas de un rango, de su primer lunes a su último domingo: "9 nov – 6 dic"; si cruza de
// año, con los dos: "8 dic 2025 – 6 dic 2026".
export const textoFechasRango = (inicio, fin) => {
  const a = partes(inicio);
  const b = partes(fin);
  const [anioA, anioB] = [inicio.slice(0, 4), fin.slice(0, 4)];
  return anioA === anioB ? `${a.d} ${a.mes} – ${b.d} ${b.mes}` : `${a.d} ${a.mes} ${anioA} – ${b.d} ${b.mes} ${anioB}`;
};

// La línea bajo el selector con un rango: "Media semanal de las 4 semanas completas".
export const textoMediaRango = (semanas) => `Media semanal de las ${semanas} semanas completas`;

// "2 días de entrenamiento" (en el detalle, solo con una semana).
export const textoDias = (dias) => `${dias} ${dias === 1 ? 'día' : 'días'} de entrenamiento`;

// "3 series" o, con un rango, "2,5 series/sem" (lo que aporta cada ejercicio, en el detalle).
export const textoSeriesEjercicio = (series, semanas = 1) =>
  semanas > 1 ? `${formatSeries(series)} series/sem` : `${formatSeries(series)} ${series === 1 ? 'serie' : 'series'}`;

// Lo que lee VoiceOver en la fila de un músculo: "Deltoides lateral: 8,5 series efectivas. Por
// debajo de la referencia (−1,5)"; con un rango, "… series efectivas de media a la semana. …".
export const textoAccesibleMusculo = (nombre, series, semanas = 1) =>
  `${nombre}: ${formatSeries(series)} series efectivas${semanas > 1 ? ' de media a la semana' : ''}. ${textoEstadoConDiferencia(series)}`;

// Los músculos de la respuesta agrupados por zona, en el orden del servidor, con su nombre corto
// ("Espalda alta", sin el paréntesis): [{ zona, filas: [{ ...musculo, nombre }] }].
// `opciones`: OPCIONES_MUSCULO (GET /api/exercises/opciones → musculos). Uno sin opción (no
// debería pasar) sale con su valor.
export const musculosPorZona = (musculos, opciones = []) => {
  const porValor = new Map(opciones.map((o) => [o.value, o]));
  const zonas = [];
  for (const m of musculos) {
    const opcion = porValor.get(m.musculo);
    const zona = opcion?.zona ?? 'Otros';
    let grupo = zonas.find((z) => z.zona === zona);
    if (!grupo) zonas.push((grupo = { zona, filas: [] }));
    grupo.filas.push({ ...m, nombre: opcion ? opcion.label.replace(/\s*\(.*\)\s*$/, '') : m.musculo });
  }
  return zonas;
};

// Cuántos de los músculos tienen alguna serie esa semana.
export const musculosEntrenados = (musculos) => musculos.filter((m) => m.series > 0).length;

// "Alargado", "Medio"… (el valor con mayúscula; la etiqueta larga del servidor es para el
// formulario) y "Sin clasificar".
export const nombrePerfil = (valor) => (valor === 'sinClasificar' ? 'Sin clasificar' : valor.charAt(0).toUpperCase() + valor.slice(1));

// El reparto por perfil en %, sin los que no tienen series: [{ perfil, nombre, series, porcentaje }]
// en el orden recibido ("sin clasificar", al final). Los % suman 100 (el último absorbe el redondeo).
export const repartoPerfiles = (perfiles) => {
  const total = Object.values(perfiles ?? {}).reduce((s, n) => s + n, 0);
  if (!total) return [];
  const filas = Object.entries(perfiles)
    .filter(([, n]) => n > 0)
    .map(([perfil, series]) => ({ perfil, nombre: nombrePerfil(perfil), series, porcentaje: Math.round((series / total) * 100) }));
  const resto = 100 - filas.reduce((s, f) => s + f.porcentaje, 0);
  if (filas.length) filas[filas.length - 1].porcentaje += resto;
  return filas;
};

// "70 % alargado · 30 % constante" (el reparto de un músculo, en su detalle).
export const textoPerfilesMusculo = (perfiles) =>
  repartoPerfiles(perfiles)
    .map((f) => `${f.porcentaje} % ${f.nombre.toLowerCase()}`)
    .join(' · ');
