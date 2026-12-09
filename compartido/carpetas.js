// Carpetas de rutinas y rutinas plantilla (bloque 16). Fuente de verdad única de las reglas que
// comparten el servidor, la web y la app: el modelo Carpeta valida con esto, los formularios lo
// usan antes de enviar y la copia de una rutina se nombra con nombreCopia.

// Sin límite de carpetas (decisión de David al planificar, como las rutinas). Solo el nombre.
export const MAX_NOMBRE_CARPETA = 40;

// El nombre de una rutina tiene como mucho 60 caracteres (models/Workout.js). Se repite aquí para
// que la copia nunca se pase: si cambia allí, la prueba carpetas.test.js lo avisa.
export const MAX_NOMBRE_RUTINA = 60;
const SUFIJO_COPIA = ' (copia)';

// Valida el nombre de una carpeta nueva o renombrada: el mensaje de error o null. Que no se repita
// (sin distinguir mayúsculas ni tildes) lo garantiza el índice único del modelo.
export const errorNombreCarpeta = (nombre) => {
  if (typeof nombre !== 'string' || nombre.trim().length === 0) return 'Escribe el nombre de la carpeta';
  if (nombre.trim().length > MAX_NOMBRE_CARPETA) return `El nombre no puede superar los ${MAX_NOMBRE_CARPETA} caracteres`;
  return null;
};

// El nombre de la copia de una rutina: "Torso" → "Torso (copia)". Si no cabe en los 60 caracteres,
// se recorta el original (no el sufijo), sin dejar un espacio suelto al final.
export const nombreCopia = (nombre) => {
  const base = String(nombre ?? '').trim().slice(0, MAX_NOMBRE_RUTINA - SUFIJO_COPIA.length).trimEnd();
  return `${base}${SUFIJO_COPIA}`;
};
