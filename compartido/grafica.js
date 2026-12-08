// Cuentas de la gráfica de progreso (bloque 12c). La web la dibuja con Recharts, que no funciona en
// React Native; la app la dibuja con react-native-svg a partir de estas funciones, que hacen lo
// mismo que Recharts en esa gráfica: un área con la curva "monotone" (la de d3, curveMonotoneX),
// el eje Y de (mínimo − 2) a (máximo + 2) y 4 px libres arriba. Sin React: se prueban con node.

const UN_ANIO_MS = 365 * 24 * 60 * 60 * 1000;

// La serie del progreso ({ fecha, indice }) en píxeles de una caja de ancho × alto. Los puntos van
// repartidos por igual en horizontal (como Recharts con un eje de categorías), del primero al último.
export const escalarSerie = (serie, ancho, alto, margenArriba = 4) => {
  if (serie.length === 0) return [];
  const valores = serie.map((p) => p.indice);
  const min = Math.min(...valores) - 2;
  const max = Math.max(...valores) + 2;
  const altoUtil = alto - margenArriba;
  const x = (i) => (serie.length === 1 ? ancho / 2 : (i / (serie.length - 1)) * ancho);
  const y = (v) => margenArriba + (1 - (v - min) / (max - min)) * altoUtil;
  return serie.map((p, i) => ({ x: x(i), y: y(p.indice) }));
};

const signo = (n) => (n < 0 ? -1 : 1);

// Pendientes de la curva monótona en cada punto (Fritsch-Carlson, como d3): la curva nunca sube ni
// baja más que los datos entre dos puntos, así no se inventa un pico que no existe.
const pendientes = (p) => {
  const n = p.length;
  const m = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const h0 = p[i].x - p[i - 1].x;
    const h1 = p[i + 1].x - p[i].x;
    const s0 = (p[i].y - p[i - 1].y) / (h0 || 1);
    const s1 = (p[i + 1].y - p[i].y) / (h1 || 1);
    const q = (s0 * h1 + s1 * h0) / (h0 + h1 || 1);
    m[i] = (signo(s0) + signo(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(q)) || 0;
  }
  if (n > 2) {
    const h0 = p[1].x - p[0].x;
    m[0] = h0 ? (3 * (p[1].y - p[0].y) / h0 - m[1]) / 2 : m[1];
    const hn = p[n - 1].x - p[n - 2].x;
    m[n - 1] = hn ? (3 * (p[n - 1].y - p[n - 2].y) / hn - m[n - 2]) / 2 : m[n - 2];
  }
  return m;
};

const r = (n) => Math.round(n * 10) / 10;

// El trazo SVG (atributo d) de la línea: recta con dos puntos, curva con tres o más.
export const trazoMonotono = (puntos) => {
  if (puntos.length === 0) return '';
  if (puntos.length === 1) return `M${r(puntos[0].x)} ${r(puntos[0].y)}`;
  if (puntos.length === 2) return `M${r(puntos[0].x)} ${r(puntos[0].y)} L${r(puntos[1].x)} ${r(puntos[1].y)}`;
  const m = pendientes(puntos);
  let d = `M${r(puntos[0].x)} ${r(puntos[0].y)}`;
  for (let i = 0; i < puntos.length - 1; i++) {
    const a = puntos[i];
    const b = puntos[i + 1];
    const dx = (b.x - a.x) / 3;
    d += ` C${r(a.x + dx)} ${r(a.y + dx * m[i])} ${r(b.x - dx)} ${r(b.y - dx * m[i + 1])} ${r(b.x)} ${r(b.y)}`;
  }
  return d;
};

// El área: la línea y, debajo, cerrada contra el borde de abajo de la caja.
export const trazoArea = (puntos, alto) =>
  puntos.length < 2 ? '' : `${trazoMonotono(puntos)} L${r(puntos.at(-1).x)} ${alto} L${r(puntos[0].x)} ${alto} Z`;

// El punto más cercano a una x (al tocar la gráfica), por su índice.
export const indiceMasCercano = (puntos, x) =>
  puntos.reduce((mejor, p, i) => (Math.abs(p.x - x) < Math.abs(puntos[mejor].x - x) ? i : mejor), 0);

// Fechas de la gráfica como en la web: con más de un año de datos, mes y año ("abr 2017"); con
// menos, día y mes ("11 oct"). La completa, para el punto tocado ("11 oct 2026").
export const formatoFechasGrafica = (serie) => {
  const abarca = serie.length > 1 ? new Date(serie.at(-1).fecha) - new Date(serie[0].fecha) : 0;
  return abarca > UN_ANIO_MS ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' };
};
export const FECHA_COMPLETA = { day: 'numeric', month: 'short', year: 'numeric' };

// --- Gráficas de la sección Fuerza (bloque 13e) ---
// En ellas el eje X es el TIEMPO, no una lista de puntos repartidos: en Comparar cada ejercicio
// trae sus propias fechas. La web las dibuja con Recharts y la app con react-native-svg; las dos
// usan dominioFuerza para el eje Y, así se ven iguales.

// El eje Y: el de los datos (y las líneas de referencia) con más margen abajo que arriba, para que
// la línea quede en la parte alta y una semana de descarga no toque el borde. Con un dominio fijo
// (el RPE va de 6 a 10), ese.
export const dominioFuerza = (valores, fijo) => {
  if (fijo) return fijo;
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const amplitud = max - min || 1;
  return [min - amplitud * 0.4, max + amplitud * 0.25];
};

// Las series ({ puntos: [{ fecha, valor }] }) en píxeles de una caja de ancho × alto, con `margen`
// libre por los cuatro lados (para que los puntos de los extremos no se corten). Devuelve cada
// serie con sus `xy`, la función `y` (para las líneas de referencia) y las fechas de los extremos.
export const escalarTiempo = (series, ancho, alto, { referencias = [], dominio, margen = 6 } = {}) => {
  const todos = series.flatMap((s) => s.puntos.map((p) => ({ t: new Date(p.fecha).getTime(), valor: p.valor })));
  if (todos.length === 0) return null;
  const t0 = Math.min(...todos.map((p) => p.t));
  const t1 = Math.max(...todos.map((p) => p.t));
  const [min, max] = dominioFuerza([...todos.map((p) => p.valor), ...referencias.map((r) => r.valor)], dominio);
  const x = (t) => (t1 === t0 ? ancho / 2 : margen + ((t - t0) / (t1 - t0)) * (ancho - 2 * margen));
  const y = (v) => margen + (1 - (v - min) / (max - min)) * (alto - 2 * margen);
  return {
    t0,
    t1,
    y,
    series: series.map((s) => ({ ...s, xy: s.puntos.map((p) => ({ x: x(new Date(p.fecha).getTime()), y: y(p.valor) })) })),
  };
};

// Trazo de rectas entre los puntos (como type="linear" en Recharts): en Fuerza cada punto es una
// sesión y una curva sugeriría valores entre sesiones que no existen.
export const trazoLineal = (puntos) => puntos.map((p, i) => `${i === 0 ? 'M' : 'L'}${r(p.x)} ${r(p.y)}`).join(' ');

// Su área, cerrada contra el borde de abajo de la caja.
export const areaLineal = (puntos, alto) =>
  puntos.length < 2 ? '' : `${trazoLineal(puntos)} L${r(puntos.at(-1).x)} ${alto} L${r(puntos[0].x)} ${alto} Z`;
