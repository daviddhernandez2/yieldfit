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

// 1 o 2 primarios (la sentadilla tiene dos: cuádriceps y glúteo), hasta 3 secundarios y 5 en total.
// Secundario es solo un músculo que mueve una articulación en el ejercicio: los estabilizadores
// isométricos (el core en la sentadilla, el agarre en un remo) no cuentan, porque inflarían su
// volumen y la estadística dejaría de significar algo.
export const LIMITES_MUSCULOS = { primariosMin: 1, primariosMax: 2, secundariosMax: 3 };

// ¿Qué falla en un mapa de músculos? Devuelve el texto del error o null si es válido. Vacío
// (undefined, null o []) es válido: el ejercicio queda "sin detallar" y cuenta en su grupo
// muscular hasta que se edite. `validos` (opcional): los valores de músculo permitidos.
export const errorMusculos = (musculos, validos) => {
  if (musculos === undefined || musculos === null) return null;
  if (!Array.isArray(musculos)) return 'Los músculos tienen que ser una lista';
  if (musculos.length === 0) return null;
  const vistos = new Set();
  let primarios = 0;
  let secundarios = 0;
  for (const m of musculos) {
    if (!m || typeof m.musculo !== 'string') return 'Cada músculo necesita su nombre';
    if (validos && !validos.includes(m.musculo)) return `Músculo no válido: ${m.musculo}`;
    if (vistos.has(m.musculo)) return 'Un músculo no puede estar dos veces';
    vistos.add(m.musculo);
    if (m.factor === FACTOR_PRIMARIO) primarios++;
    else if (m.factor === FACTOR_SECUNDARIO) secundarios++;
    else return 'Cada músculo es primario (1) o secundario (0,5)';
  }
  const { primariosMin, primariosMax, secundariosMax } = LIMITES_MUSCULOS;
  if (primarios < primariosMin) return 'Hace falta al menos un músculo primario';
  if (primarios > primariosMax) return `Como mucho ${primariosMax} músculos primarios`;
  if (secundarios > secundariosMax) return `Como mucho ${secundariosMax} músculos secundarios`;
  return null;
};
