// Lugar del entrenamiento (bloque 19): dónde se hizo cada sesión (gimnasio, casa, viaje…). Fuente
// de verdad única de los límites: el modelo Lugar valida con esto, y la web y la app lo usan en sus
// formularios antes de enviar.

// Como mucho 20 lugares por usuario: una lista para elegir, no un registro de sitios.
export const MAX_LUGARES = 20;
export const MAX_NOMBRE_LUGAR = 40;

// Valida el nombre de un lugar nuevo o renombrado. Devuelve el mensaje de error o null. Que no se
// repita (sin distinguir mayúsculas) lo garantiza el índice único del modelo, no esto: aquí solo lo
// que se puede saber sin mirar la base.
export const errorNombreLugar = (nombre) => {
  if (typeof nombre !== 'string' || nombre.trim().length === 0) return 'Escribe el nombre del lugar';
  if (nombre.trim().length > MAX_NOMBRE_LUGAR) return `El nombre no puede superar los ${MAX_NOMBRE_LUGAR} caracteres`;
  return null;
};

// El nombre de un lugar a partir de su id, con la lista de lugares del usuario (el detalle de una
// sesión, el chip). Un id que ya no está en la lista (el lugar se quitó y la sesión aún no lo sabe)
// cuenta como sin lugar: null.
export const nombreDeLugar = (lugares, lugarId) => {
  if (!lugarId) return null;
  return lugares?.find((l) => String(l._id) === String(lugarId))?.nombre ?? null;
};
