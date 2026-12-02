// El selector por pasos "− 1:30 +" (bloque 9b; en compartido/ desde el 12c, para la app): el valor
// siguiente al pulsar − o +. Cada pulsación suma o resta `paso` sin salirse de [min, max]. Un valor
// guardado que no cuadra con el paso (100 s con pasos de 15) se ajusta al primer pulsar: 100 → 90
// o 105, como lo haría un selector de reloj.
export const siguientePaso = (valor, direccion, { paso = 1, min = 0, max = Infinity } = {}) => {
  const siguiente = direccion > 0 ? Math.floor(valor / paso) * paso + paso : Math.ceil(valor / paso) * paso - paso;
  return Math.min(max, Math.max(min, siguiente));
};
