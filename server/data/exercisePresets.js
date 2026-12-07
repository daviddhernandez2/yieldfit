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

import { derivarMusculos } from '../../compartido/acciones.js';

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
  // Bloque 13 (0067): el ejercicio de los erectores, en la variante con flexión y extensión de la
  // columna. Con la espalda recta, los erectores solo sujetan y es un ejercicio de glúteo e isquios.
  { presetId: 'extension-lumbar', nombre: 'Extensión lumbar en banco 45°', grupoMuscular: 'Espalda', tipo: 'Peso corporal' },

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
  { presetId: 'elevacion-piernas', nombre: 'Crunch inverso colgado', grupoMuscular: 'Core', tipo: 'Peso corporal' },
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
// Detalles de cada preset del bloque 13 (D2 y D3): sus acciones articulares, de las que salen los
// músculos (compartido/acciones.js → derivarMusculos), y su convención de carga. Van aparte, por
// presetId, para leerlos como una tabla. Se aplican al clonar (utils/presets.js) y, a los ejercicios
// que ya existen, con `npm run migrar:musculos`.
//   - principales (1 o 2): las acciones que el ejercicio busca cargar.
//   - secundarias: las demás acciones dinámicas. Las isométricas no se declaran (no cuentan).
//   - excepciones: solo con un estudio detrás, con su referencia.
//   - porLado: el peso apuntado es el de una mancuerna o un lado (el tonelaje se multiplica por 2).
//   - pesoCorporal: el peso apuntado es el lastre; la carga suma el peso corporal (dominadas y
//     fondos). Las flexiones y los fondos en banco no: solo mueven una parte del peso corporal.
// Los de cardio no llevan acciones: no cuentan en el volumen. Plancha y plancha lateral tampoco: son
// isométricas, así que se quedan sin mapa y cuentan en su grupo (Core). El perfil de resistencia
// (D11) va aparte, en PERFIL_POR_PRESET (al final del archivo).
const ADHH = 'aduccion-horizontal-hombro';
const FH = 'flexion-hombro';
const AB = 'abduccion-hombro';
const AH = 'abduccion-horizontal-hombro';
const EH = 'extension-hombro';
const ADH = 'aduccion-hombro';
const REH = 'rotacion-externa-hombro';
const RE = 'retraccion-escapular';
const EC = 'extension-codo';
const FC = 'flexion-codo';
const ER = 'extension-rodilla';
const FR = 'flexion-rodilla';
const ECA = 'extension-cadera';
const FCA = 'flexion-cadera';
const FP = 'flexion-plantar';
const FCO = 'flexion-columna';
const ECO = 'extension-columna';
const RCO = 'rotacion-columna';

// Bourne et al. (2017, Br J Sports Med 51:469-477): 10 semanas de extensión de cadera con la rodilla
// estirada (45°) hicieron crecer los isquios, más el bíceps femoral largo que el ejercicio nórdico.
// Con la rodilla estirada, los isquios trabajan como extensores de cadera de primera, no de apoyo.
const ISQUIOS_CON_RODILLA_ESTIRADA = { musculo: 'isquios', factor: 1, ref: 'Bourne et al. 2017' };

export const DETALLES_POR_PRESET = {
  // Pecho
  'banca-barra': { principales: [ADHH], secundarias: [EC] },
  'banca-mancuernas': { principales: [ADHH], secundarias: [EC], porLado: true },
  'inclinado-barra': { principales: [ADHH], secundarias: [FH, EC] },
  'inclinado-mancuernas': { principales: [ADHH], secundarias: [FH, EC], porLado: true },
  aperturas: { principales: [ADHH], porLado: true },
  'cruces-polea': { principales: [ADHH], porLado: true },
  'press-maquina-pecho': { principales: [ADHH], secundarias: [EC] },
  // El hombro pasa de extensión a neutro: es flexión del hombro, cuyo motor en la tabla es el
  // deltoides anterior, y el pecho queda de asistente (la limitación de un motor por acción).
  'fondos-paralelas': { principales: [EC, FH], pesoCorporal: true },
  flexiones: { principales: [ADHH], secundarias: [EC] },
  // Espalda
  // Agarre ancho: el hombro baja en el plano frontal (aducción). La retracción de la escápula que
  // acompaña no cuenta (DECISIONS 0070), así que la espalda alta no sale.
  dominadas: { principales: [ADH], secundarias: [FC], pesoCorporal: true },
  jalon: { principales: [ADH], secundarias: [FC] },
  // Remos: la retracción es la acción buscada, así que cuenta. Con barra, los codos van abiertos
  // (abducción horizontal); con mancuerna, máquina o polea, pegados (extensión del hombro).
  'remo-barra': { principales: [EH, RE], secundarias: [FC, AH] },
  'remo-mancuerna': { principales: [EH, RE], secundarias: [FC], porLado: true },
  'remo-maquina': { principales: [EH, RE], secundarias: [FC] },
  'remo-polea-baja': { principales: [EH, RE], secundarias: [FC] },
  'pullover-polea': { principales: [EH] },
  // Erectores y espalda alta solo sujetan (isométricos); los isquios salen por la regla de los
  // biarticulares, porque la rodilla también se extiende.
  'peso-muerto': { principales: [ECA], secundarias: [ER] },
  // Variante con la columna en movimiento (ver el preset). La cadera también se extiende, y con la
  // rodilla estirada los isquios son primarios, como en el rumano (Bourne et al. 2017).
  'extension-lumbar': { principales: [ECO, ECA], excepciones: [ISQUIOS_CON_RODILLA_ESTIRADA] },
  // Hombros
  'militar-barra': { principales: [FH], secundarias: [EC, AB] },
  'militar-mancuernas': { principales: [FH], secundarias: [EC, AB], porLado: true },
  'press-maquina-hombros': { principales: [FH], secundarias: [EC, AB] },
  'laterales-mancuernas': { principales: [AB], porLado: true },
  'laterales-polea': { principales: [AB], porLado: true },
  frontales: { principales: [FH], porLado: true },
  pajaros: { principales: [AH], secundarias: [RE], porLado: true },
  // La rotación externa la hace el manguito (fuera de los 16): se declara, pero no suma músculos.
  'face-pull': { principales: [AH], secundarias: [RE, FC, REH] },
  // Brazos
  'curl-barra': { principales: [FC] },
  'curl-mancuernas': { principales: [FC], porLado: true },
  'curl-martillo': { principales: [FC], porLado: true },
  'curl-polea': { principales: [FC] },
  'curl-predicador': { principales: [FC] },
  'triceps-polea': { principales: [EC] },
  'press-frances': { principales: [EC] },
  'fondos-banco': { principales: [EC], secundarias: [FH] },
  'triceps-mancuerna': { principales: [EC] },
  // Piernas: sentadilla, frontal, búlgara, prensa y zancadas mueven las mismas articulaciones, así
  // que tienen el mismo mapa (la frontal cambia el énfasis, no qué músculos se acortan).
  sentadilla: { principales: [ER, ECA] },
  'sentadilla-frontal': { principales: [ER, ECA] },
  bulgara: { principales: [ER, ECA], porLado: true },
  prensa: { principales: [ER, ECA] },
  'extension-cuadriceps': { principales: [ER] },
  'femoral-tumbado': { principales: [FR] },
  'femoral-sentado': { principales: [FR] },
  rumano: { principales: [ECA], excepciones: [ISQUIOS_CON_RODILLA_ESTIRADA] },
  'hip-thrust': { principales: [ECA] },
  zancadas: { principales: [ER, ECA], porLado: true },
  talones: { principales: [FP] },
  // Core. Plancha y plancha lateral: isométricas, sin mapa. En la rueda el abdomen sujeta
  // (isométrico) y lo que se mueve es el hombro.
  crunch: { principales: [FCO] },
  'crunch-polea': { principales: [FCO] },
  // Variante con retroversión pélvica (de ahí el nombre, "Crunch inverso colgado"): la columna se
  // flexiona y el abdomen es el motor. Sin retroversión solo se flexiona la cadera, cuyo motor, el
  // iliopsoas, no está entre los 16; por eso la flexión de cadera es secundaria y no suma músculos.
  'elevacion-piernas': { principales: [FCO], secundarias: [FCA] },
  rueda: { principales: [EH] },
  'russian-twist': { principales: [RCO] },
};

// Perfil de resistencia de cada preset (D11): la lista que aprobó David el 2026-12-07, con el press
// militar en medio (lo cambió al revisar su ficha). Agrupada por perfil, como la tabla de la D11,
// para compararlas de un vistazo. Los que allí llevan ⚠ tienen aquí el valor más común; su ficha
// (data/fichasPresets.js) dice cuándo cambiarlo. Sin perfil: los de cardio, las dos planchas
// (isométricas) y el russian twist.
// Se aplica al clonar (utils/presets.js) y, a los ejercicios que ya existen, con
// `npm run migrar:perfiles`. No va en camposDePreset: así migrar:musculos no toca el perfil.
const PRESETS_POR_PERFIL = {
  alargado: [
    'banca-barra', 'sentadilla', 'banca-mancuernas', 'inclinado-barra', 'inclinado-mancuernas',
    'aperturas', 'fondos-paralelas', 'flexiones', 'peso-muerto', 'curl-predicador', 'triceps-polea',
    'press-frances', 'fondos-banco', 'sentadilla-frontal', 'bulgara', 'prensa',
    'femoral-tumbado', 'femoral-sentado', 'rumano', 'zancadas', 'crunch', 'rueda',
  ],
  medio: [
    'curl-barra', 'dominadas', 'jalon', 'pullover-polea', 'extension-lumbar', 'militar-barra',
    'militar-mancuernas', 'curl-mancuernas', 'curl-martillo', 'triceps-mancuerna',
  ],
  acortado: [
    'hip-thrust', 'laterales-mancuernas', 'remo-barra', 'remo-mancuerna', 'frontales', 'pajaros',
    'extension-cuadriceps', 'elevacion-piernas',
  ],
  constante: [
    'remo-polea-baja', 'face-pull', 'cruces-polea', 'press-maquina-pecho', 'press-maquina-hombros',
    'remo-maquina', 'laterales-polea', 'curl-polea', 'talones', 'crunch-polea',
  ],
};
// La misma lista vista por preset: { 'banca-barra': 'alargado', ... }.
export const PERFIL_POR_PRESET = Object.fromEntries(
  Object.entries(PRESETS_POR_PERFIL).flatMap(([perfil, ids]) => ids.map((id) => [id, perfil]))
);
// Los ejemplos de la ayuda de cada perfil (models/Exercise.js → OPCIONES_PERFIL_RESISTENCIA) son
// los DOS PRIMEROS de su lista, por eso van delante y son de los que no llevan ⚠ en la D11. Salen de
// aquí para que la ayuda no pueda contradecir la lista (como pasó con "press" cuando el press
// militar pasó a medio).
const nombreDePreset = (presetId) => exercisePresets.find((p) => p.presetId === presetId).nombre;
export const EJEMPLOS_PERFIL = Object.fromEntries(
  Object.entries(PRESETS_POR_PERFIL).map(([perfil, ids]) => [perfil, ids.slice(0, 2).map((id) => nombreDePreset(id).toLowerCase())])
);
// Para las pruebas: cuántos presets hay en cada lista (un preset repetido no se vería en el objeto).
export const TAMANO_LISTAS_PERFIL = Object.fromEntries(
  Object.entries(PRESETS_POR_PERFIL).map(([perfil, ids]) => [perfil, ids.length])
);

// Los campos del ejercicio que salen de los detalles de un preset (vacío si no tiene).
export const camposDePreset = (presetId) => {
  const d = DETALLES_POR_PRESET[presetId];
  if (!d) return {};
  return {
    ...(d.principales && { musculos: derivarMusculos(d) }),
    cargaPorLado: Boolean(d.porLado),
    sumaPesoCorporal: Boolean(d.pesoCorporal),
  };
};
