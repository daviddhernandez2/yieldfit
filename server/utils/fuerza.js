// Estadísticas de fuerza (bloque 13e): la lista de ejercicios de la sección Fuerza de Inicio y el
// detalle de uno. Funciones puras: reciben lo que el controlador ya ha leído de la base y devuelven
// números. Prueba en fuerza.test.js.
//
// De dónde sale cada cosa:
//   - El 1RM de cada sesión es `mejor1RM`, que ya se guarda al registrarla (compartido/unaRM.js).
//     Aquí no se recalcula; solo se ordena y se resume.
//   - El récord es `Exercise.record1RM`, la misma marca de la píldora PR (bloque 4b).
//   - Las series (peso, reps, RPE) solo se leen en el detalle de UN ejercicio: los récords por
//     repeticiones, la intensidad y el esfuerzo las necesitan.

import { esCalentamiento } from '../../compartido/series.js';
import { MAX_REPS_PANEL, REPS_RECORD, SESIONES_1RM_ACTUAL, SESIONES_TENDENCIA_PANEL, ZONAS_INTENSIDAD, zonaDeIntensidad } from '../../compartido/fuerza.js';
import { reducirSerie } from './progreso.js';

const DIA_MS = 24 * 60 * 60 * 1000;
// Días de un mes medio (365,25 / 12): la tendencia se da en kg al mes.
const DIAS_MES = 30.44;
// Puntos de cada serie de la lista (para Comparar). Bastan para una gráfica de 300 px y así la
// respuesta no crece con años de historial. El detalle manda hasta 150, como el progreso.
export const PUNTOS_LISTA = 60;
export const PUNTOS_DETALLE = 150;

const redondear = (n, decimales = 2) => {
  const f = 10 ** decimales;
  return Math.round(n * f) / f;
};

// Tendencia de una serie [{ fecha, valor }] (de más antigua a más reciente): la recta que mejor
// se ajusta a TODOS los puntos (mínimos cuadrados), y no el primer día contra el último, que
// depende de un solo día bueno o malo.
//   - kgMes: la pendiente de la recta, en kg al mes.
//   - porcentaje: cuánto sube la recta entre el primer y el último día, en % de donde empieza.
//   - recta: sus dos extremos, [{ fecha, valor }] del primer y el último día (la línea discontinua
//     de la gráfica; se calcula aquí, con todos los puntos, y no en el cliente con los reducidos).
// null con menos de dos días distintos: con un solo día no hay recta.
export const tendencia = (puntos) => {
  if (!puntos || puntos.length < 2) return null;
  const t0 = new Date(puntos[0].fecha).getTime();
  const xs = puntos.map((p) => (new Date(p.fecha).getTime() - t0) / DIA_MS);
  const ys = puntos.map((p) => p.valor);
  const n = puntos.length;
  const xMedia = xs.reduce((a, b) => a + b, 0) / n;
  const yMedia = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - xMedia) * (ys[i] - yMedia);
    den += (xs[i] - xMedia) ** 2;
  }
  if (den === 0) return null; // todos el mismo día
  const pendiente = num / den; // kg por día
  const inicio = yMedia + pendiente * (xs[0] - xMedia);
  const fin = yMedia + pendiente * (xs[n - 1] - xMedia);
  return {
    kgMes: redondear(pendiente * DIAS_MES),
    porcentaje: inicio > 0 ? redondear(((fin - inicio) / inicio) * 100) : null,
    recta: [
      { fecha: puntos[0].fecha, valor: redondear(inicio) },
      { fecha: puntos[n - 1].fecha, valor: redondear(fin) },
    ],
  };
};

// El 1RM "actual": el mejor de las últimas SESIONES_1RM_ACTUAL sesiones.
export const actualDe = (puntos) => {
  if (!puntos?.length) return null;
  return Math.max(...puntos.slice(-SESIONES_1RM_ACTUAL).map((p) => p.valor));
};

// La serie del 1RM de un ejercicio en unas sesiones: un punto por sesión con su mejor1RM. Si el
// ejercicio sale dos veces en la misma sesión, cuenta el mejor. Sin 1RM (null: cardio, o con peso
// corporal y sin ningún registro de peso) o 0 (series sin peso), la sesión no da punto.
const serieDe1RM = (sesiones, id) => {
  const puntos = [];
  for (const sesion of sesiones) {
    let mejor = 0;
    for (const ej of sesion.ejercicios) {
      if (String(ej.exerciseId) === id && ej.mejor1RM > mejor) mejor = ej.mejor1RM;
    }
    if (mejor > 0) puntos.push({ fecha: sesion.fecha, valor: mejor });
  }
  return puntos;
};

// Lo que se enseña de un ejercicio en la lista y en la tarjeta principal.
//   - record: Exercise.record1RM (de todo el historial). Si aún no existe, el mejor del periodo.
//   - distanciaRecord: cuánto está el actual por debajo del récord, en %.
const resumir = (puntos, record) => {
  const actual = actualDe(puntos);
  const marca = record ?? Math.max(...puntos.map((p) => p.valor));
  const t = tendencia(puntos);
  const distancia = marca > 0 ? Math.max(0, ((marca - actual) / marca) * 100) : 0;
  return {
    sesiones: puntos.length,
    actual,
    kgMes: t?.kgMes ?? null,
    cambio: t?.porcentaje ?? null,
    record: marca,
    distanciaRecord: redondear(distancia, 1),
    // Igualar cuenta como estar en el récord (con margen por el redondeo a 2 decimales).
    enRecord: actual >= marca - 0.005,
  };
};

// La lista de la sección Fuerza.
//   sesiones: las del periodo, de más antigua a más reciente, con { fecha, ejercicios: [{ exerciseId,
//             mejor1RM }] }.
//   ejercicios: los de fuerza que existen hoy, [{ _id, nombre, presetId, grupoMuscular, record1RM }].
//               Los borrados no salen (como en el progreso, 0020).
//   fechasRecord: Map(exerciseId → fecha del último récord), de las sesiones con esPR.
// Devuelve los ejercicios con alguna sesión en el periodo, los más entrenados primero (y, a igual
// número de sesiones, por nombre), cada uno con su serie reducida a PUNTOS_LISTA para Comparar.
export const calcularListaFuerza = ({ sesiones, ejercicios, fechasRecord = new Map() }) => {
  const lista = [];
  for (const ej of ejercicios) {
    const id = String(ej._id);
    const puntos = serieDe1RM(sesiones, id);
    if (puntos.length === 0) continue;
    lista.push({
      exerciseId: id,
      nombre: ej.nombre,
      presetId: ej.presetId ?? null,
      grupoMuscular: ej.grupoMuscular ?? null,
      ...resumir(puntos, ej.record1RM ?? null),
      fechaRecord: fechasRecord.get(id) ?? null,
      puntos: reducirSerie(puntos, PUNTOS_LISTA),
    });
  }
  return lista.sort((a, b) => b.sesiones - a.sesiones || a.nombre.localeCompare(b.nombre, 'es'));
};

// --- Detalle de un ejercicio ---

// Las series de un ejercicio en una sesión que cuentan para los récords, la intensidad y el
// esfuerzo: sin calentamientos y con reps. `carga` es el peso que movió de verdad: el de la serie
// más el peso corporal ese día en dominadas y fondos (igual que en el 1RM, D3). En esos, sin ningún
// registro de peso no hay carga y la serie no cuenta.
const seriesQueCuentan = (sesion, id, pesoEn) => {
  const series = [];
  for (const ej of sesion.ejercicios) {
    if (String(ej.exerciseId) !== id) continue;
    const corporal = ej.sumaPesoCorporalSnapshot ? pesoEn(sesion.fecha) : 0;
    if (corporal === null) continue;
    for (const s of ej.sets ?? []) {
      if (esCalentamiento(s) || !(Number(s.reps) > 0)) continue;
      series.push({ carga: (Number(s.peso) || 0) + corporal, reps: Number(s.reps), rpe: s.rpe ?? null });
    }
  }
  return series;
};

// Récords por repeticiones, de todo el historial: para cada N de REPS_RECORD, el mayor peso
// levantado en una serie de al menos N reps, y cuándo se levantó por primera vez. Sin ninguna
// serie así, peso y fecha null.
export const recordsPorReps = (sesiones, id, pesoEn) => {
  const mejores = REPS_RECORD.map((reps) => ({ reps, peso: null, fecha: null }));
  for (const sesion of sesiones) {
    for (const s of seriesQueCuentan(sesion, id, pesoEn)) {
      if (!(s.carga > 0)) continue;
      for (const m of mejores) {
        // Estrictamente mayor: con un empate se queda la fecha más antigua, la primera vez.
        if (s.reps >= m.reps && (m.peso === null || s.carga > m.peso)) {
          m.peso = redondear(s.carga);
          m.fecha = sesion.fecha;
        }
      }
    }
  }
  return mejores;
};

// La intensidad de las series del periodo: cada serie, en % del mejor 1RM que tenías ese día (el
// mejor de todas tus sesiones hasta esa, incluida). Por eso necesita el historial de antes del
// periodo: sin él, el primer día del periodo cada serie mediría contra sí misma.
// Devuelve { series, zonas: [{ ...zona, series, porcentaje }] }.
export const distribucionIntensidad = (sesiones, id, desde, pesoEn) => {
  const cuentas = ZONAS_INTENSIDAD.map(() => 0);
  let mejor = 0;
  let total = 0;
  const inicio = desde ? new Date(desde).getTime() : -Infinity;
  for (const sesion of sesiones) {
    for (const ej of sesion.ejercicios) {
      if (String(ej.exerciseId) === id && ej.mejor1RM > mejor) mejor = ej.mejor1RM;
    }
    if (new Date(sesion.fecha).getTime() < inicio || !(mejor > 0)) continue;
    for (const s of seriesQueCuentan(sesion, id, pesoEn)) {
      if (!(s.carga > 0)) continue;
      cuentas[zonaDeIntensidad((s.carga / mejor) * 100)]++;
      total++;
    }
  }
  return {
    series: total,
    zonas: ZONAS_INTENSIDAD.map((z, i) => ({
      ...z,
      series: cuentas[i],
      porcentaje: total ? redondear((cuentas[i] / total) * 100, 1) : 0,
    })),
  };
};

// El esfuerzo de cada sesión: la media del RPE de sus series que cuentan y tienen RPE. Las sesiones
// sin ningún RPE no dan punto. Siempre RPE (el RIR, 10 − RPE, lo calcula quien lo enseña).
export const esfuerzoPorSesion = (sesiones, id, pesoEn) => {
  const puntos = [];
  for (const sesion of sesiones) {
    const rpes = seriesQueCuentan(sesion, id, pesoEn)
      .map((s) => s.rpe)
      .filter((r) => r !== null);
    if (rpes.length) puntos.push({ fecha: sesion.fecha, valor: redondear(rpes.reduce((a, b) => a + b, 0) / rpes.length, 1) });
  }
  return puntos;
};

// La fuerza relativa: el 1RM de cada sesión entre el peso corporal de ese día. null si no hay
// ningún registro de peso.
export const fuerzaRelativa = (puntos, pesoEn) => {
  if (pesoEn(new Date()) === null) return null;
  return puntos.map((p) => ({ fecha: p.fecha, valor: redondear(p.valor / pesoEn(p.fecha)) }));
};

// El detalle de un ejercicio.
//   sesiones: TODAS las sesiones con este ejercicio (de más antigua a más reciente), con sus series:
//             los récords por repeticiones son de todo el historial y la intensidad necesita el
//             mejor 1RM de antes del periodo.
//   ejercicio: { _id, nombre, presetId, grupoMuscular, record1RM }.
//   desde: inicio del periodo (Date), o null para todo el historial.
//   fechaRecord: la fecha del último récord (esPR), o null.
//   pesoEn: (fecha) → kg o null (compartido/pesoCorporal.js → pesoEnFecha).
// Devuelve null si el ejercicio no tiene ninguna sesión con 1RM en el periodo.
export const calcularDetalleFuerza = ({ sesiones, ejercicio, desde = null, fechaRecord = null, pesoEn = () => null }) => {
  const id = String(ejercicio._id);
  const inicio = desde ? new Date(desde).getTime() : -Infinity;
  const delPeriodo = sesiones.filter((s) => new Date(s.fecha).getTime() >= inicio);
  const puntos = serieDe1RM(delPeriodo, id);
  if (puntos.length === 0) return null;
  const relativa = fuerzaRelativa(puntos, pesoEn);
  return {
    exerciseId: id,
    nombre: ejercicio.nombre,
    presetId: ejercicio.presetId ?? null,
    grupoMuscular: ejercicio.grupoMuscular ?? null,
    ...resumir(puntos, ejercicio.record1RM ?? null),
    fechaRecord,
    recta: tendencia(puntos)?.recta ?? [],
    // Las gráficas reciben como mucho PUNTOS_DETALLE puntos; la tendencia y el actual se
    // calculan antes, con todos.
    puntos: reducirSerie(puntos, PUNTOS_DETALLE),
    recordsPorReps: recordsPorReps(sesiones, id, pesoEn),
    intensidad: distribucionIntensidad(sesiones, id, desde, pesoEn),
    relativa: relativa && reducirSerie(relativa, PUNTOS_DETALLE),
    esfuerzo: reducirSerie(esfuerzoPorSesion(delPeriodo, id, pesoEn), PUNTOS_DETALLE),
  };
};

// --- Panel de datos de la sesión en curso (13f) ---

// La mejor marca real para cada número de reps de 1 a `max`: posición i = el mayor peso levantado en
// una serie de al menos i + 1 reps (null si no hay ninguna), como recordsPorReps pero para todas las
// reps. Así el cliente busca la de las reps de hoy sin volver a preguntar.
export const mejoresPorReps = (sesiones, id, pesoEn, max = MAX_REPS_PANEL) => {
  const mejores = Array(max).fill(null);
  for (const sesion of sesiones) {
    for (const s of seriesQueCuentan(sesion, id, pesoEn)) {
      if (!(s.carga > 0)) continue;
      const hasta = Math.min(s.reps, max);
      for (let i = 0; i < hasta; i++) if (mejores[i] === null || s.carga > mejores[i]) mejores[i] = redondear(s.carga);
    }
  }
  return mejores;
};

// El 1RM de las últimas `n` sesiones con el ejercicio, [{ fecha, valor }] de más antigua a más
// reciente: la línea de la tendencia. `sesiones`, de más antigua a más reciente.
export const ultimos1RM = (sesiones, id, n = SESIONES_TENDENCIA_PANEL) => {
  const puntos = [];
  for (const sesion of sesiones) {
    const valor = Math.max(0, ...sesion.ejercicios.filter((ej) => String(ej.exerciseId) === id).map((ej) => ej.mejor1RM ?? 0));
    if (valor > 0) puntos.push({ fecha: sesion.fecha, valor });
  }
  return puntos.slice(-n);
};
