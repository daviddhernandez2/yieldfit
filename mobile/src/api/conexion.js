import { useSyncExternalStore } from 'react';

// El aviso de conexión (bloque 14, tarjeta Sin conexión): el estado lo lleva el cliente de la API
// (clienteApi.js, estadoConexion); aquí, el hook para las pantallas y el texto de la hora.

// "datos de las 10:32" si son de hoy; si no, "datos del 9/12". hora y ahora en milisegundos.
// Sin hora (no se ha enseñado nada guardado), null: el aviso dice solo "Sin conexión".
export const textoDatosDe = (hora, ahora = Date.now()) => {
  if (hora === null || hora === undefined) return null;
  const d = new Date(hora);
  const hoy = new Date(ahora);
  const dosCifras = (n) => String(n).padStart(2, '0');
  if (d.toDateString() === hoy.toDateString()) return `datos de las ${dosCifras(d.getHours())}:${dosCifras(d.getMinutes())}`;
  return `datos del ${d.getDate()}/${d.getMonth() + 1}`;
};

// { sinConexion, hora } del cliente que se pase (el de la app, src/api/sesion.js).
export const useConexion = (api) => useSyncExternalStore(api.suscribirConexion, api.estadoConexion);
