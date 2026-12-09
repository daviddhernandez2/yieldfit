import apiClient from '@/api/client.js';

// GET /api/estadisticas/actividad?zona=… → { actividad: { semanas, racha, mes } }: datos de
// Frecuencia semanal, Racha y Sesiones totales del Dashboard (bloque 9d). La zona es la del
// dispositivo: las semanas y los meses se cuentan en la hora del usuario.
export const getActividad = () => {
  const zona = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return apiClient.get('/estadisticas/actividad', { params: { zona } });
};

// GET /api/estadisticas/record?exerciseId=… → { record: { nombre, actual, historia, total } }:
// widget "Récord de un ejercicio" (bloque 9d). historia, del récord más nuevo al más antiguo:
// [{ fecha, valor, anterior, sessionId }]. actual es null si aún no hay récord.
export const getRecordEjercicio = (exerciseId) => {
  return apiClient.get('/estadisticas/record', { params: { exerciseId } });
};

// GET /api/estadisticas/volumen?zona=…&semanas=N&semana=M → { volumen }: la sección Volumen de
// Inicio (bloque 13d) de un periodo. semanas: 1 (una semana; semana: 0 = esta, 1 = la pasada…) o
// 4, 13, 26 y 52 (la media de las semanas completas anteriores; semana, 0). Trae también el
// tonelaje del periodo. Las semanas, en la zona del dispositivo.
//
// lugar (bloque 19, opcional, en las tres de Volumen y Fuerza): el id de un lugar para contar solo
// las sesiones hechas allí. Sin él, todas.
export const getVolumen = (semanas = 1, semana = 0, lugar = null) => {
  const zona = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return apiClient.get('/estadisticas/volumen', { params: { zona, semanas, semana, ...(lugar && { lugar }) } });
};

// Los parámetros de Fuerza: desde y lugar, cada uno solo si hay.
const paramsFuerza = (desde, lugar) => ({ ...(desde && { desde }), ...(lugar && { lugar }) });

// GET /api/estadisticas/fuerza?desde=… → { fuerza: [...] }: la lista de la sección Fuerza de Inicio
// (bloque 13e), los más entrenados del periodo primero. desde (ISO) lo calcula el cliente con su
// reloj (compartido/periodos.js); sin él, todo el historial.
export const getFuerza = (desde, lugar = null) => apiClient.get('/estadisticas/fuerza', { params: paramsFuerza(desde, lugar) });

// GET /api/estadisticas/fuerza/:exerciseId?desde=… → { fuerza }: el detalle de un ejercicio (récords
// por repeticiones, intensidad, fuerza relativa y esfuerzo), o { fuerza: null } sin sesiones en el
// periodo.
export const getFuerzaEjercicio = (exerciseId, desde, lugar = null) =>
  apiClient.get(`/estadisticas/fuerza/${exerciseId}`, { params: paramsFuerza(desde, lugar) });
