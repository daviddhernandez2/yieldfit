// Volumen de entrenamiento (bloque 13d, tarjeta Volumen del design system). Puro: recibe las
// sesiones, los ejercicios y la zona horaria y no toca la base de datos (pruebas en volumen.test.js).
// La consulta, en controllers/volumenController.js.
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

import { diaLocal, lunesDe, sumarDias } from './actividad.js';

// Semanas de la tendencia de cada músculo (las barras del detalle), contando la que se ve.
export const SEMANAS_TENDENCIA = 12;

const esCalentamiento = (s) => s.tipoSerie === 'calentamiento';
const cuenta = (s) => !esCalentamiento(s) && Number(s.reps) > 0;
const deFuerza = (ej) => ej.trackingSnapshot !== 'tiempo_distancia';

// El lunes de la semana que se ve: `semana` semanas antes de la actual (0 = esta).
export const lunesDeSemana = (semana, zona, ahora = new Date()) => sumarDias(lunesDe(diaLocal(ahora, zona)), -7 * semana);

// Desde qué instante hay que leer sesiones para la semana `semana` y su tendencia: un día antes
// del primer lunes (la frontera de la zona horaria), hasta un día después del domingo.
export const ventanaDeLectura = (semana, zona, ahora = new Date()) => {
  const lunes = lunesDeSemana(semana, zona, ahora);
  const primero = sumarDias(lunes, -7 * (SEMANAS_TENDENCIA - 1));
  return { desde: new Date(`${sumarDias(primero, -1)}T00:00:00Z`), hasta: new Date(`${sumarDias(lunes, 8)}T00:00:00Z`) };
};

// La semana `semana` y la tendencia de cada músculo.
//   sesiones: [{ fecha, ejercicios: [{ exerciseId, trackingSnapshot, sets: [{ reps, tipoSerie }] }] }]
//   ejercicios: Map id → { nombre, musculos?: [{ musculo, factor }], grupoMuscular, perfilResistencia? }
//   musculos: los valores de los 16 músculos, en el orden en que se muestran.
//   perfiles: los valores de perfil de resistencia.
// Devuelve:
//   { semana: { inicio, fin, sesiones, series }, semanas: [lunes × 12],
//     musculos: [{ musculo, series, dias, tendencia: [× 12], ejercicios: [{ exerciseId, nombre,
//       series, factor, aporte }], perfiles: { <perfil>: series, sinClasificar } }],
//     sinDetallar: [{ grupoMuscular, series, ejercicios: [nombre] }],
//     perfiles: { <perfil>: series, sinClasificar } }
// "series" es siempre fraccionado (12,5) salvo en ejercicios[].series, que son series de verdad.
export const calcularVolumen = ({ sesiones, ejercicios, musculos, perfiles, zona, semana = 0, ahora = new Date() }) => {
  const lunes = lunesDeSemana(semana, zona, ahora);
  const semanas = Array.from({ length: SEMANAS_TENDENCIA }, (_, i) => sumarDias(lunes, -7 * (SEMANAS_TENDENCIA - 1 - i)));
  const posicionSemana = new Map(semanas.map((l, i) => [l, i]));
  const vacioPerfiles = () => Object.fromEntries([...perfiles, 'sinClasificar'].map((p) => [p, 0]));

  const porMusculo = new Map(
    musculos.map((m) => [m, { musculo: m, series: 0, dias: new Set(), tendencia: Array(SEMANAS_TENDENCIA).fill(0), ejercicios: new Map(), perfiles: vacioPerfiles() }])
  );
  const sinDetallar = new Map();
  const perfilesSemana = vacioPerfiles();
  let sesionesSemana = 0;
  let seriesSemana = 0;

  for (const sesion of sesiones) {
    const dia = diaLocal(new Date(sesion.fecha), zona);
    const posicion = posicionSemana.get(lunesDe(dia));
    if (posicion === undefined) continue; // fuera de las 12 semanas (el margen de la consulta)
    const esLaSemana = posicion === SEMANAS_TENDENCIA - 1;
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

  return {
    semana: { inicio: lunes, fin: sumarDias(lunes, 6), sesiones: sesionesSemana, series: seriesSemana },
    semanas,
    musculos: [...porMusculo.values()].map((m) => ({
      ...m,
      dias: m.dias.size,
      // Los que más aportan primero.
      ejercicios: [...m.ejercicios.values()].sort((a, b) => b.aporte - a.aporte || a.nombre.localeCompare(b.nombre, 'es')),
    })),
    sinDetallar: [...sinDetallar.values()].map((g) => ({ ...g, ejercicios: [...g.ejercicios] })),
    perfiles: perfilesSemana,
  };
};

// Tonelaje por ejercicio en un rango (la tarjeta "Tonelaje por ejercicio"): peso × reps de las
// series de fuerza que no son calentamiento, con la convención de carga (D3):
//   - cargaPorLado (mancuernas, un lado): el peso apuntado cuenta doble;
//   - sumaPesoCorporal (dominadas, fondos): el peso apuntado es el lastre y se suma el peso
//     corporal de ese día (pesoEn(fecha) → kg o null; sin registro, solo el lastre).
// Sin el peso corporal en `sumaPesoCorporalSnapshot` de la sesión se usa el del ejercicio de hoy.
//   ejercicios: Map id → { nombre, cargaPorLado, sumaPesoCorporal }
// Devuelve [{ exerciseId, nombre, kg }] de más a menos (los de 0 kg no salen).
export const calcularTonelaje = ({ sesiones, ejercicios, pesoEn = () => null }) => {
  const porEjercicio = new Map();
  for (const sesion of sesiones) {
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
      const fila = porEjercicio.get(id) ?? { exerciseId: id, nombre: ejercicio.nombre, kg: 0 };
      fila.kg += kg;
      porEjercicio.set(id, fila);
    }
  }
  return [...porEjercicio.values()]
    .filter((f) => f.kg > 0)
    .map((f) => ({ ...f, kg: Math.round(f.kg) }))
    .sort((a, b) => b.kg - a.kg || a.nombre.localeCompare(b.nombre, 'es'));
};
