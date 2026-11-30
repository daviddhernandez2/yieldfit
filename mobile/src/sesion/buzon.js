// Acciones para la sesión activa que se deciden en otra pantalla (bloque 12): elegir un ejercicio
// para reemplazar o añadir. La pantalla de elegir no toca la sesión: deja aquí las acciones del
// reducer y, al volver, la sesión las recoge y las aplica con SU reducer (así hay un solo sitio que
// cambia la sesión y la guarda). Vive en memoria: es solo el paso de una pantalla a otra.
let pendientes = [];

export const dejarAcciones = (acciones) => {
  pendientes = [...pendientes, ...acciones];
};

export const recogerAcciones = () => {
  const todas = pendientes;
  pendientes = [];
  return todas;
};
