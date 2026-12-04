// Lista de ejercicios preestablecidos que se clonan a cada usuario nuevo al registrarse.
// Cada usuario recibirá su propia copia editable de estos ejercicios.
//
// El campo `tracking` se omite a propósito: lo calcula derivarTracking (en
// models/Exercise.js) a partir de grupoMuscular y tipo al clonarlos
// (utils/presets.js).
//
// `presetId` (bloque 10) identifica el preset para siempre, aunque el usuario lo renombre, y
// es también el id de su pictograma (compartido/pictogramas.js). No se cambia nunca: está
// guardado en los ejercicios de los usuarios y en sus sesiones. Un preset nuevo necesita su
// figura antes (lo comprueba utils/presets.test.js).

export const exercisePresets = [
  // ───────────── PECHO ─────────────
  { presetId: 'banca-barra', nombre: 'Press banca con barra', grupoMuscular: 'Pecho', tipo: 'Pesas libres' },
  { presetId: 'banca-mancuernas', nombre: 'Press banca con mancuernas', grupoMuscular: 'Pecho', tipo: 'Pesas libres' },
  { presetId: 'inclinado-barra', nombre: 'Press inclinado con barra', grupoMuscular: 'Pecho', tipo: 'Pesas libres' },
  { presetId: 'inclinado-mancuernas', nombre: 'Press inclinado con mancuernas', grupoMuscular: 'Pecho', tipo: 'Pesas libres' },
  { presetId: 'aperturas', nombre: 'Aperturas con mancuernas', grupoMuscular: 'Pecho', tipo: 'Pesas libres' },
  { presetId: 'cruces-polea', nombre: 'Cruces en polea', grupoMuscular: 'Pecho', tipo: 'Poleas' },
  { presetId: 'press-maquina-pecho', nombre: 'Press en máquina', grupoMuscular: 'Pecho', tipo: 'Maquinas' },
  { presetId: 'fondos-paralelas', nombre: 'Fondos en paralelas', grupoMuscular: 'Pecho', tipo: 'Peso corporal' },
  { presetId: 'flexiones', nombre: 'Flexiones', grupoMuscular: 'Pecho', tipo: 'Peso corporal' },

  // ───────────── ESPALDA ─────────────
  { presetId: 'dominadas', nombre: 'Dominadas', grupoMuscular: 'Espalda', tipo: 'Peso corporal' },
  { presetId: 'jalon', nombre: 'Jalón al pecho', grupoMuscular: 'Espalda', tipo: 'Poleas' },
  { presetId: 'remo-barra', nombre: 'Remo con barra', grupoMuscular: 'Espalda', tipo: 'Pesas libres' },
  { presetId: 'remo-mancuerna', nombre: 'Remo con mancuerna', grupoMuscular: 'Espalda', tipo: 'Pesas libres' },
  { presetId: 'remo-maquina', nombre: 'Remo en máquina', grupoMuscular: 'Espalda', tipo: 'Maquinas' },
  { presetId: 'remo-polea-baja', nombre: 'Remo en polea baja', grupoMuscular: 'Espalda', tipo: 'Poleas' },
  { presetId: 'pullover-polea', nombre: 'Pullover en polea', grupoMuscular: 'Espalda', tipo: 'Poleas' },
  { presetId: 'peso-muerto', nombre: 'Peso muerto', grupoMuscular: 'Espalda', tipo: 'Pesas libres' },

  // ───────────── HOMBROS ─────────────
  { presetId: 'militar-barra', nombre: 'Press militar con barra', grupoMuscular: 'Hombros', tipo: 'Pesas libres' },
  { presetId: 'militar-mancuernas', nombre: 'Press militar con mancuernas', grupoMuscular: 'Hombros', tipo: 'Pesas libres' },
  { presetId: 'press-maquina-hombros', nombre: 'Press en máquina', grupoMuscular: 'Hombros', tipo: 'Maquinas' },
  { presetId: 'laterales-mancuernas', nombre: 'Elevaciones laterales con mancuernas', grupoMuscular: 'Hombros', tipo: 'Pesas libres' },
  { presetId: 'laterales-polea', nombre: 'Elevaciones laterales en polea', grupoMuscular: 'Hombros', tipo: 'Poleas' },
  { presetId: 'frontales', nombre: 'Elevaciones frontales', grupoMuscular: 'Hombros', tipo: 'Pesas libres' },
  { presetId: 'pajaros', nombre: 'Pájaros con mancuernas', grupoMuscular: 'Hombros', tipo: 'Pesas libres' },
  { presetId: 'face-pull', nombre: 'Face pull', grupoMuscular: 'Hombros', tipo: 'Poleas' },

  // ───────────── BRAZOS ─────────────
  { presetId: 'curl-barra', nombre: 'Curl con barra', grupoMuscular: 'Brazos', tipo: 'Pesas libres' },
  { presetId: 'curl-mancuernas', nombre: 'Curl con mancuernas', grupoMuscular: 'Brazos', tipo: 'Pesas libres' },
  { presetId: 'curl-martillo', nombre: 'Curl martillo', grupoMuscular: 'Brazos', tipo: 'Pesas libres' },
  { presetId: 'curl-polea', nombre: 'Curl en polea', grupoMuscular: 'Brazos', tipo: 'Poleas' },
  { presetId: 'curl-predicador', nombre: 'Curl predicador', grupoMuscular: 'Brazos', tipo: 'Maquinas' },
  { presetId: 'triceps-polea', nombre: 'Extensión de tríceps en polea', grupoMuscular: 'Brazos', tipo: 'Poleas' },
  { presetId: 'press-frances', nombre: 'Press francés', grupoMuscular: 'Brazos', tipo: 'Pesas libres' },
  { presetId: 'fondos-banco', nombre: 'Fondos en banco', grupoMuscular: 'Brazos', tipo: 'Peso corporal' },
  { presetId: 'triceps-mancuerna', nombre: 'Extensión tríceps con mancuerna', grupoMuscular: 'Brazos', tipo: 'Pesas libres' },

  // ───────────── PIERNAS ─────────────
  { presetId: 'sentadilla', nombre: 'Sentadilla libre', grupoMuscular: 'Piernas', tipo: 'Pesas libres' },
  { presetId: 'sentadilla-frontal', nombre: 'Sentadilla frontal', grupoMuscular: 'Piernas', tipo: 'Pesas libres' },
  { presetId: 'bulgara', nombre: 'Sentadilla búlgara', grupoMuscular: 'Piernas', tipo: 'Pesas libres' },
  { presetId: 'prensa', nombre: 'Prensa de piernas', grupoMuscular: 'Piernas', tipo: 'Maquinas' },
  { presetId: 'extension-cuadriceps', nombre: 'Extensión de cuádriceps', grupoMuscular: 'Piernas', tipo: 'Maquinas' },
  { presetId: 'femoral-tumbado', nombre: 'Curl femoral tumbado', grupoMuscular: 'Piernas', tipo: 'Maquinas' },
  { presetId: 'femoral-sentado', nombre: 'Curl femoral sentado', grupoMuscular: 'Piernas', tipo: 'Maquinas' },
  { presetId: 'rumano', nombre: 'Peso muerto rumano', grupoMuscular: 'Piernas', tipo: 'Pesas libres' },
  { presetId: 'hip-thrust', nombre: 'Hip thrust', grupoMuscular: 'Piernas', tipo: 'Pesas libres' },
  { presetId: 'zancadas', nombre: 'Zancadas con mancuernas', grupoMuscular: 'Piernas', tipo: 'Pesas libres' },
  { presetId: 'talones', nombre: 'Elevación de talones de pie', grupoMuscular: 'Piernas', tipo: 'Maquinas' },

  // ───────────── CORE ─────────────
  { presetId: 'plancha', nombre: 'Plancha frontal', grupoMuscular: 'Core', tipo: 'Peso corporal' },
  { presetId: 'plancha-lateral', nombre: 'Plancha lateral', grupoMuscular: 'Core', tipo: 'Peso corporal' },
  { presetId: 'crunch', nombre: 'Crunch abdominal', grupoMuscular: 'Core', tipo: 'Peso corporal' },
  { presetId: 'crunch-polea', nombre: 'Crunch en polea', grupoMuscular: 'Core', tipo: 'Poleas' },
  { presetId: 'elevacion-piernas', nombre: 'Elevación de piernas colgado', grupoMuscular: 'Core', tipo: 'Peso corporal' },
  { presetId: 'rueda', nombre: 'Rueda abdominal', grupoMuscular: 'Core', tipo: 'Peso corporal' },
  { presetId: 'russian-twist', nombre: 'Russian twist con peso', grupoMuscular: 'Core', tipo: 'Pesas libres' },

  // ───────────── CARDIO ─────────────
  { presetId: 'carrera', nombre: 'Carrera continua', grupoMuscular: 'Cardio', tipo: 'Cardio' },
  { presetId: 'cinta', nombre: 'Cinta de correr', grupoMuscular: 'Cardio', tipo: 'Cardio' },
  { presetId: 'bici', nombre: 'Bicicleta estática', grupoMuscular: 'Cardio', tipo: 'Cardio' },
  { presetId: 'eliptica', nombre: 'Elíptica', grupoMuscular: 'Cardio', tipo: 'Cardio' },
  { presetId: 'remo-cardio', nombre: 'Remo en máquina (cardio)', grupoMuscular: 'Cardio', tipo: 'Cardio' },
  { presetId: 'comba', nombre: 'Saltos a la comba', grupoMuscular: 'Cardio', tipo: 'Cardio' },
];
// Detalles de cada preset del bloque 13 (D2 y D3): sus músculos y su convención de carga. Van
// aparte, por presetId, para leerlos como una tabla. Se aplican al clonar (utils/presets.js) y, a
// los ejercicios que ya existen, con `npm run migrar:musculos`.
//   - P: músculo primario (cuenta 1 serie); S: secundario (0,5). Secundario es solo un músculo que
//     mueve una articulación; los estabilizadores isométricos no cuentan (compartido/musculos.js).
//   - porLado: el peso apuntado es el de una mancuerna o un lado (el tonelaje se multiplica por 2).
//   - pesoCorporal: el peso apuntado es el lastre; la carga suma el peso corporal (dominadas y
//     fondos). Las flexiones y los fondos en banco no: solo mueven una parte del peso corporal.
// Los de cardio no llevan músculos: no cuentan en el volumen. El perfil de resistencia (D11) no
// está aquí: se rellena en el 13b con una lista que revisa David.
const P = (musculo) => ({ musculo, factor: 1 });
const S = (musculo) => ({ musculo, factor: 0.5 });

export const DETALLES_POR_PRESET = {
  // Pecho
  'banca-barra': { musculos: [P('pecho'), S('triceps'), S('deltoides-anterior')] },
  'banca-mancuernas': { musculos: [P('pecho'), S('triceps'), S('deltoides-anterior')], porLado: true },
  'inclinado-barra': { musculos: [P('pecho'), S('deltoides-anterior'), S('triceps')] },
  'inclinado-mancuernas': { musculos: [P('pecho'), S('deltoides-anterior'), S('triceps')], porLado: true },
  aperturas: { musculos: [P('pecho'), S('deltoides-anterior')], porLado: true },
  'cruces-polea': { musculos: [P('pecho'), S('deltoides-anterior')], porLado: true },
  'press-maquina-pecho': { musculos: [P('pecho'), S('triceps'), S('deltoides-anterior')] },
  'fondos-paralelas': { musculos: [P('pecho'), P('triceps'), S('deltoides-anterior')], pesoCorporal: true },
  flexiones: { musculos: [P('pecho'), S('triceps'), S('deltoides-anterior')] },
  // Espalda
  dominadas: { musculos: [P('dorsal'), S('biceps'), S('espalda-alta')], pesoCorporal: true },
  jalon: { musculos: [P('dorsal'), S('biceps'), S('espalda-alta')] },
  'remo-barra': { musculos: [P('dorsal'), P('espalda-alta'), S('biceps'), S('deltoides-posterior')] },
  'remo-mancuerna': { musculos: [P('dorsal'), S('espalda-alta'), S('biceps'), S('deltoides-posterior')], porLado: true },
  'remo-maquina': { musculos: [P('dorsal'), P('espalda-alta'), S('biceps'), S('deltoides-posterior')] },
  'remo-polea-baja': { musculos: [P('dorsal'), P('espalda-alta'), S('biceps'), S('deltoides-posterior')] },
  'pullover-polea': { musculos: [P('dorsal')] },
  'peso-muerto': { musculos: [P('gluteo'), P('isquios'), S('erectores'), S('espalda-alta')] },
  // Hombros
  'militar-barra': { musculos: [P('deltoides-anterior'), S('deltoides-lateral'), S('triceps')] },
  'militar-mancuernas': { musculos: [P('deltoides-anterior'), S('deltoides-lateral'), S('triceps')], porLado: true },
  'press-maquina-hombros': { musculos: [P('deltoides-anterior'), S('deltoides-lateral'), S('triceps')] },
  'laterales-mancuernas': { musculos: [P('deltoides-lateral'), S('espalda-alta')], porLado: true },
  'laterales-polea': { musculos: [P('deltoides-lateral'), S('espalda-alta')], porLado: true },
  frontales: { musculos: [P('deltoides-anterior'), S('pecho')], porLado: true },
  pajaros: { musculos: [P('deltoides-posterior'), S('espalda-alta')], porLado: true },
  'face-pull': { musculos: [P('deltoides-posterior'), S('espalda-alta')] },
  // Brazos
  'curl-barra': { musculos: [P('biceps'), S('antebrazo')] },
  'curl-mancuernas': { musculos: [P('biceps'), S('antebrazo')], porLado: true },
  'curl-martillo': { musculos: [P('biceps'), S('antebrazo')], porLado: true },
  'curl-polea': { musculos: [P('biceps'), S('antebrazo')] },
  'curl-predicador': { musculos: [P('biceps'), S('antebrazo')] },
  'triceps-polea': { musculos: [P('triceps')] },
  'press-frances': { musculos: [P('triceps')] },
  'fondos-banco': { musculos: [P('triceps'), S('pecho'), S('deltoides-anterior')] },
  'triceps-mancuerna': { musculos: [P('triceps')] },
  // Piernas
  sentadilla: { musculos: [P('cuadriceps'), P('gluteo'), S('aductores')] },
  'sentadilla-frontal': { musculos: [P('cuadriceps'), S('gluteo'), S('aductores')] },
  bulgara: { musculos: [P('cuadriceps'), P('gluteo'), S('aductores')], porLado: true },
  prensa: { musculos: [P('cuadriceps'), P('gluteo'), S('aductores')] },
  'extension-cuadriceps': { musculos: [P('cuadriceps')] },
  'femoral-tumbado': { musculos: [P('isquios'), S('gemelos')] },
  'femoral-sentado': { musculos: [P('isquios')] },
  rumano: { musculos: [P('isquios'), P('gluteo'), S('erectores')] },
  'hip-thrust': { musculos: [P('gluteo'), S('isquios')] },
  zancadas: { musculos: [P('cuadriceps'), P('gluteo'), S('aductores')], porLado: true },
  talones: { musculos: [P('gemelos')] },
  // Core
  plancha: { musculos: [P('abdomen')] },
  'plancha-lateral': { musculos: [P('abdomen')] },
  crunch: { musculos: [P('abdomen')] },
  'crunch-polea': { musculos: [P('abdomen')] },
  'elevacion-piernas': { musculos: [P('abdomen')] },
  rueda: { musculos: [P('abdomen')] },
  'russian-twist': { musculos: [P('abdomen')] },
};

// Los campos del ejercicio que salen de los detalles de un preset (vacío si no tiene).
export const camposDePreset = (presetId) => {
  const d = DETALLES_POR_PRESET[presetId];
  if (!d) return {};
  return {
    ...(d.musculos && { musculos: d.musculos }),
    cargaPorLado: Boolean(d.porLado),
    sumaPesoCorporal: Boolean(d.pesoCorporal),
  };
};
