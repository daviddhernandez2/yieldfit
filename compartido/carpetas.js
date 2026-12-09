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

const mismoId = (a, b) => a != null && b != null && String(a) === String(b);

// La lista de rutinas en secciones, una por carpeta (la pantalla Entrenar de la web y la app):
//   [{ carpeta: { _id, nombre } | null, rutinas: [...] }]
//   - Las carpetas en el orden en que llegan (el del servidor), cada una con sus rutinas, también si
//     está vacía (la pantalla dice "Sin rutinas").
//   - Al final, "Sin carpeta" (carpeta: null), solo si tiene alguna. Ahí van también las que apuntan
//     a una carpeta que ya no está en la lista (se quitó en otro dispositivo).
//   - Sin ninguna carpeta, una sola sección sin carpeta: la lista de siempre, sin cabeceras.
// Dentro de cada sección, las rutinas en el orden en que llegan (la más nueva primero).
export const agruparPorCarpeta = (rutinas = [], carpetas = []) => {
  if (carpetas.length === 0) return [{ carpeta: null, rutinas }];
  const secciones = carpetas.map((carpeta) => ({ carpeta, rutinas: rutinas.filter((r) => mismoId(r.carpetaId, carpeta._id)) }));
  const sueltas = rutinas.filter((r) => !carpetas.some((c) => mismoId(r.carpetaId, c._id)));
  return sueltas.length ? [...secciones, { carpeta: null, rutinas: sueltas }] : secciones;
};

// "de Torso": el nombre de la plantilla de una copia, buscándola entre las rutinas del usuario.
// null si no es una copia o si la plantilla ya no está.
export const nombrePlantilla = (rutinas, rutina) => {
  if (!rutina?.plantillaId) return null;
  return rutinas?.find((r) => mismoId(r._id, rutina.plantillaId))?.nombre ?? null;
};

// Lo que dice VoiceOver de la cabecera de una carpeta: "Gimnasio, 3 rutinas, abierta".
export const textoCabeceraCarpeta = (nombre, cuantas, plegada) =>
  `${nombre}, ${cuantas} ${cuantas === 1 ? 'rutina' : 'rutinas'}, ${plegada ? 'plegada' : 'abierta'}`;

// Las carpetas plegadas son una lista de ids que cada dispositivo recuerda (localStorage en la web,
// secure-store en la app). Plegar o desplegar una devuelve la lista nueva.
export const alternarPlegada = (plegadas = [], id) =>
  plegadas.includes(String(id)) ? plegadas.filter((x) => x !== String(id)) : [...plegadas, String(id)];
