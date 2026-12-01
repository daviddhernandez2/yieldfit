// Cálculos y textos del historial de sesiones (bloque 12c): los usan la web (History y
// SessionDetail, que tenían cada una su copia) y la app (pestaña Historial y detalle de una sesión).

// "lunes, 30 de nov de 2026 · 18:34" (lista) o "lunes, 30 de noviembre de 2026 · 18:34" (detalle).
// En minúsculas, como el resto de fechas de la app. En la hora local del dispositivo.
export const formatFechaSesion = (fecha, { mesLargo = false } = {}) => {
  const d = new Date(fecha);
  const dia = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: mesLargo ? 'long' : 'short', year: 'numeric' });
  const hora = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  return `${dia} · ${hora}`;
};

// Peso total levantado: la suma de peso × reps de todas las series. Una serie sin peso o sin reps
// (p. ej. importada de Strong a medias) cuenta 0.
export const pesoTotal = (sesion) =>
  sesion.ejercicios.reduce((total, ej) => total + ej.sets.reduce((sub, s) => sub + (s.peso || 0) * (s.reps || 0), 0), 0);

// Número de series de la sesión.
export const totalSeries = (sesion) => sesion.ejercicios.reduce((n, ej) => n + ej.sets.length, 0);
