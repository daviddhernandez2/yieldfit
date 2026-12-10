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
  // 4 semanas completas: "1M", la etiqueta de la lista común (bloque 20, compartido/periodos.js).
  { semanas: 4, etiqueta: '1M', titulo: 'El último mes (4 semanas completas)' },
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
// ("Espalda alta", sin el paréntesis): [{ zona, filas: [{ ...musculo, nombre }], total, media }].
// Desde el 13g las zonas son los 6 grupos grandes (los de grupoMuscular: Pecho, Espalda, Hombros,
// Brazos, Piernas y Core), y cada una lleva su total (la suma de sus músculos, la cabecera de la
// tabla) y su media por músculo (el radar: comparable con la referencia 10–20 aunque un grupo tenga
// 5 músculos y otro 1).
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
  return zonas.map((z) => {
    const total = z.filas.reduce((s, f) => s + (f.series ?? 0), 0);
    return { ...z, total, media: total / z.filas.length };
  });
};

// Lo que dice el lector de la cabecera de un grupo y de su eje en el radar:
// "Piernas: 45 series en 5 músculos, 9 de media por músculo. Por debajo de la referencia".
export const textoAccesibleGrupo = ({ zona, total, media, filas }, semanas = 1) =>
  `${zona}: ${formatSeries(total)} series${semanas > 1 ? ' de media a la semana' : ''} en ${filas.length} ${filas.length === 1 ? 'músculo' : 'músculos'}` +
  `${filas.length > 1 ? `, ${formatSeries(media)} de media por músculo` : ''}. ${textoEstadoVolumen(media)}`;

// La geometría del radar (13g), la misma en la web y en la app (las dos lo pintan con SVG): un eje
// por zona, empezando arriba y en el sentido del reloj, con la media por músculo en la escala de las
// barras (0 a ESCALA_VOLUMEN; más, en el borde). `tam`: el lado del cuadrado; `margen`: lo que se
// deja alrededor para los nombres. Devuelve:
//   - centro, radio;
//   - anillos: [{ valor, puntos }] cada 5 series, con `guia` en los bordes de la referencia (10 y 20);
//   - banda: el trazado (path, regla evenodd) del anillo entre 10 y 20;
//   - poligono: los puntos de las medias;
//   - ejes: [{ zona, media, total, estado, punto, fin, etiqueta: { x, y, ancla } }]; `ancla` es el
//     textAnchor del nombre ('middle', 'start' o 'end').
export const geometriaRadar = (zonas, tam, margen = 44) => {
  const centro = tam / 2;
  const radio = tam / 2 - margen;
  const n = zonas.length;
  const redondo = (x) => Math.round(x * 10) / 10;
  const punto = (i, valor) => {
    const angulo = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const r = (radio * Math.min(Math.max(valor, 0), ESCALA_VOLUMEN)) / ESCALA_VOLUMEN;
    return [redondo(centro + Math.cos(angulo) * r), redondo(centro + Math.sin(angulo) * r)];
  };
  const contorno = (valor) => zonas.map((_, i) => punto(i, valor));
  const texto = (lista) => lista.map((p) => p.join(',')).join(' ');
  const trazo = (lista) => `M${lista.map((p) => p.join(' ')).join(' L')} Z`;
  const anillos = [5, 10, 15, 20, 25].map((valor) => ({
    valor,
    puntos: texto(contorno(valor)),
    guia: valor === BANDA_VOLUMEN.min || valor === BANDA_VOLUMEN.max,
  }));
  return {
    centro,
    radio,
    anillos,
    // El exterior en un sentido y el interior al revés: con evenodd queda el anillo.
    banda: `${trazo(contorno(BANDA_VOLUMEN.max))} ${trazo(contorno(BANDA_VOLUMEN.min).reverse())}`,
    poligono: texto(zonas.map((z, i) => punto(i, z.media))),
    ejes: zonas.map((z, i) => {
      const [x, y] = punto(i, ESCALA_VOLUMEN * 1.22);
      return {
        zona: z.zona,
        media: z.media,
        total: z.total,
        estado: estadoVolumen(z.media),
        punto: punto(i, z.media),
        fin: punto(i, ESCALA_VOLUMEN),
        etiqueta: { x, y, ancla: Math.abs(x - centro) < 4 ? 'middle' : x > centro ? 'start' : 'end' },
      };
    }),
  };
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

// El reparto por perfil de cada grupo (13g): una fila de "Todos" (el de la respuesta) y una por zona,
// con la suma de los perfiles de sus músculos: [{ grupo, filas: repartoPerfiles(...) }]. Las filas
// salen en el orden del servidor, que es el de la longitud del músculo (alargado, medio, acortado),
// con constante y sin clasificar al final. Un grupo sin series trae `filas: []` (la pantalla dice "—").
export const repartoPorGrupo = (zonas, perfilesTodos) => {
  const sumar = (lista) =>
    lista.reduce((acc, p) => {
      for (const [k, n] of Object.entries(p ?? {})) acc[k] = (acc[k] ?? 0) + n;
      return acc;
    }, {});
  return [
    { grupo: 'Todos', filas: repartoPerfiles(perfilesTodos) },
    ...zonas.map((z) => ({ grupo: z.zona, filas: repartoPerfiles(sumar(z.filas.map((f) => f.perfiles))) })),
  ];
};

// --- Tonelaje por ejercicio (bloque 13h, tarjeta Tonelaje del design system) ---

// Las semanas de la gráfica de un ejercicio, que son también las que lee el servidor: el periodo y
// el anterior del mismo largo con el que se compara (2N), como mínimo 12 para que una semana o un mes
// tengan contexto y como mucho 104 (Personalizado llega a 52 semanas).
export const semanasGraficaTonelaje = (semanas) => Math.min(Math.max(2 * semanas, 12), 104);

// El cambio frente al periodo anterior en % entero (+16, −4, 0), o null si entonces no hubo nada:
// sin base no hay porcentaje y la pantalla dice "nuevo".
export const cambioTonelaje = (kg, anterior) => (anterior > 0 ? Math.round(((kg - anterior) / anterior) * 100) : null);

// Para el color (Fuerza usa los mismos nombres): verde si sube, rojo tonal si baja, gris si se queda
// igual o es nuevo (David, 2026-12-09).
export const sentidoTonelaje = (cambio) => (cambio === null ? 'nuevo' : cambio > 0 ? 'sube' : cambio < 0 ? 'baja' : 'igual');

// "+16 %", "−4 %" (con el signo menos de verdad, como en el resto de Volumen), "0 %" o "nuevo".
export const textoCambioTonelaje = (cambio) =>
  cambio === null ? 'nuevo' : `${cambio > 0 ? '+' : cambio < 0 ? '−' : ''}${Math.abs(cambio)} %`;

// "la semana anterior" o "las 4 semanas anteriores": con qué se compara.
export const textoPeriodoAnterior = (semanas) => (semanas === 1 ? 'la semana anterior' : `las ${semanas} semanas anteriores`);

// Kilos sin decimales con el punto de los miles: "86.650". toLocaleString('es-ES') no separa los de 4
// cifras ("8130"), que es la norma, pero en una columna de cifras se leen mejor todos iguales.
export const formatKgTonelaje = (kg) => Math.round(kg).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// La línea bajo el total: "frente a las 4 semanas anteriores (74.700 kg)"; el cambio va delante, en su
// pastilla. Sin nada entonces: "sin nada en las 4 semanas anteriores". Entre la cifra y "kg", un
// espacio que no parte la línea.
export const textoFrenteAnterior = (anterior, semanas) =>
  anterior > 0 ? `frente a ${textoPeriodoAnterior(semanas)} (${formatKgTonelaje(anterior)}\u00a0kg)` : `sin nada en ${textoPeriodoAnterior(semanas)}`;

// VoiceOver de una fila: "Sentadilla: 22.870 kg, +8 % frente a las 4 semanas anteriores".
export const textoAccesibleTonelaje = ({ nombre, kg, anterior }, semanas) => {
  const cambio = cambioTonelaje(kg, anterior);
  const resto = cambio === null ? 'nuevo en este periodo' : `${textoCambioTonelaje(cambio)} frente a ${textoPeriodoAnterior(semanas)}`;
  return `${nombre}: ${formatKgTonelaje(kg)} kg, ${resto}`;
};

// Los datos de la hoja de un ejercicio: su media semanal en el periodo y la mejor semana de la
// gráfica (la más reciente si empatan), con su lunes. `lunes` son los de tonelajeTotal.semanas.
export const resumenTonelajeEjercicio = ({ kg, semanas: porSemana }, semanas, lunes) => {
  let mejor = 0;
  porSemana.forEach((x, i) => {
    if (x >= porSemana[mejor]) mejor = i;
  });
  return { media: kg / semanas, mejor: porSemana[mejor] ?? 0, lunesMejor: lunes[mejor] ?? null };
};
