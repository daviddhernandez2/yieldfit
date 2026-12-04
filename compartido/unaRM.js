import { esCalentamiento } from './series.js';

// Cálculo del 1RM estimado (una repetición máxima). Es la ÚNICA copia de la fórmula (en
// compartido/ desde el bloque 12, para que la app móvil no la copie): la usan
// sessionController.create (al guardar una sesión), el seed, el script de migración y la app. Antes vivía en el cliente (utils/performance.js) y se recalculaba sobre
// todo el historial cada vez que se abría el Dashboard (DECISIONS.md, 0026).

// Fórmula de Epley: 1RM ≈ peso × (1 + reps / 30). Es la estándar en apps de fuerza.
// Pierde precisión por encima de ~12 repeticiones; en el rango típico (3-12) es fiable.
export const calcularUnaRM = (peso, reps) => {
  const pesoNum = Number(peso) || 0;
  const repsNum = Number(reps) || 0;
  if (pesoNum <= 0 || repsNum <= 0) return 0;
  return pesoNum * (1 + repsNum / 30);
};

// El mejor 1RM estimado de un conjunto de series (la "mejor serie" del ejercicio en
// esa sesión). Redondeado a 2 decimales: más precisión no aporta nada y ocupa más.
// Los calentamientos no cuentan (bloque 13, D1).
// `pesoCorporal` (bloque 13, D3): en dominadas y fondos, el peso de la serie es el lastre y la carga
// real es el peso corporal más el lastre. En el resto de ejercicios es 0.
export const mejor1RMDeSets = (sets = [], pesoCorporal = 0) => {
  let mejor = 0;
  for (const set of sets) {
    if (esCalentamiento(set)) continue;
    mejor = Math.max(mejor, calcularUnaRM((Number(set.peso) || 0) + pesoCorporal, set.reps));
  }
  return Math.round(mejor * 100) / 100;
};

// Valor de `mejor1RM` para un ejercicio de sesión. null en los de tiempo/distancia
// (cardio): no tienen 1RM, y null deja claro que "no aplica", no que sea 0 kg.
// Los que suman el peso corporal (sumaPesoCorporalSnapshot, D3) necesitan el peso del usuario en la
// fecha de la sesión (compartido/pesoCorporal.js → pesoEnFecha): sin ningún registro de peso, null,
// porque solo con el lastre el 1RM no significaría nada.
export const mejor1RMDeEjercicio = ({ trackingSnapshot, sets, sumaPesoCorporalSnapshot }, pesoCorporal = null) => {
  if (trackingSnapshot !== '1RM') return null;
  if (!sumaPesoCorporalSnapshot) return mejor1RMDeSets(sets);
  return pesoCorporal === null || pesoCorporal === undefined ? null : mejor1RMDeSets(sets, pesoCorporal);
};
