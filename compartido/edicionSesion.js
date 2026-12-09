// Editar una sesión del historial (bloque 13-4c, D8; diseño EditarSesion). La pantalla es la de la
// sesión activa en "modo edición" y usa el mismo reducer (sesionActiva.js); aquí está lo propio de
// editar, igual en la web y en la app:
//   - sesionDesdeGuardada: de lo que devuelve GET /api/sessions/:id al estado que entiende el reducer.
//   - construirEdicion: lo que se manda a PUT /api/sessions/:id.
//   - leerFecha / partesDeFecha, horasYMinutos / leerDuracion: los campos de fecha, hora y duración,
//     que se escriben (decisión de David: la duración en horas y minutos, no con − y +).

import { ordenarPorTipo } from './sesionActiva.js';

const dosCifras = (n) => String(n).padStart(2, '0');

// Peso guardado (número) → texto del campo, como lo escribe el teclado del móvil: 82.5 → "82,5".
const textoNumero = (n) => (n == null ? '' : String(n).replace('.', ','));

// La sesión guardada, lista para editar:
//   - Cada ejercicio recuerda el `_id` de su subdocumento (`idGuardado`): el servidor conserva sus
//     snapshots si vuelve con él. Uno reemplazado o añadido no lo tiene y toma los de hoy.
//   - Todas las series están hechas (en el historial no hay otras): `completada: true`.
//   - Un ejercicio de tiempo/distancia (cardio, 0030) no se edita aquí: queda bloqueado y sus series
//     viajan tal cual (`setsGuardados`).
//   - startTime en ms, como en la sesión activa; updatedAt, para el 409 si otro la cambió.
export const sesionDesdeGuardada = (guardada, crearId) => ({
  sesionId: guardada._id,
  updatedAt: guardada.updatedAt,
  workoutId: guardada.workoutId,
  nombre: guardada.nombre,
  startTime: new Date(guardada.fecha).getTime(),
  duracionSegundos: guardada.duracionSegundos ?? 0,
  notas: guardada.notas ?? '',
  // El lugar (bloque 19): null si no tiene. Así el reducer no le propone el de la última sesión.
  lugarId: guardada.lugarId ?? null,
  ejercicios: guardada.ejercicios.map((ej) => {
    const deFuerza = ej.trackingSnapshot !== 'tiempo_distancia';
    return {
      idGuardado: ej._id,
      exerciseId: String(ej.exerciseId),
      exerciseNombre: ej.nombreSnapshot,
      ...(ej.grupoMuscularSnapshot && { grupoMuscular: ej.grupoMuscularSnapshot }),
      ...(ej.presetIdSnapshot && { presetId: ej.presetIdSnapshot }),
      bloqueado: !deFuerza,
      ...(!deFuerza && { setsGuardados: ej.sets }),
      descansoSegundos: ej.descansoSegundos ?? 0,
      sets: deFuerza
        ? ordenarPorTipo(ej.sets).map((s) => ({
            id: crearId(),
            peso: textoNumero(s.peso),
            reps: textoNumero(s.reps),
            completada: true,
            ...(s.rpe != null && { rpe: s.rpe }),
            ...(s.tipoSerie && { tipoSerie: s.tipoSerie }),
            ...(s.completadaEn && { completadaEn: s.completadaEn }),
          }))
        : [],
    };
  }),
});

// Una serie sin reps no tiene nada que guardar (una añadida y no rellenada): no se envía. Un
// ejercicio que se queda sin series, tampoco (el servidor pide al menos una).
const tieneReps = (s) => Number(String(s.reps).replace(',', '.')) > 0;

// Lo que se manda a PUT /api/sessions/:id. Como construirEnvio, pero con todas las series (no solo
// las marcadas) y sin nada calculado: el 1RM y los récords los rehace el servidor.
// Las notas vacías se mandan como '' para poder borrarlas (el servidor no guarda una vacía), y el
// lugar, null si no tiene, para poder quitarlo (bloque 19).
export const construirEdicion = (sesion) => ({
  updatedAt: sesion.updatedAt,
  fecha: new Date(sesion.startTime).toISOString(),
  duracionSegundos: sesion.duracionSegundos,
  notas: sesion.notas?.trim() ?? '',
  lugarId: sesion.lugarId ?? null,
  ejercicios: sesion.ejercicios
    .map((ej) => ({
      ...(ej.idGuardado && { _id: ej.idGuardado }),
      exerciseId: ej.exerciseId,
      ...(ej.descansoSegundos != null && { descansoSegundos: ej.descansoSegundos }),
      sets: ej.setsGuardados
        ? ej.setsGuardados
        : ej.sets.filter(tieneReps).map((s, idx) => ({
            numeroSerie: idx + 1,
            peso: Number(String(s.peso).replace(',', '.')) || 0,
            reps: Number(String(s.reps).replace(',', '.')) || 0,
            ...(s.rpe != null && { rpe: s.rpe }),
            ...(s.tipoSerie && { tipoSerie: s.tipoSerie }),
            ...(s.completadaEn && { completadaEn: s.completadaEn }),
          })),
    }))
    .filter((ej) => ej.sets.length > 0),
});

// --- Fecha y hora (en la zona del dispositivo) ---

// ms → { fecha: "30/11/2026", hora: "18:05" }, lo que se ve en los campos.
export const partesDeFecha = (ms) => {
  const d = new Date(ms);
  return {
    fecha: `${dosCifras(d.getDate())}/${dosCifras(d.getMonth() + 1)}/${d.getFullYear()}`,
    hora: `${dosCifras(d.getHours())}:${dosCifras(d.getMinutes())}`,
  };
};

// Los campos → { ms } o { error }. La fecha, "30/11/2026" (lo que se escribe en la app) o
// "2026-11-30" (lo que da el campo de fecha del navegador); la hora, "18:05" o "18.05".
// Una fecha que no existe (31/02) o futura es un error: una sesión del historial ya pasó.
export const leerFecha = (fecha, hora, ahora = Date.now()) => {
  const f = String(fecha).trim();
  const dmy = f.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const ymd = f.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const h = String(hora).trim().match(/^(\d{1,2})[:.](\d{2})$/);
  if (!(dmy || ymd)) return { error: 'Escribe la fecha como 30/11/2026.' };
  if (!h) return { error: 'Escribe la hora como 18:05.' };
  const [dia, mes, anio] = dmy ? [dmy[1], dmy[2], dmy[3]] : [ymd[3], ymd[2], ymd[1]];
  const [horas, minutos] = [Number(h[1]), Number(h[2])];
  const d = new Date(Number(anio), Number(mes) - 1, Number(dia), horas, minutos);
  const existe = d.getDate() === Number(dia) && d.getMonth() === Number(mes) - 1 && horas < 24 && minutos < 60;
  if (!existe) return { error: 'Esa fecha u hora no existe.' };
  if (d.getTime() > ahora) return { error: 'La fecha no puede ser futura.' };
  return { ms: d.getTime() };
};

// --- Duración en horas y minutos ---

// 4320 → { horas: 1, minutos: 12 }. Los segundos sueltos se redondean al minuto.
export const horasYMinutos = (segundos) => {
  const total = Math.round((segundos ?? 0) / 60);
  return { horas: Math.floor(total / 60), minutos: total % 60 };
};

// Los dos campos → { segundos } o { error }. Vacío cuenta como 0; los minutos, de 0 a 59.
export const leerDuracion = (horas, minutos) => {
  const h = String(horas).trim() === '' ? 0 : Number(horas);
  const m = String(minutos).trim() === '' ? 0 : Number(minutos);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || m < 0) return { error: 'Escribe la duración en números enteros.' };
  if (m > 59) return { error: 'Los minutos van de 0 a 59.' };
  if (h > 23) return { error: 'La duración no puede pasar de 24 horas.' };
  return { segundos: h * 3600 + m * 60 };
};
