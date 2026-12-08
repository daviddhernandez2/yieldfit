// Lo que la edición de una sesión del historial (bloque 13-4c, app/editar-sesion.jsx) comparte con
// otras pantallas, en memoria (como buzon.js: es solo el paso de una pantalla a otra):
//   - La sesión que se edita, prestada a app/elegir.jsx: para no ofrecer los ejercicios que ya
//     están y contar las series al reemplazar. Elegir no la cambia: deja las acciones en el buzón.
//   - Qué pantallas tienen que pedir la sesión otra vez tras guardar: el detalle (que se ve al
//     volver) y la lista del historial (fecha, volumen y récords pueden haber cambiado).

let prestada = null;

export const prestarSesion = (sesion) => {
  prestada = sesion;
};

export const sesionPrestada = () => prestada;

let porRecargar = new Set();

export const marcarEditada = () => {
  porRecargar = new Set(['detalle', 'lista']);
};

// true una sola vez por guardado y pantalla: quien lo lee, recarga.
export const tocaRecargar = (pantalla) => porRecargar.delete(pantalla);
