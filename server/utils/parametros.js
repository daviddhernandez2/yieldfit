// Lectura de parámetros de la URL que comparten varios controladores.

import mongoose from 'mongoose';

// Convierte un parámetro de fecha (ISO, p. ej. 2026-01-31 o 2026-01-31T00:00:00Z).
// Devuelve undefined si no viene, o null si viene pero no es una fecha válida.
export const leerFecha = (valor) => {
  if (valor === undefined) return undefined;
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
};

// El filtro de lugar de Volumen y Fuerza (bloque 19): ?lugar=<id>. Devuelve null si no viene (todos
// los lugares), el ObjectId si es válido, o undefined si no lo es (400). No hace falta comprobar que
// el lugar sea del usuario: las consultas ya filtran por userId, así que uno ajeno da cero sesiones.
export const leerLugarFiltro = (valor) => {
  if (valor === undefined || valor === '') return null;
  return mongoose.isValidObjectId(valor) ? new mongoose.Types.ObjectId(String(valor)) : undefined;
};
