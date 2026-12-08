// Lectura de parámetros de la URL que comparten varios controladores.

// Convierte un parámetro de fecha (ISO, p. ej. 2026-01-31 o 2026-01-31T00:00:00Z).
// Devuelve undefined si no viene, o null si viene pero no es una fecha válida.
export const leerFecha = (valor) => {
  if (valor === undefined) return undefined;
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
};
