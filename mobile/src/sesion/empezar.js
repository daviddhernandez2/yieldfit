import { prepararSesion } from '@compartido/sesionActiva.js';
import { api } from '@/api/sesion.js';
import { cargarOpciones } from '@/datos/opciones.js';
import { crearId, guardado } from './index.js';

// Empezar una rutina (bloque 12): lo mismo que useStartSession en la web. Se piden a la vez la
// rutina, el catálogo del usuario y las opciones; qué entra y qué se bloquea lo decide
// prepararSesion (compartido/), igual que en la web. Devuelve { sesion } o { error }.
export const empezarRutina = async (workoutId) => {
  try {
    const [rRutina, rCatalogo, opciones] = await Promise.all([
      api.pedir(`/workouts/${workoutId}`),
      api.pedir('/exercises'),
      cargarOpciones(),
    ]);
    if (!rRutina.ok || !rCatalogo.ok) throw new Error();
    const { workout } = await rRutina.json();
    const { exercises } = await rCatalogo.json();
    const { sesion, error } = prepararSesion({ workout, catalogo: exercises, opciones, crearId });
    if (error) return { error };
    await guardado.escribirSesion(sesion);
    return { sesion };
  } catch {
    return { error: 'No se pudo empezar la rutina. Revisa la conexión e inténtalo de nuevo.' };
  }
};
