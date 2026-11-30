// Utilidades para gestionar la sesión activa en localStorage.
// Centralizar aquí la clave y los métodos evita errores de tipeo
// y facilita cambios futuros (por ejemplo, migrar a IndexedDB).

const STORAGE_KEY = "yieldfit_active_session";

// Evento personalizado que se dispara en la misma pestaña cuando la
// sesión activa cambia. El hook useActiveSession lo escucha para
// mantenerse sincronizado.
const EVENT_NAME = "yieldfit:active-session-changed";

// Lee la sesión activa. Devuelve null si no hay o si el JSON está corrupto.
export const readActiveSession = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
};

// Guarda o actualiza la sesión activa completa.
// Dispara el evento global para que los componentes suscritos
// (MiniSession, etc.) se re-rendericen.
export const writeActiveSession = (session) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch {
    // Cuota excedida u otro problema: falla silenciosamente.
  }
};

// Limpia la sesión activa. Se llama tras "Terminar" o al descartar.
// Dispara el evento global para ocultar la MiniSession.
export const clearActiveSession = () => {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(EVENT_NAME));
};

// Lo que no depende de dónde se guarda (construir la sesión, el reducer, el resumen, el envío)
// está en compartido/sesionActiva.js, igual para la web y la app móvil (bloque 12).
