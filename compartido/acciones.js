// Acciones articulares (bloque 13, D2): de ellas salen los músculos de los presets. En vez de decidir
// el mapa de cada ejercicio a ojo, cada preset declara qué acciones hace y el mapa se deriva con
// derivarMusculos. Así dos ejercicios que mueven las mismas articulaciones tienen el mismo mapa.
//
// Para cada acción, su motor principal y sus asistentes. Un solo motor por acción es una
// simplificación consciente (DECISIONS 0067): el papel de un músculo puede cambiar con el ángulo de
// la articulación (el pecho en los fondos, por ejemplo), y la tabla no lo recoge.
export const ACCIONES = {
  'flexion-horizontal-hombro': { nombre: 'Flexión horizontal del hombro', motor: 'pecho', asistentes: ['deltoides-anterior'] },
  'flexion-hombro': { nombre: 'Flexión del hombro', motor: 'deltoides-anterior', asistentes: ['pecho'] },
  'abduccion-hombro': { nombre: 'Abducción del hombro', motor: 'deltoides-lateral', asistentes: [] },
  'abduccion-horizontal-hombro': { nombre: 'Abducción horizontal del hombro', motor: 'deltoides-posterior', asistentes: ['espalda-alta'] },
  'extension-hombro': { nombre: 'Extensión/aducción del hombro', motor: 'dorsal', asistentes: [] },
  'retraccion-escapular': { nombre: 'Retracción escapular', motor: 'espalda-alta', asistentes: [] },
  'extension-codo': { nombre: 'Extensión del codo', motor: 'triceps', asistentes: [] },
  'flexion-codo': { nombre: 'Flexión del codo', motor: 'biceps', asistentes: ['antebrazo'] },
  'extension-rodilla': { nombre: 'Extensión de rodilla', motor: 'cuadriceps', asistentes: [] },
  'flexion-rodilla': { nombre: 'Flexión de rodilla', motor: 'isquios', asistentes: ['gemelos'] },
  'extension-cadera': { nombre: 'Extensión de cadera', motor: 'gluteo', asistentes: ['isquios', 'aductores'] },
  'flexion-plantar': { nombre: 'Flexión plantar', motor: 'gemelos', asistentes: [] },
  'flexion-tronco': { nombre: 'Flexión del tronco', motor: 'abdomen', asistentes: [] },
  'extension-tronco': { nombre: 'Extensión del tronco', motor: 'erectores', asistentes: [] },
  'rotacion-tronco': { nombre: 'Rotación del tronco', motor: 'abdomen', asistentes: [] },
};

// Regla de los biarticulares: un músculo que se acorta en una articulación mientras se alarga en la
// otra apenas cambia de longitud y no cuenta. Cada par es [la acción que lo acorta, la que lo
// alarga]: si el ejercicio declara las dos, el músculo sale del mapa. Solo isquios y gemelos, los dos
// grupos que son casi enteros biarticulares; bíceps, tríceps y cuádriceps tienen cabezas que cruzan
// una sola articulación (braquial, vastos) y sí cambian de longitud.
//   - Isquios: extienden la cadera y, con la rodilla extendiéndose, se alargan. Es la sentadilla, y
//     coincide con Kubo et al. (2019): en 10 semanas de sentadilla no crecieron.
//   - Gemelos: hacen la flexión plantar y, con la rodilla extendiéndose, se alargan.
export const BIARTICULARES = {
  isquios: [['extension-cadera', 'extension-rodilla']],
  gemelos: [['flexion-plantar', 'extension-rodilla']],
};

// Los músculos de un ejercicio a partir de sus acciones:
//   - principales (1 o 2): las que el ejercicio busca cargar. Su motor es primario (factor 1).
//   - secundarias: las demás acciones dinámicas. Su motor es secundario (0,5), igual que los
//     asistentes de las principales. Los asistentes de las secundarias no cuentan.
//   - excepciones: [{ musculo, factor }], solo con un estudio detrás (anotado donde se declaran).
//     Fijan el factor de un músculo, o lo añaden, después de aplicar las reglas.
// Las acciones isométricas no se declaran: un músculo que solo sujeta no cuenta.
// Devuelve [{ musculo, factor }], primarios primero y en el orden de las acciones.
export const derivarMusculos = ({ principales = [], secundarias = [], excepciones = [] }) => {
  const declaradas = new Set([...principales, ...secundarias]);
  const factores = new Map();
  const poner = (musculo, factor) => {
    // Si un músculo sale como primario y como secundario, se queda con el mayor.
    if ((factores.get(musculo) ?? 0) < factor) factores.set(musculo, factor);
  };
  for (const id of principales) poner(ACCIONES[id].motor, 1);
  for (const id of principales) for (const m of ACCIONES[id].asistentes) poner(m, 0.5);
  for (const id of secundarias) poner(ACCIONES[id].motor, 0.5);

  for (const [musculo, pares] of Object.entries(BIARTICULARES)) {
    if (pares.some(([acorta, alarga]) => declaradas.has(acorta) && declaradas.has(alarga))) {
      factores.delete(musculo);
    }
  }
  for (const { musculo, factor } of excepciones) factores.set(musculo, factor);

  const lista = [...factores].map(([musculo, factor]) => ({ musculo, factor }));
  return [...lista.filter((m) => m.factor === 1), ...lista.filter((m) => m.factor !== 1)];
};

// ¿Qué falla en las acciones de un preset? null si está bien (la prueba de los presets lo usa).
export const errorAcciones = ({ principales, secundarias = [], excepciones = [] }) => {
  if (!Array.isArray(principales) || principales.length < 1 || principales.length > 2) {
    return 'Hacen falta 1 o 2 acciones principales';
  }
  const todas = [...principales, ...secundarias];
  const desconocida = todas.find((id) => !ACCIONES[id]);
  if (desconocida) return `Acción desconocida: ${desconocida}`;
  if (new Set(todas).size !== todas.length) return 'Una acción no puede estar dos veces';
  if (excepciones.some((e) => !e.ref)) return 'Cada excepción necesita su referencia';
  return null;
};
