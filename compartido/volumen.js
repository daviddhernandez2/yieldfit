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
