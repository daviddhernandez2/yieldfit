// Acciones articulares (bloque 13, D2): de ellas salen los músculos de los presets. En vez de decidir
// el mapa de cada ejercicio a ojo, cada preset declara qué acciones hace y el mapa se deriva con
// derivarMusculos. Así dos ejercicios que mueven las mismas articulaciones tienen el mismo mapa.
//
// Para cada acción, su plano (o "escapulotorácica" si es de la escápula), su motor principal y sus
// asistentes. Un solo motor por acción es una simplificación consciente (DECISIONS 0067): el papel
// de un músculo puede cambiar con el ángulo de la articulación (el pecho en los fondos, por
// ejemplo), y la tabla no lo recoge.
//
// motor null: el músculo que la hace no está entre los 16 de la app (el manguito rotador en las
// rotaciones del hombro, el iliopsoas en la flexión de cadera). La acción existe para describir bien
// el ejercicio, pero no da ningún primario; sus asistentes sí cuentan si es principal.
//
// Revisión biomecánica del 2026-12-07 (DECISIONS 0070): extensión y aducción del hombro separadas,
// el grupo escapulotorácico y su regla (abajo), el tronco pasa a columna, y acciones nuevas que hoy
// no usa ningún preset (flexión y abducción de cadera, rotaciones del hombro, flexión lateral).
export const ACCIONES = {
  // Hombro (glenohumeral)
  'flexion-hombro': { nombre: 'Flexión del hombro', plano: 'sagital', motor: 'deltoides-anterior', asistentes: ['pecho'] },
  // Deltoides posterior de asistente: es extensor de verdad, y así cuenta en los remos de codos
  // pegados, el pullover y la rueda (decisión de David, 2026-12-07).
  'extension-hombro': { nombre: 'Extensión del hombro', plano: 'sagital', motor: 'dorsal', asistentes: ['deltoides-posterior'] },
  'aduccion-hombro': { nombre: 'Aducción del hombro', plano: 'frontal', motor: 'dorsal', asistentes: [] },
  'abduccion-hombro': { nombre: 'Abducción del hombro', plano: 'frontal', motor: 'deltoides-lateral', asistentes: [] },
  'aduccion-horizontal-hombro': { nombre: 'Aducción horizontal del hombro (flexión horizontal)', plano: 'transversal', motor: 'pecho', asistentes: ['deltoides-anterior'] },
  // Sin la espalda alta de asistente: la retracción que la acompaña es de la escápula (regla de abajo).
  'abduccion-horizontal-hombro': { nombre: 'Abducción horizontal del hombro', plano: 'transversal', motor: 'deltoides-posterior', asistentes: [] },
  'rotacion-externa-hombro': { nombre: 'Rotación externa del hombro', plano: 'transversal', motor: null, asistentes: ['deltoides-posterior'] },
  'rotacion-interna-hombro': { nombre: 'Rotación interna del hombro', plano: 'transversal', motor: null, asistentes: ['pecho', 'dorsal', 'deltoides-anterior'] },
  // Escápula. Regla (DECISIONS 0070): el movimiento de la escápula que ACOMPAÑA a una acción del
  // hombro no se declara (la retracción al bajar en una dominada, la rotación al subir en un press
  // militar). Solo se declara cuando es la acción buscada: la retracción en remos, pájaros y face
  // pull; la elevación en encogimientos.
  'retraccion-escapular': { nombre: 'Retracción escapular', plano: 'escapulotorácica', motor: 'espalda-alta', asistentes: [] },
  'elevacion-escapular': { nombre: 'Elevación escapular', plano: 'escapulotorácica', motor: 'espalda-alta', asistentes: [] },
  // Codo
  'flexion-codo': { nombre: 'Flexión del codo', plano: 'sagital', motor: 'biceps', asistentes: ['antebrazo'] },
  'extension-codo': { nombre: 'Extensión del codo', plano: 'sagital', motor: 'triceps', asistentes: [] },
  // Cadera. En la flexión, el recto femoral (parte del cuádriceps) ayuda al iliopsoas.
  'flexion-cadera': { nombre: 'Flexión de cadera', plano: 'sagital', motor: null, asistentes: ['cuadriceps'] },
  'extension-cadera': { nombre: 'Extensión de cadera', plano: 'sagital', motor: 'gluteo', asistentes: ['isquios', 'aductores'] },
  'abduccion-cadera': { nombre: 'Abducción de cadera', plano: 'frontal', motor: 'gluteo', asistentes: [] },
  // Rodilla y tobillo
  'extension-rodilla': { nombre: 'Extensión de rodilla', plano: 'sagital', motor: 'cuadriceps', asistentes: [] },
  'flexion-rodilla': { nombre: 'Flexión de rodilla', plano: 'sagital', motor: 'isquios', asistentes: ['gemelos'] },
  'flexion-plantar': { nombre: 'Flexión plantar', plano: 'sagital', motor: 'gemelos', asistentes: [] },
  // Columna (antes "tronco")
  'flexion-columna': { nombre: 'Flexión de la columna', plano: 'sagital', motor: 'abdomen', asistentes: [] },
  'extension-columna': { nombre: 'Extensión de la columna', plano: 'sagital', motor: 'erectores', asistentes: [] },
  'rotacion-columna': { nombre: 'Rotación de la columna', plano: 'transversal', motor: 'abdomen', asistentes: [] },
  // El cuadrado lumbar va dentro de "erectores" (compartido/musculos.js).
  'flexion-lateral-columna': { nombre: 'Flexión lateral de la columna', plano: 'frontal', motor: 'abdomen', asistentes: ['erectores'] },
};

export const PLANOS = ['sagital', 'frontal', 'transversal', 'escapulotorácica'];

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
  // motor null (manguito, iliopsoas): no da ningún músculo.
  for (const id of principales) if (ACCIONES[id].motor) poner(ACCIONES[id].motor, 1);
  for (const id of principales) for (const m of ACCIONES[id].asistentes) poner(m, 0.5);
  for (const id of secundarias) if (ACCIONES[id].motor) poner(ACCIONES[id].motor, 0.5);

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
  if (!principales.some((id) => ACCIONES[id].motor)) return 'Hace falta una principal con motor (si no, no hay primario)';
  return null;
};

// "Por qué estos músculos" (13b, revisión del 2026-12-07): el mapa explicado acción por acción, para
// la pestaña Músculos del ejercicio. Recibe lo mismo que derivarMusculos (las acciones del preset,
// que el servidor manda en el detalle) y devuelve:
//   - acciones: [{ id, nombre, plano, rol: 'principal' | 'secundaria', da: [{ musculo, factor }] }].
//     `da` sigue las mismas reglas que derivarMusculos (motor de las principales 1, sus asistentes
//     0,5, motor de las secundarias 0,5), sin los músculos que la regla de los biarticulares quita:
//     así lo que se lee por acción nunca contradice el mapa.
//   - quitados: músculos que una acción daría pero quita la regla de los biarticulares (los isquios
//     de la sentadilla). La interfaz explica por qué no están.
//   - excepciones: las del preset tal cual ({ musculo, factor, ref }), para citar el estudio.
// Que un mismo músculo salga en dos acciones (con factores distintos) es correcto: en el mapa se
// queda con el mayor, como en derivarMusculos.
export const explicarMusculos = ({ principales = [], secundarias = [], excepciones = [] }) => {
  const declaradas = new Set([...principales, ...secundarias]);
  const quitadosPorRegla = new Set(
    Object.entries(BIARTICULARES)
      .filter(([, pares]) => pares.some(([acorta, alarga]) => declaradas.has(acorta) && declaradas.has(alarga)))
      .map(([musculo]) => musculo),
  );
  // Una excepción fija el músculo después de las reglas: si lo vuelve a poner, ya no está "quitado".
  const conExcepcion = new Set(excepciones.map((e) => e.musculo));
  const quitados = new Set();
  const filtrar = (lista) => lista.filter(({ musculo }) => {
    if (!quitadosPorRegla.has(musculo) || conExcepcion.has(musculo)) return true;
    quitados.add(musculo);
    return false;
  });

  const accion = (id, rol) => {
    const { nombre, plano, motor, asistentes } = ACCIONES[id];
    const da = rol === 'principal'
      ? [...(motor ? [{ musculo: motor, factor: 1 }] : []), ...asistentes.map((m) => ({ musculo: m, factor: 0.5 }))]
      : (motor ? [{ musculo: motor, factor: 0.5 }] : []);
    return { id, nombre, plano, rol, da: filtrar(da) };
  };
  return {
    acciones: [...principales.map((id) => accion(id, 'principal')), ...secundarias.map((id) => accion(id, 'secundaria'))],
    quitados: [...quitados],
    excepciones,
  };
};
