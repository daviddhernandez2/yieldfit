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
  if (colores.length === 1) return { ...direccion(parseFloat(dentro[1])), paradas: [{ offset: 0, color: colores[0].color }] };
  return { ...direccion(parseFloat(dentro[1])), paradas: repartir(colores) };
};

// Solo las paradas (lo que usa el botón primario, que va de arriba abajo).
export const paradasDegradado = (css) => leerDegradado(css)?.paradas ?? null;
