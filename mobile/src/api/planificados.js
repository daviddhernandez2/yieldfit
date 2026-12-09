import { claveDia } from '@compartido/calendario.js';
import { proximos } from '@compartido/planificador.js';
import { api } from '@/api/sesion.js';

// Entrenamientos planificados (bloque 8c): /api/planificados, como client/src/api/planificados.js en
// la web. Cada función devuelve los datos o lanza un Error con el mensaje del servidor, para que la
// pantalla solo tenga que enseñarlo.
const pedir = async (ruta, opciones) => {
  const r = await api.pedir(ruta, opciones);
  if (r.status === 204) return null;
  const datos = await r.json().catch(() => null);
  if (!r.ok) throw new Error(datos?.message ?? 'No se ha podido guardar el cambio.');
  return datos;
};

// Los de un rango de días ('AAAA-MM-DD', hasta sin incluir): el calendario.
export const listarPlanificados = ({ desde, hasta }) => pedir(`/planificados?desde=${desde}&hasta=${hasta}`);

// Los primeros desde un día: Próximos.
export const proximosPlanificados = (desde, limite) => pedir(`/planificados?desde=${desde}&limite=${limite}`);

// { fecha, workoutId, nota?, semanas? }: crea uno o, si se repite, uno por semana.
export const crearPlanificado = (datos) => pedir('/planificados', { method: 'POST', body: JSON.stringify(datos) });

// Mover (fecha) o cambiar la nota.
export const cambiarPlanificado = (id, datos) => pedir(`/planificados/${id}`, { method: 'PATCH', body: JSON.stringify(datos) });

export const quitarPlanificado = (id) => pedir(`/planificados/${id}`, { method: 'DELETE' });

// Los n próximos de hoy en adelante, sin lo de hoy que ya está hecho (compartido → proximos). Para
// saberlo pide también las sesiones de hoy (límites del día en la zona del móvil, como el
// calendario). Lo usan Próximos (Calendario) y el widget Próximo entrenamiento, como cargarProximos
// en la web. Devuelve { hoy: 'AAAA-MM-DD', lista }.
export const cargarProximos = async (n) => {
  const hoy = claveDia(new Date());
  const inicio = new Date();
  inicio.setHours(0, 0, 0, 0);
  const fin = new Date(inicio);
  fin.setDate(fin.getDate() + 1);
  const zona = Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
  const [planes, dias] = await Promise.all([
    // Uno más, por si el de hoy ya está hecho.
    proximosPlanificados(hoy, n + 1),
    pedir(`/sessions/days?desde=${encodeURIComponent(inicio.toISOString())}&hasta=${encodeURIComponent(fin.toISOString())}&zona=${encodeURIComponent(zona)}`),
  ]);
  const sesionesPorDia = Object.fromEntries(dias.dias.map((d) => [d.dia, d.sesiones]));
  return { hoy, lista: proximos(planes.planificados, sesionesPorDia, hoy, n) };
};
