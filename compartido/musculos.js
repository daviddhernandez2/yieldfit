// Músculos de un ejercicio (bloque 13, D2): qué músculos trabaja y con qué peso cuenta cada serie
// para el volumen. La lista de músculos la da el servidor (OPCIONES_MUSCULO en
// server/models/Exercise.js, servida en GET /api/exercises/opciones); aquí, las reglas del mapa,
// para que el servidor valide y la web y la app avisen con las mismas.
//
// Método fraccionado (Pelland et al., metaanálisis de dosis-respuesta): una serie cuenta 1 para
// cada músculo primario y 0,5 para cada secundario. Las bandas de referencia del volumen (13d) van
// en estas mismas unidades.

export const FACTOR_PRIMARIO = 1;
export const FACTOR_SECUNDARIO = 0.5;
export const FACTORES = [FACTOR_PRIMARIO, FACTOR_SECUNDARIO];

// Al menos un primario y como mucho 5 músculos en total (D2, revisada en el 13a-bis). Cuántos son
// primarios no se limita aparte: en los presets sale de sus acciones (compartido/acciones.js).
// Secundario es solo un músculo que mueve una articulación en el ejercicio: los estabilizadores
// isométricos (el core en la sentadilla, el agarre en un remo) no cuentan, porque inflarían su
// volumen y la estadística dejaría de significar algo.
export const LIMITES_MUSCULOS = { primariosMin: 1, totalMax: 5 };

// ¿Qué falla en un mapa de músculos? Devuelve el texto del error o null si es válido. Vacío
// (undefined, null o []) es válido: el ejercicio queda "sin detallar" y cuenta en su grupo
// muscular hasta que se edite. `validos` (opcional): los valores de músculo permitidos.
export const errorMusculos = (musculos, validos) => {
  if (musculos === undefined || musculos === null) return null;
  if (!Array.isArray(musculos)) return 'Los músculos tienen que ser una lista';
  if (musculos.length === 0) return null;
  const { primariosMin, totalMax } = LIMITES_MUSCULOS;
  if (musculos.length > totalMax) return `Como mucho ${totalMax} músculos`;
  const vistos = new Set();
  let primarios = 0;
  for (const m of musculos) {
    if (!m || typeof m.musculo !== 'string') return 'Cada músculo necesita su nombre';
    if (validos && !validos.includes(m.musculo)) return `Músculo no válido: ${m.musculo}`;
    if (vistos.has(m.musculo)) return 'Un músculo no puede estar dos veces';
    vistos.add(m.musculo);
    if (m.factor === FACTOR_PRIMARIO) primarios++;
    else if (m.factor !== FACTOR_SECUNDARIO) return 'Cada músculo es primario (1) o secundario (0,5)';
  }
  if (primarios < primariosMin) return 'Hace falta al menos un músculo primario';
  return null;
};
