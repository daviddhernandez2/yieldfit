// Los tokens de degradado del design system son texto CSS (p. ej. color-action-border:
// "linear-gradient(180deg, rgba(62, 248, 126, 0.95), rgba(62, 248, 126, 0.35))"). React Native no
// pinta CSS, así que estas funciones los traducen a lo que entiende react-native-svg: la dirección
// (x1, y1, x2, y2, de 0 a 1 sobre la caja) y una lista de paradas { offset, color }.
// Pura: pruebas en degradado.test.js.

// Separa los trozos por comas que no estén dentro de un rgba(…).
const trozos = (texto) => {
  const lista = [];
  let nivel = 0;
  let actual = '';
  for (const c of texto) {
    if (c === '(') nivel++;
    if (c === ')') nivel--;
    if (c === ',' && nivel === 0) {
      lista.push(actual.trim());
      actual = '';
    } else actual += c;
  }
  lista.push(actual.trim());
  return lista;
};

// "rgba(…) 45%" → { color, offset: 0.45 }; sin posición, offset null (se reparte después).
const parada = (trozo) => {
  const conPosicion = /^(.*\S)\s+(-?\d*\.?\d+)%$/.exec(trozo);
  return conPosicion ? { color: conPosicion[1], offset: parseFloat(conPosicion[2]) / 100 } : { color: trozo, offset: null };
};

// Las paradas sin posición se reparten como en CSS: la primera en 0, la última en 1 y las de en
// medio, a partes iguales entre las dos con posición que tengan a cada lado.
const repartir = (paradas) => {
  const lista = paradas.map((p) => ({ ...p }));
  if (lista[0].offset === null) lista[0].offset = 0;
  if (lista.at(-1).offset === null) lista.at(-1).offset = 1;
  for (let i = 1; i < lista.length - 1; i++) {
    if (lista[i].offset !== null) continue;
    let fin = i;
    while (lista[fin].offset === null) fin++;
    const desde = lista[i - 1].offset;
    const pasos = fin - (i - 1);
    for (let k = i; k < fin; k++) lista[k].offset = desde + ((lista[fin].offset - desde) * (k - (i - 1))) / pasos;
    i = fin;
  }
  return lista.map(({ offset, color }) => ({ offset: Math.round(offset * 1000) / 1000, color }));
};

// La dirección: en CSS, 180deg va de arriba abajo y 135deg de arriba a la izquierda a abajo a la
// derecha. Se lleva a la caja estirando el vector hasta el borde (135deg va de esquina a esquina).
const direccion = (grados) => {
  const rad = (grados * Math.PI) / 180;
  const vx = Math.sin(rad);
  const vy = -Math.cos(rad);
  const escala = Math.max(Math.abs(vx), Math.abs(vy));
  const r = (n) => Math.round(n * 1000) / 1000 + 0; // + 0: sin -0
  return { x1: r(0.5 - vx / escala / 2), y1: r(0.5 - vy / escala / 2), x2: r(0.5 + vx / escala / 2), y2: r(0.5 + vy / escala / 2) };
};

// "linear-gradient(135deg, …)" → { x1, y1, x2, y2, paradas }; otra cosa → null.
export const leerDegradado = (css) => {
  const dentro = /^linear-gradient\(\s*(-?\d*\.?\d+)deg\s*,(.*)\)$/.exec(String(css).trim());
  if (!dentro) return null;
  const colores = trozos(dentro[2]).map(parada);
  const grados = parseFloat(dentro[1]);
  if (colores.length === 1) return { ...direccion(grados), grados, paradas: [{ offset: 0, color: colores[0].color }] };
  return { ...direccion(grados), grados, paradas: repartir(colores) };
};

// La línea del degradado en píxeles, como la calcula el navegador para una caja de ancho × alto: pasa
// por el centro con el ángulo de verdad y mide lo justo para que las esquinas queden en 0 y 1. En una
// tarjeta ancha, estirar el degradado a la caja (x1…y2 de 0 a 1) lo dejaría casi horizontal.
export const lineaEnPixeles = (grados, ancho, alto) => {
  const rad = (grados * Math.PI) / 180;
  const vx = Math.sin(rad);
  const vy = -Math.cos(rad);
  const medio = (Math.abs(ancho * vx) + Math.abs(alto * vy)) / 2;
  const r = (n) => Math.round(n * 100) / 100 + 0;
  return { x1: r(ancho / 2 - vx * medio), y1: r(alto / 2 - vy * medio), x2: r(ancho / 2 + vx * medio), y2: r(alto / 2 + vy * medio) };
};

// react-native-svg no respeta la transparencia de un rgba(…) en una parada (<Stop stopColor>): la
// pinta opaca. Hay que darle el color sin alfa y la transparencia aparte, en stopOpacity.
// "rgba(62, 248, 126, 0.4)" → { stopColor: 'rgb(62, 248, 126)', stopOpacity: 0.4 }.
export const propsParada = (color) => {
  const m = /^rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)$/.exec(String(color).trim());
  if (!m) return { stopColor: color, stopOpacity: 1 };
  return { stopColor: `rgb(${m[1]}, ${m[2]}, ${m[3]})`, stopOpacity: parseFloat(m[4]) };
};

// Solo las paradas (lo que usa el botón primario, que va de arriba abajo).
export const paradasDegradado = (css) => leerDegradado(css)?.paradas ?? null;
