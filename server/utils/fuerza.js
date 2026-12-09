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
import { MAX_REPS_PANEL, REPS_RECORD, SESIONES_1RM_ACTUAL, SESIONES_TENDENCIA_PANEL, ZONAS_INTENSIDAD, tendencia, zonaDeIntensidad } from '../../compartido/fuerza.js';
import { reducirSerie } from './progreso.js';

// Puntos de cada serie de la lista (para Comparar). Bastan para una gráfica de 300 px y así la
// respuesta no crece con años de historial. El detalle manda hasta 150, como el progreso.
export const PUNTOS_LISTA = 60;
export const PUNTOS_DETALLE = 150;

const redondear = (n, decimales = 2) => {
  const f = 10 ** decimales;
  return Math.round(n * f) / f;
};

// La tendencia (la recta de mínimos cuadrados) vive en compartido/fuerza.js desde el 13f: el panel de
// la sesión en curso la recalcula con la sesión de hoy. Se reexporta para las pruebas de aquí.
export { tendencia };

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
// `cuenta(sesion)`: qué sesiones del periodo entran (el filtro de lugar, bloque 19). El mejor 1RM de
// referencia sale de todas: un récord es tuyo en cualquier sitio.
// `hasta` (bloque 20, Personalizado): el final del periodo, o null para hasta hoy.
// Devuelve { series, zonas: [{ ...zona, series, porcentaje }] }.
export const distribucionIntensidad = (sesiones, id, desde, pesoEn, cuenta = () => true, hasta = null) => {
  const cuentas = ZONAS_INTENSIDAD.map(() => 0);
  let mejor = 0;
  let total = 0;
  const inicio = desde ? new Date(desde).getTime() : -Infinity;
  const fin = hasta ? new Date(hasta).getTime() : Infinity;
  for (const sesion of sesiones) {
    const t = new Date(sesion.fecha).getTime();
    if (t > fin) break; // de más antigua a más reciente: lo demás es posterior al periodo
    for (const ej of sesion.ejercicios) {
      if (String(ej.exerciseId) === id && ej.mejor1RM > mejor) mejor = ej.mejor1RM;
    }
    if (t < inicio || !(mejor > 0) || !cuenta(sesion)) continue;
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
//   hasta: final del periodo (Date; bloque 20, Personalizado), o null para hasta hoy. Los récords por
//          repeticiones siguen siendo de todo el historial: un récord es un récord.
//   fechaRecord: la fecha del último récord (esPR), o null.
//   pesoEn: (fecha) → kg o null (compartido/pesoCorporal.js → pesoEnFecha).
//   cuenta: (sesion) → si entra en el periodo; el filtro de lugar (bloque 19). Los récords por
//           repeticiones y la referencia de la intensidad son siempre de todas las sesiones.
// Devuelve null si el ejercicio no tiene ninguna sesión con 1RM en el periodo.
export const calcularDetalleFuerza = ({ sesiones, ejercicio, desde = null, hasta = null, fechaRecord = null, pesoEn = () => null, cuenta = () => true }) => {
  const id = String(ejercicio._id);
  const inicio = desde ? new Date(desde).getTime() : -Infinity;
  const fin = hasta ? new Date(hasta).getTime() : Infinity;
  const delPeriodo = sesiones.filter((s) => {
    const t = new Date(s.fecha).getTime();
    return t >= inicio && t <= fin && cuenta(s);
  });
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
    intensidad: distribucionIntensidad(sesiones, id, desde, pesoEn, cuenta, hasta),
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
