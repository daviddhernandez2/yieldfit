// La ficha de un ejercicio (bloque 13b, D12), tal como la devuelve el detalle
// (GET /api/exercises/:id). Está aquí, y no en el controlador, para poder probarla sin base de datos.
//
// Solo tienen ficha los ejercicios clonados de un preset (presetId) cuyo preset la tiene; los propios
// e importados devuelven null y su única descripción son las notas del usuario (`descripcion`).
//
// `tipoDistinto`: el usuario le cambió el tipo (p. ej. de pesas libres a máquina) y la ficha
// describe otra cosa. La interfaz la oculta con una línea que lo explica y un "Mostrar", así que el
// texto viaja igualmente. "Ocultar ficha" a mano es otro campo (`exercise.fichaOculta`) y lo decide
// la interfaz con los dos. Lo que se ve en Lite (variante y técnica) también lo decide la interfaz:
// el servidor no sabe en qué modo está la pantalla.

import { DETALLES_POR_PRESET, PERFIL_POR_PRESET, camposDePreset, exercisePresets } from '../data/exercisePresets.js';
import { FICHAS_PRESETS } from '../data/fichasPresets.js';

const TIPO_DEL_PRESET = new Map(exercisePresets.map((p) => [p.presetId, p.tipo]));

export const fichaDe = (exercise) => {
  const ficha = exercise.presetId ? FICHAS_PRESETS[exercise.presetId] : undefined;
  if (!ficha) return null;
  return { ...ficha, tipoDistinto: exercise.tipo !== TIPO_DEL_PRESET.get(exercise.presetId) };
};

// Lo del preset con lo que el formulario compara el ejercicio (13b): el tipo, para decir de qué
// versión es la ficha cuando se oculta sola ("La ficha es de «Pesas libres»…"), y los músculos,
// para "Volver a los del preset". null en los ejercicios propios e importados.
//
// `perfilResistencia`: el del preset, el que explica el texto `perfil` de la ficha. La ficha dibuja
// su curva con este y no con el del ejercicio: si el usuario lo ha cambiado, el texto seguiría
// hablando del preset y la curva lo contradiría. null si el preset no tiene perfil.
//
// `acciones` (revisión del 2026-12-07): las acciones articulares de las que sale el mapa, para
// "Por qué estos músculos". Solo los ids y las excepciones; los nombres, planos y músculos de cada
// acción los pone compartido/acciones.js (explicarMusculos), igual en la web y en la app. null en los
// presets sin acciones (cardio y planchas). Viaja aquí y no en compartido/ por lo mismo que la ficha:
// corregir el mapa de un preset no obliga a publicar una versión nueva de la app.
const accionesDe = (presetId) => {
  const d = DETALLES_POR_PRESET[presetId];
  if (!d?.principales) return null;
  return { principales: d.principales, secundarias: d.secundarias ?? [], excepciones: d.excepciones ?? [] };
};

export const presetDe = (exercise) => {
  const tipo = exercise.presetId ? TIPO_DEL_PRESET.get(exercise.presetId) : undefined;
  if (!tipo) return null;
  return {
    tipo,
    musculos: camposDePreset(exercise.presetId).musculos ?? [],
    perfilResistencia: PERFIL_POR_PRESET[exercise.presetId] ?? null,
    acciones: accionesDe(exercise.presetId),
  };
};
