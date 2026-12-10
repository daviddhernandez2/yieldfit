import { prepararSesion } from '@compartido/sesionActiva.js';
import { api } from '@/api/sesion.js';
import { cargarOpciones } from '@/datos/opciones.js';
import { idsSinBloquear, pedirContexto } from './contexto.js';

// Lo que hace falta para empezar a entrenar sin red (bloque 14): con red, se pide de antemano lo que
// pedirá cada rutina al empezar (la rutina, la vez anterior y el panel, y la nota de la última vez),
// solo para que la caché de lecturas (src/api/cacheLecturas.js) lo tenga. Las rutas tienen que ser
// EXACTAMENTE las que se piden al empezar (empezar.js y app/sesion.jsx): por eso los ids del
// contexto salen de prepararSesion, como en la sesión, y pedirContexto los ordena.
//
// Lo llama la pestaña Entrenar al cargar su lista. Una rutina detrás de otra (no todas a la vez, para
// no cargar el servidor) y como mucho una vez cada INTERVALO: el contexto lee el historial de los
// ejercicios. Si una petición no llega (sin red), se para: no tiene sentido seguir.
const INTERVALO_MS = 30 * 60 * 1000;
let ultima = 0;
let enMarcha = false;

export const precargarRutinas = async (rutinas) => {
  if (enMarcha || Date.now() - ultima < INTERVALO_MS || !rutinas?.length) return;
  enMarcha = true;
  try {
    const [rCatalogo, opciones] = await Promise.all([api.pedir('/exercises'), cargarOpciones()]);
    if (!rCatalogo.ok || rCatalogo.desdeCache) return;
    const { exercises } = await rCatalogo.json();
    for (const { _id } of rutinas) {
      const r = await api.pedir(`/workouts/${_id}`);
      if (r.desdeCache) return; // se ha ido la red
      if (!r.ok) continue;
      const { workout } = await r.json();
      const { sesion } = prepararSesion({ workout, catalogo: exercises, opciones, crearId: () => '' });
      const ids = sesion ? idsSinBloquear(sesion) : [];
      if (ids.length) await pedirContexto(ids);
      await api.pedir(`/sessions/previous-note?workoutId=${_id}`);
    }
    ultima = Date.now();
  } catch {
    // Sin red a mitad: se intentará la próxima vez.
  } finally {
    enMarcha = false;
  }
};
