// Los tokens de degradado del design system son texto CSS (p. ej. color-action-border:
// "linear-gradient(180deg, rgba(62, 248, 126, 0.95), rgba(62, 248, 126, 0.35))"). React Native no
// pinta CSS, así que esta función los traduce a lo que entiende react-native-svg: una lista de
// paradas { offset, color }. Solo los de arriba abajo (180deg), que son los que usa el sistema.
// Pura: pruebas en degradado.test.js.
export const paradasDegradado = (css) => {
  const dentro = /^linear-gradient\(\s*180deg\s*,(.*)\)$/.exec(String(css).trim());
  if (!dentro) return null;
  // Separa los colores por comas que no estén dentro de un rgba(…).
  const colores = [];
  let nivel = 0;
  let actual = '';
  for (const c of dentro[1]) {
    if (c === '(') nivel++;
    if (c === ')') nivel--;
    if (c === ',' && nivel === 0) {
      colores.push(actual.trim());
      actual = '';
    } else actual += c;
  }
  colores.push(actual.trim());
  return colores.map((color, i) => ({ offset: colores.length === 1 ? 0 : i / (colores.length - 1), color }));
};
