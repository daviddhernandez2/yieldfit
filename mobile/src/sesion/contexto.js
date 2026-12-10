import { api } from '@/api/sesion.js';

// Lo que la sesión en curso necesita de antes (13f), en una petición: GET /api/sessions/contexto
// devuelve { anteriores, datos, volumen, pesoCorporal } (la vez anterior y los datos del panel). La
// zona, la del móvil, para saber qué es "esta semana" en el volumen. Lo usan la sesión (al empezar)
// y elegir (al reemplazar o añadir). Sin respuesta buena, null: la sesión sigue sin panel.
const zona = () => Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';

// Los ids, ordenados (bloque 14): la respuesta no depende del orden, y así la misma rutina pide
// siempre la misma ruta y la caché de lecturas sirve la que se pidió de antemano (precargar.js).
export const pedirContexto = async (ids) => {
  const r = await api.pedir(`/sessions/contexto?exerciseIds=${[...new Set(ids)].sort().join(',')}&zona=${encodeURIComponent(zona())}`);
  return r.ok ? r.json() : null;
};

// Los ejercicios de la sesión que lo necesitan: los bloqueados (cardio) no tienen series ni panel.
export const idsSinBloquear = (sesion) => [...new Set(sesion.ejercicios.filter((ej) => !ej.bloqueado).map((ej) => ej.exerciseId))];
