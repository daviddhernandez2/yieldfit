// Panel de datos de cada ejercicio en la sesión en curso (bloque 13f, D10 del bloque 13; tarjeta
// PanelDatos del design system). Igual en la web y en la app: aquí está todo lo que se calcula, y las
// pantallas solo lo pintan. Pruebas en panelDatos.test.js.
//
// De dónde sale cada dato:
//   - Lo de antes de hoy llega UNA vez al empezar (GET /api/sessions/contexto) y se guarda en la
//     sesión: sesion.anteriores (la vez anterior) y sesion.contexto = { datos, volumen, pesoCorporal }.
//   - Lo de hoy se calcula aquí con lo que se va apuntando, sin pedir nada entre series. El récord
//     oficial lo decide el servidor al guardar (bloque 4b): "Récord hoy" es provisional.

import { calcularUnaRM, mejor1RMDeSets } from './unaRM.js';
import { esCalentamiento } from './series.js';
import { serieAnterior } from './sesionActiva.js';
import { sumarAporte } from './volumen.js';
import { SESIONES_TENDENCIA_PANEL, tendencia } from './fuerza.js';
import { formatKg } from './formato.js';

// Redondeo de "para batirlo" (decisión de David, 2026-12-09): hacia arriba, a 1 kg en mancuernas
// (las que se apuntan por lado) y a 2,5 kg en barra, máquinas y lastre.
export const incrementoDe = (datos) => (datos?.cargaPorLado ? 1 : 2.5);

const MUSCULOS_PANEL = 2; // músculos que se enseñan en Volumen, los principales
const EPSILON = 1e-9; // para que 82,5 / 2,5 no dé 33,0000001 y suba un escalón de más

const hechaQueCuenta = (s) => s.completada && !esCalentamiento(s) && Number(s.reps) > 0;

// El peso más bajo, múltiplo de `incremento`, que a `reps` repeticiones supera el récord (Epley al
// revés). Con `pesoCorporal` (dominadas, fondos), lo que se devuelve es el lastre. Devuelve
// { peso, unaRM } o null sin récord o sin reps.
export const pesoParaBatir = (record, reps, { incremento = 2.5, pesoCorporal = 0 } = {}) => {
  if (!(record > 0) || !(reps > 0)) return null;
  const justo = record / (1 + reps / 30) - pesoCorporal;
  let peso = Math.max(0, Math.ceil(justo / incremento - EPSILON) * incremento);
  // Estrictamente por encima: igualarlo no es batirlo.
  while (calcularUnaRM(peso + pesoCorporal, reps) <= record + EPSILON) peso += incremento;
  peso = Math.round(peso * 100) / 100;
  return { peso, unaRM: Math.round(calcularUnaRM(peso + pesoCorporal, reps) * 100) / 100 };
};

// Las repeticiones "de hoy" (decisión de David, 2026-12-09): las de la siguiente serie sin hacer, como
// las hizo la vez anterior; si no hay, las de la última serie apuntada hoy; si tampoco, las de la
// primera serie de la vez anterior. null si no hay nada de donde sacarlas.
export const repsDeHoy = (sesion, exerciseIndex) => {
  const ej = sesion.ejercicios[exerciseIndex];
  const siguiente = ej.sets.findIndex((s) => !s.completada && !esCalentamiento(s));
  if (siguiente >= 0) {
    const anterior = serieAnterior(sesion, exerciseIndex, siguiente);
    if (Number(anterior?.reps) > 0) return Number(anterior.reps);
  }
  const ultima = [...ej.sets].reverse().find(hechaQueCuenta);
  if (ultima) return Number(ultima.reps);
  const primera = (sesion.anteriores?.[ej.exerciseId]?.sets ?? []).find((s) => !esCalentamiento(s) && Number(s.reps) > 0);
  return primera ? Number(primera.reps) : null;
};

// La mejor marca real con al menos `reps` repeticiones (mejoresPorReps del servidor; con más reps que
// las que manda, la última). null si no hay.
export const mejorA = (mejoresPorReps = [], reps) => {
  if (!(reps > 0) || mejoresPorReps.length === 0) return null;
  return mejoresPorReps[Math.min(reps, mejoresPorReps.length) - 1] ?? null;
};

// Las series efectivas de HOY por músculo, de todos los ejercicios de la sesión (con la misma regla
// que la sección Volumen, sumarAporte). { musculo: series }.
export const volumenDeHoy = (sesion) => {
  const acumulado = {};
  for (const ej of sesion.ejercicios) {
    const musculos = sesion.contexto?.datos?.[ej.exerciseId]?.musculos;
    if (musculos) sumarAporte(acumulado, musculos, ej.sets.filter((s) => s.completada));
  }
  return acumulado;
};

// Los músculos que se enseñan: los de mayor factor primero (los primarios), dos como mucho.
export const musculosPrincipales = (musculos = []) =>
  [...musculos].sort((a, b) => b.factor - a.factor).slice(0, MUSCULOS_PANEL).map((m) => m.musculo);

// Todo lo que pinta el panel de un ejercicio, o null si no tiene (cardio, o el contexto no llegó).
//   {
//     reps,                         // las de hoy, o null
//     record,                       // el 1RM récord o null (la primera vez)
//     mejorHoy,                     // la mejor marca a esas reps (kg) o null
//     paraBatir: { peso, unaRM },   // o null
//     recordHoy: { unaRM, peso, reps } o null: hoy ya lo has batido (provisional)
//     tendencia: { puntos, porcentaje } o null con menos de dos sesiones
//     volumen: [{ musculo, previas, hoy }]
//     sumaPesoCorporal              // el peso es lastre (dominadas, fondos)
//   }
// `ahora`: la fecha del punto de hoy en la tendencia (para las pruebas).
export const panelDeEjercicio = (sesion, exerciseIndex, ahora = new Date()) => {
  const ej = sesion.ejercicios[exerciseIndex];
  const datos = sesion.contexto?.datos?.[ej?.exerciseId];
  if (!ej || ej.bloqueado || !datos) return null;
  // En dominadas y fondos la carga es el peso corporal más el lastre; sin ningún registro de peso,
  // el 1RM no significaría nada (como al guardar, compartido/unaRM.js).
  const pesoCorporal = datos.sumaPesoCorporal ? (sesion.contexto.pesoCorporal ?? null) : 0;
  const reps = repsDeHoy(sesion, exerciseIndex);
  const record = datos.record1RM ?? null;

  const hechas = ej.sets.filter(hechaQueCuenta);
  const unaRMHoy = pesoCorporal === null ? 0 : mejor1RMDeSets(hechas, pesoCorporal);
  let recordHoy = null;
  if (record !== null && unaRMHoy > record) {
    const mejor = hechas.reduce((a, s) => (calcularUnaRM(Number(s.peso) + pesoCorporal, s.reps) > calcularUnaRM(Number(a.peso) + pesoCorporal, a.reps) ? s : a));
    recordHoy = { unaRM: unaRMHoy, peso: Number(mejor.peso) || 0, reps: Number(mejor.reps) };
  }

  const puntos = [...(datos.tendencia ?? []), ...(unaRMHoy > 0 ? [{ fecha: new Date(ahora).toISOString(), valor: unaRMHoy }] : [])].slice(-SESIONES_TENDENCIA_PANEL);
  const recta = tendencia(puntos);
  const hoy = volumenDeHoy(sesion);

  return {
    reps,
    record,
    mejorHoy: mejorA(datos.mejoresPorReps, reps),
    paraBatir: pesoCorporal === null ? null : pesoParaBatir(record, reps, { incremento: incrementoDe(datos), pesoCorporal }),
    recordHoy,
    tendencia: recta ? { puntos, porcentaje: recta.porcentaje } : null,
    volumen: musculosPrincipales(datos.musculos).map((m) => ({ musculo: m, previas: sesion.contexto.volumen?.[m] ?? 0, hoy: hoy[m] ?? 0 })),
    sumaPesoCorporal: Boolean(datos.sumaPesoCorporal),
  };
};

// --- Textos (web y app) ---

// El peso de "para batirlo": en dominadas y fondos es lastre ("+10", o "Tu peso" si basta sin él).
export const textoPesoPanel = (peso, sumaPesoCorporal) => {
  if (!sumaPesoCorporal) return formatKg(peso);
  return peso > 0 ? `+${formatKg(peso)}` : 'Tu peso';
};

// La línea del panel plegado.
export const textoResumenPanel = (panel) => {
  if (panel.recordHoy) return `Récord hoy: ${formatKg(panel.recordHoy.unaRM)} kg · antes ${formatKg(panel.record)}`;
  if (panel.record === null) return 'Primera vez: hoy marcas la referencia';
  const base = `Récord ${formatKg(panel.record)} kg`;
  if (!panel.paraBatir) return base;
  return `${base} · Para batirlo, ${textoPesoPanel(panel.paraBatir.peso, panel.sumaPesoCorporal)} × ${panel.reps}`;
};

// Lo que lee el lector de pantalla en la línea plegada: frases completas, sin "×".
export const textoAccesiblePanel = (panel) => {
  if (panel.recordHoy) return `Récord hoy: ${formatKg(panel.recordHoy.unaRM)} kilos de 1RM estimado, antes ${formatKg(panel.record)}. Se confirma al guardar.`;
  if (panel.record === null) return 'Primera vez con este ejercicio: hoy marcas la referencia.';
  const base = `Récord: ${formatKg(panel.record)} kilos de 1RM estimado.`;
  if (!panel.paraBatir) return base;
  const peso = panel.sumaPesoCorporal
    ? panel.paraBatir.peso > 0 ? `tu peso más ${formatKg(panel.paraBatir.peso)} kilos` : 'tu peso'
    : `${formatKg(panel.paraBatir.peso)} kilos`;
  return `${base} Para batirlo: ${peso} a ${panel.reps} repeticiones.`;
};
