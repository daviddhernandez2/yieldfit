// El borrador de la sesión que se está editando (bloque 13-4c), en localStorage, como la sesión
// activa (utils/activeSession.js) pero con su propia clave: editar el historial no toca el
// entreno en curso. Sirve para que reemplazar o añadir un ejercicio (otra página) y recargar no
// pierdan lo editado. Hay uno a la vez: { sesionId, inicial, sesion }, donde `inicial` es el
// estado recién leído del servidor (para saber si hay cambios) y `sesion`, el actual.

const STORAGE_KEY = 'yieldfit_edicion_sesion';

export const leerEdicion = (sesionId) => {
  try {
    const borrador = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return borrador?.sesionId === sesionId ? borrador : null;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
};

export const escribirEdicion = (borrador) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(borrador));
  } catch {
    // Cuota excedida: se sigue editando en memoria.
  }
};

export const borrarEdicion = () => localStorage.removeItem(STORAGE_KEY);
