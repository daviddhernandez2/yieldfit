// Cambios de una sesión respecto a su rutina (bloque 13c-bis; D9 del bloque 13, adelantada).
//
// Al terminar, si lo hecho difiere de lo planeado, la web y la app enseñan la lista y preguntan
// "Actualizar la rutina" o "Mantener la original". Aquí está la lógica, sin pantalla:
//   - cambiosRutina: qué cambió (una lista de objetos; vacía si nada o si no hay con qué comparar).
//   - textoCambio: cómo se lee cada cambio, igual en la web y en la app.
//   - rutinaActualizada: los ejercicios que se mandan a PUT /api/workouts/:id si se elige actualizar.
//
// Con qué se compara: con `sesion.plan`, la copia de la rutina que se guardó al empezar
// (buildActiveSessionFromWorkout), no con la rutina de hoy. Cada ejercicio de la sesión sabe de qué
// posición del plan viene (`indicePlan`); los añadidos durante el entreno no la tienen.
//
// Qué cuenta como cambio (decisiones de David, 2026-12-08):
//   - ejercicios añadidos, quitados y reemplazados, y el orden;
//   - el número de series y de calentamientos PRESENTES, hechas o no (lo que quedó en la tarjeta);
//   - el descanso NO: el −15/+15 de la píldora es para ese momento, no un cambio del plan.
//   - Lite (`conCalentamiento` false): los calentamientos no se comparan ni se mandan; el servidor
//     conserva los que tenía la rutina (server/utils/calentamientosRutina.js).
//
// Un ejercicio sin ninguna serie normal cuenta como quitado (una rutina pide al menos 1 serie).
// Uno bloqueado (cardio, 0030) no tiene series en la sesión y se deja como estaba en el plan.

import { esCalentamiento } from './series.js';
import { contar } from './sesionActiva.js';
import { DESCANSO_CALENTAMIENTO_POR_DEFECTO } from './porDefecto.js';

const cuenta = (sets) => {
  const calentamientos = sets.filter(esCalentamiento).length;
  return { series: sets.length - calentamientos, calentamientos };
};

// Los ejercicios que siguen en la sesión, en su orden: los bloqueados y los que tienen alguna serie.
const presentes = (sesion) => sesion.ejercicios.filter((ej) => ej.bloqueado || cuenta(ej.sets).series > 0);

// La entrada del plan de la que viene un ejercicio, o null si se añadió durante la sesión.
const delPlan = (sesion, ej) => (ej.indicePlan != null ? sesion.plan[ej.indicePlan] ?? null : null);

// Lista de cambios, en el orden de la sesión; los quitados y el orden, al final. Cada uno:
//   { tipo: 'añadido', nombre, series }
//   { tipo: 'reemplazado', nombre, enLugarDe }
//   { tipo: 'series' | 'calentamientos', nombre, antes, despues }
//   { tipo: 'quitado', nombre }
//   { tipo: 'orden' }
// Sin `plan` (una sesión empezada antes del 13c-bis, o sin rutina) no hay con qué comparar: [].
export const cambiosRutina = (sesion, { conCalentamiento = false } = {}) => {
  if (!sesion?.plan || !sesion.workoutId) return [];
  const cambios = [];
  const vistos = new Set();
  const siguen = presentes(sesion);

  for (const ej of siguen) {
    const plan = delPlan(sesion, ej);
    const nombre = ej.exerciseNombre;
    if (!plan) {
      cambios.push({ tipo: 'añadido', nombre, series: cuenta(ej.sets).series });
      continue;
    }
    vistos.add(ej.indicePlan);
    if (ej.exerciseId !== plan.exerciseId) cambios.push({ tipo: 'reemplazado', nombre, enLugarDe: plan.exerciseNombre });
    if (ej.bloqueado) continue;
    const { series, calentamientos } = cuenta(ej.sets);
    if (series !== plan.numSeries) cambios.push({ tipo: 'series', nombre, antes: plan.numSeries, despues: series });
    if (conCalentamiento && calentamientos !== plan.numCalentamientos) {
      cambios.push({ tipo: 'calentamientos', nombre, antes: plan.numCalentamientos, despues: calentamientos });
    }
  }

  sesion.plan.forEach((plan, i) => {
    if (!vistos.has(i)) cambios.push({ tipo: 'quitado', nombre: plan.exerciseNombre });
  });

  // El orden cambió si los que vienen del plan ya no van en orden creciente. Los añadidos no
  // cuentan aquí: ya salen como "añadido".
  const orden = siguen.map((ej) => ej.indicePlan).filter((i) => i != null && sesion.plan[i]);
  if (orden.some((v, i) => i > 0 && v < orden[i - 1])) cambios.push({ tipo: 'orden' });

  return cambios;
};

// Cómo se lee un cambio: { que, como, cifras?, hablado }. `cifras` ("3 → 4") va aparte para
// pintarla en Geist Mono; `hablado` es lo que lee VoiceOver ("Series: de 3 a 4").
export const textoCambio = (c) => {
  switch (c.tipo) {
    case 'series':
    case 'calentamientos': {
      const como = c.tipo === 'series' ? 'Series' : 'Calentamiento';
      return { que: c.nombre, como, cifras: `${c.antes} → ${c.despues}`, hablado: `${c.nombre}. ${como}: de ${c.antes} a ${c.despues}` };
    }
    case 'reemplazado':
      return { que: c.nombre, como: `en lugar de ${c.enLugarDe}`, hablado: `${c.nombre}, en lugar de ${c.enLugarDe}` };
    case 'añadido': {
      const como = `añadido · ${contar(c.series, 'serie', 'series')}`;
      return { que: c.nombre, como, hablado: `${c.nombre}, añadido, ${contar(c.series, 'serie', 'series')}` };
    }
    case 'quitado':
      return { que: c.nombre, como: 'quitado', hablado: `${c.nombre}, quitado` };
    case 'orden':
      return { que: 'Orden de los ejercicios', como: 'cambiado', hablado: 'Orden de los ejercicios cambiado' };
    default:
      throw new Error(`Cambio desconocido: ${c.tipo}`);
  }
};

// Los ejercicios de la rutina tras "Actualizar la rutina", en el orden de la sesión. Los descansos
// son los del plan (el ajuste de la píldora no cuenta); un ejercicio añadido o un reemplazo usan los
// de la sesión. En Lite no se mandan los calentamientos: el servidor conserva los de la rutina.
export const rutinaActualizada = (sesion, { conCalentamiento = false } = {}) =>
  presentes(sesion).map((ej) => {
    const plan = delPlan(sesion, ej);
    const { series, calentamientos } = cuenta(ej.sets);
    const fijo = ej.bloqueado && plan; // sin series en la sesión: se queda como en el plan
    return {
      exerciseId: ej.exerciseId,
      numSeries: fijo ? plan.numSeries : series,
      descansoSegundos: plan?.descansoSegundos ?? ej.descansoSegundos,
      ...(conCalentamiento && {
        numCalentamientos: fijo ? plan.numCalentamientos : calentamientos,
        descansoCalentamientoSegundos:
          plan?.descansoCalentamientoSegundos ?? ej.descansoCalentamientoSegundos ?? DESCANSO_CALENTAMIENTO_POR_DEFECTO,
      }),
    };
  });
