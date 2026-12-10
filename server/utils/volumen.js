// Volumen de entrenamiento (bloque 13d, tarjeta Volumen del design system). Puro: recibe las
// sesiones, los ejercicios y la zona horaria y no toca la base de datos (pruebas en volumen.test.js).
// La consulta, en controllers/estadisticasController.js (volumen).
//
// Qué cuenta (D2 del bloque 13):
//   - Solo las series de fuerza que no son calentamiento y tienen reps.
//   - Cada serie suma su factor a cada músculo del ejercicio: 1 al primario, 0,5 al secundario
//     (método fraccionado).
//   - Los músculos y el perfil se leen del ejercicio de HOY, no de un snapshot: son una
//     clasificación, y corregirla corrige también el volumen pasado (comentario de Exercise.musculos).
//   - Un ejercicio sin mapa de músculos está "sin detallar": cuenta aparte, en su grupo muscular, y
//     no se adivina a qué músculos va.
//   - Un ejercicio borrado no cuenta, como en el progreso (0020).
// Las semanas empiezan en lunes y los días son los de la zona del usuario, como la Racha.
//
// El periodo (revisión del 13d): una semana (`semana` semanas antes de la actual) o un rango de N
// semanas (4, 13, 26 o 52, compartido/volumen.js → PERIODOS_VOLUMEN). Un rango son las N semanas
// COMPLETAS anteriores: la de hoy, a medias, bajaría la media. Con un rango, las series son la
// MEDIA SEMANAL (lo único comparable con la referencia de 10–20) y el tonelaje, el total.

import { diaLocal, lunesDe, sumarDias } from './actividad.js';
import { cuentaParaVolumen, sumarAporte, semanasGraficaTonelaje } from '../../compartido/volumen.js';

// Semanas de la tendencia de cada músculo (las barras del detalle) como mínimo; con un rango más
// largo, las del rango (26 o 52).
export const SEMANAS_TENDENCIA = 12;

// La última semana del periodo (0 = esta): con una semana, la elegida; con un rango, la pasada o,
// desde el bloque 20 (Personalizado), la que diga `semana`. Un rango nunca incluye la de hoy, que va
// a medias: `semana` 0 con un rango es la pasada (lo que mandan los clientes de antes del 20).
export const ultimaSemanaDelPeriodo = (semana, semanas) => (semanas === 1 ? semana : Math.max(semana, 1));

// Cuántas semanas tiene la tendencia de cada músculo: las del periodo y, si son menos, 12.
const semanasDeTendencia = (semanas) => Math.max(semanas, SEMANAS_TENDENCIA);

// Cuántas semanas se leen (bloque 13h): las del tonelaje, que son el periodo y el anterior del mismo
// largo (2N, como mínimo 12 y como mucho 104). Siempre cubren la tendencia (N o 12).
const semanasDeLectura = semanasGraficaTonelaje;

const cuenta = cuentaParaVolumen;
const deFuerza = (ej) => ej.trackingSnapshot !== 'tiempo_distancia';

// El lunes de la semana que se ve: `semana` semanas antes de la actual (0 = esta).
export const lunesDeSemana = (semana, zona, ahora = new Date()) => sumarDias(lunesDe(diaLocal(ahora, zona)), -7 * semana);

// Desde qué instante hay que leer sesiones para el periodo, su tendencia y el periodo anterior (el
// tonelaje): un día antes del primer lunes (la frontera de la zona horaria), hasta un día después del
// último domingo.
export const ventanaDeLectura = (semana, zona, ahora = new Date(), semanas = 1) => {
  const lunes = lunesDeSemana(ultimaSemanaDelPeriodo(semana, semanas), zona, ahora);
  const primero = sumarDias(lunes, -7 * (semanasDeLectura(semanas) - 1));
  return { desde: new Date(`${sumarDias(primero, -1)}T00:00:00Z`), hasta: new Date(`${sumarDias(lunes, 8)}T00:00:00Z`) };
};

// El periodo y la tendencia de cada músculo.
//   sesiones: [{ fecha, ejercicios: [{ exerciseId, trackingSnapshot, sumaPesoCorporalSnapshot?,
//     sets: [{ peso, reps, tipoSerie }] }] }]
//   ejercicios: Map id → { nombre, musculos?: [{ musculo, factor }], grupoMuscular, perfilResistencia?,
//     cargaPorLado, sumaPesoCorporal }
//   musculos: los valores de los 16 músculos, en el orden en que se muestran.
//   perfiles: los valores de perfil de resistencia.
//   semana: con una semana, cuál (0 = esta); semanas: 1 o el largo del rango.
//   pesoEn: (fecha) → kg o null, el peso corporal para el tonelaje (calcularTonelaje).
// Devuelve:
//   { periodo: { semanas, inicio, fin, sesiones, series }, semanas: [lunes × max(N, 12)],
//     musculos: [{ musculo, series, dias, tendencia: [× max(N, 12)], ejercicios: [{ exerciseId,
//       nombre, series, factor, aporte }], perfiles: { <perfil>: series, sinClasificar } }],
//     sinDetallar: [{ grupoMuscular, series, ejercicios: [nombre] }],
//     perfiles: { <perfil>: series, sinClasificar },
//     tonelaje: [{ exerciseId, nombre, kg, anterior, semanas: [kg × L] }],
//     tonelajeTotal: { kg, anterior, semanas: [lunes × L] } }
// L = semanasGraficaTonelaje(N): el periodo y el anterior (calcularTonelaje).
// Las series son fraccionadas (12,5) y, con un rango, la media semanal (11,33): también
// ejercicios[].series, que con una semana son series de verdad. `dias`, los días distintos del
// periodo; periodo.series, las series de verdad (de media con un rango). El tonelaje es el total.
export const calcularVolumen = ({ sesiones, ejercicios, musculos, perfiles, zona, semana = 0, semanas: largo = 1, ahora = new Date(), pesoEn }) => {
  const lunes = lunesDeSemana(ultimaSemanaDelPeriodo(semana, largo), zona, ahora);
  const total = semanasDeTendencia(largo);
  const leidas = semanasDeLectura(largo);
  // Todas las semanas leídas, de la más antigua a la última del periodo; la tendencia son las
  // `total` últimas y lo de antes solo cuenta para el tonelaje del periodo anterior.
  const todas = Array.from({ length: leidas }, (_, i) => sumarDias(lunes, -7 * (leidas - 1 - i)));
  const semanas = todas.slice(leidas - total);
  const posicionLeida = new Map(todas.map((l, i) => [l, i]));
  const primeraDelPeriodo = total - largo;
  const vacioPerfiles = () => Object.fromEntries([...perfiles, 'sinClasificar'].map((p) => [p, 0]));

  const porMusculo = new Map(
    musculos.map((m) => [m, { musculo: m, series: 0, dias: new Set(), tendencia: Array(SEMANAS_TENDENCIA).fill(0), ejercicios: new Map(), perfiles: vacioPerfiles() }])
  );
  const sinDetallar = new Map();
  const perfilesSemana = vacioPerfiles();
  let sesionesSemana = 0;
  let seriesSemana = 0;

  const semanaLeida = new Map(); // sesión → su semana entre las leídas, para el tonelaje
  for (const sesion of sesiones) {
    const dia = diaLocal(new Date(sesion.fecha), zona);
    const leida = posicionLeida.get(lunesDe(dia));
    if (leida === undefined) continue; // fuera de las semanas leídas (el margen de la consulta)
    semanaLeida.set(sesion, leida);
    const posicion = leida - (leidas - total); // en la tendencia
    if (posicion < 0) continue; // antes de la tendencia: solo el tonelaje del periodo anterior
    const esLaSemana = posicion >= primeraDelPeriodo; // dentro del periodo
    let contoAlgo = false;

    for (const ej of sesion.ejercicios) {
      const ejercicio = ejercicios.get(String(ej.exerciseId));
      if (!ejercicio || !deFuerza(ej)) continue;
      const n = (ej.sets ?? []).filter(cuenta).length;
      if (n === 0) continue;
      contoAlgo = true;
      if (esLaSemana) seriesSemana += n; // las series de verdad, también las de "sin detallar"
      const id = String(ej.exerciseId);
      const perfil = perfiles.includes(ejercicio.perfilResistencia) ? ejercicio.perfilResistencia : 'sinClasificar';

      if (!ejercicio.musculos?.length) {
        if (!esLaSemana) continue;
        const grupo = sinDetallar.get(ejercicio.grupoMuscular) ?? { grupoMuscular: ejercicio.grupoMuscular, series: 0, ejercicios: new Set() };
        grupo.series += n;
        grupo.ejercicios.add(ejercicio.nombre);
        sinDetallar.set(ejercicio.grupoMuscular, grupo);
        continue;
      }

      for (const { musculo, factor } of ejercicio.musculos) {
        const m = porMusculo.get(musculo);
        if (!m) continue;
        m.tendencia[posicion] += n * factor;
        if (!esLaSemana) continue;
        m.series += n * factor;
        m.dias.add(dia);
        m.perfiles[perfil] += n * factor;
        perfilesSemana[perfil] += n * factor;
        const aporte = m.ejercicios.get(id) ?? { exerciseId: id, nombre: ejercicio.nombre, series: 0, factor, aporte: 0 };
        aporte.series += n;
        aporte.aporte += n * factor;
        m.ejercicios.set(id, aporte);
      }
    }
    if (esLaSemana && contoAlgo) sesionesSemana++;
  }

  // Con un rango, la media semanal (con una semana, dividir entre 1 no cambia nada).
  const media = (n) => n / largo;
  const mediaPerfiles = (p) => Object.fromEntries(Object.entries(p).map(([k, n]) => [k, media(n)]));
  return {
    periodo: { semanas: largo, inicio: semanas[primeraDelPeriodo], fin: sumarDias(lunes, 6), sesiones: sesionesSemana, series: media(seriesSemana) },
    semanas,
    musculos: [...porMusculo.values()].map((m) => ({
      ...m,
      series: media(m.series),
      dias: m.dias.size,
      perfiles: mediaPerfiles(m.perfiles),
      // Los que más aportan primero.
      ejercicios: [...m.ejercicios.values()]
        .map((e) => ({ ...e, series: media(e.series), aporte: media(e.aporte) }))
        .sort((a, b) => b.aporte - a.aporte || a.nombre.localeCompare(b.nombre, 'es')),
    })),
    sinDetallar: [...sinDetallar.values()].map((g) => ({ ...g, series: media(g.series), ejercicios: [...g.ejercicios] })),
    perfiles: mediaPerfiles(perfilesSemana),
    ...tonelajeDe(calcularTonelaje({ sesiones: [...semanaLeida.keys()], ejercicios, pesoEn, semanaDe: (s) => semanaLeida.get(s), semanas: leidas, periodo: largo }), todas),
  };
};

// Las dos claves del tonelaje en la respuesta: `tonelaje` sigue siendo la lista de filas (las apps de
// antes del 13h la leen así) y lo nuevo va aparte, en `tonelajeTotal`, con los lunes de la gráfica.
const tonelajeDe = ({ ejercicios, total }, lunes) => ({ tonelaje: ejercicios, tonelajeTotal: { ...total, semanas: lunes } });

// Tonelaje por ejercicio de unas sesiones (la tarjeta "Tonelaje por ejercicio"): peso × reps de las
// series de fuerza que no son calentamiento, con la convención de carga (D3):
//   - cargaPorLado (mancuernas, un lado): el peso apuntado cuenta doble;
//   - sumaPesoCorporal (dominadas, fondos): el peso apuntado es el lastre y se suma el peso
//     corporal de ese día (pesoEn(fecha) → kg o null; sin registro, solo el lastre).
// Sin el peso corporal en `sumaPesoCorporalSnapshot` de la sesión se usa el del ejercicio de hoy.
//   ejercicios: Map id → { nombre, cargaPorLado, sumaPesoCorporal }
//   semanaDe: (sesion) → su semana, de 0 a semanas − 1 (la última, la del final del periodo).
//   semanas: cuántas hay (la gráfica de la hoja); periodo: las N últimas son el periodo y las N de
//   antes, el anterior con el que se compara (bloque 13h).
// Devuelve { ejercicios: [{ exerciseId, nombre, kg, anterior, semanas: [kg × semanas] }],
//   total: { kg, anterior } }. Las filas, de más a menos y solo las que tienen kg en el periodo; el
// total anterior cuenta también los ejercicios que solo se hicieron entonces. Sin semanaDe, todas
// las sesiones son del periodo.
export const calcularTonelaje = ({ sesiones, ejercicios, pesoEn = () => null, semanaDe = () => 0, semanas = 1, periodo = 1 }) => {
  const porEjercicio = new Map();
  const total = { kg: 0, anterior: 0 };
  const primeraDelPeriodo = semanas - periodo;
  for (const sesion of sesiones) {
    const semana = semanaDe(sesion);
    const enPeriodo = semana >= primeraDelPeriodo;
    const enAnterior = !enPeriodo && semana >= primeraDelPeriodo - periodo;
    for (const ej of sesion.ejercicios) {
      const id = String(ej.exerciseId);
      const ejercicio = ejercicios.get(id);
      if (!ejercicio || !deFuerza(ej)) continue;
      const sets = (ej.sets ?? []).filter(cuenta);
      if (!sets.length) continue;
      const sumaCorporal = ej.sumaPesoCorporalSnapshot ?? ejercicio.sumaPesoCorporal;
      const corporal = sumaCorporal ? (pesoEn(sesion.fecha) ?? 0) : 0;
      const lados = ejercicio.cargaPorLado ? 2 : 1;
      const kg = sets.reduce((total, s) => total + ((Number(s.peso) || 0) * lados + corporal) * Number(s.reps), 0);
      const fila = porEjercicio.get(id) ?? { exerciseId: id, nombre: ejercicio.nombre, kg: 0, anterior: 0, semanas: Array(semanas).fill(0) };
      fila.semanas[semana] += kg;
      if (enPeriodo) fila.kg += kg;
      if (enAnterior) fila.anterior += kg;
      porEjercicio.set(id, fila);
      if (enPeriodo) total.kg += kg;
      if (enAnterior) total.anterior += kg;
    }
  }
  return {
    ejercicios: [...porEjercicio.values()]
      .filter((f) => Math.round(f.kg) > 0)
      .map((f) => ({ ...f, kg: Math.round(f.kg), anterior: Math.round(f.anterior), semanas: f.semanas.map(Math.round) }))
      .sort((a, b) => b.kg - a.kg || a.nombre.localeCompare(b.nombre, 'es')),
    total: { kg: Math.round(total.kg), anterior: Math.round(total.anterior) },
  };
};

// --- Volumen de esta semana para la sesión en curso (13f) ---

// Desde cuándo leer las sesiones de esta semana: un día antes del lunes, por la zona horaria (las
// que caigan antes del lunes local las quita seriesDeEstaSemana).
export const desdeEstaSemana = (zona, ahora = new Date()) =>
  new Date(`${sumarDias(lunesDeSemana(0, zona, ahora), -1)}T00:00:00Z`);

// Las series efectivas de esta semana por músculo, { musculo: series }, con las mismas reglas que la
// sección Volumen (sumarAporte, compartido). Solo los músculos de `musculos` (los de los ejercicios
// de la sesión). La sesión en curso aún no está guardada: lo suyo lo suma el cliente al marcar.
//   sesiones: [{ fecha, ejercicios: [{ exerciseId, trackingSnapshot, sets }] }]
//   ejercicios: Map id → { musculos? }
export const seriesDeEstaSemana = ({ sesiones, ejercicios, musculos, zona, ahora = new Date() }) => {
  const lunes = lunesDeSemana(0, zona, ahora);
  const acumulado = {};
  for (const sesion of sesiones) {
    if (lunesDe(diaLocal(new Date(sesion.fecha), zona)) !== lunes) continue;
    for (const ej of sesion.ejercicios) {
      if (!deFuerza(ej)) continue;
      sumarAporte(acumulado, ejercicios.get(String(ej.exerciseId))?.musculos ?? [], ej.sets ?? []);
    }
  }
  return Object.fromEntries(musculos.map((m) => [m, acumulado[m] ?? 0]));
};
