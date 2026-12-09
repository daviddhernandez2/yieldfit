import apiClient from '@/api/client.js';
import { getTrainedDays } from '@/api/sessions.js';
import { claveDia } from '@compartido/calendario.js';
import { proximos } from '@compartido/planificador.js';

// Entrenamientos planificados del Calendario (bloque 8c). Las fechas, como días 'AAAA-MM-DD'.

// Los de un rango (un año del calendario): { desde, hasta }.
export const listPlanificados = ({ desde, hasta }) => apiClient.get('/planificados', { params: { desde, hasta } });

// Los primeros desde un día (Próximos): como mucho `limite`.
export const proximosPlanificados = (desde, limite) => apiClient.get('/planificados', { params: { desde, limite } });

// { fecha, workoutId, nota?, semanas? }: con semanas, ese día y los mismos de las siguientes.
export const crearPlanificado = (datos) => apiClient.post('/planificados', datos);

// { fecha?, nota? }: mover a otro día o cambiar la nota.
export const cambiarPlanificado = (id, datos) => apiClient.patch(`/planificados/${id}`, datos);

export const quitarPlanificado = (id) => apiClient.delete(`/planificados/${id}`);

// Los n próximos de hoy en adelante, sin lo de hoy que ya está hecho (compartido → proximos). Para
// saberlo pide también las sesiones de hoy (límites del día en la zona del navegador, como el
// calendario). Lo usan Próximos (Calendario) y el widget Próximo entrenamiento.
// Devuelve { hoy: 'AAAA-MM-DD', lista }.
export const cargarProximos = async (n) => {
  const hoy = claveDia(new Date());
  const inicio = new Date();
  inicio.setHours(0, 0, 0, 0);
  const fin = new Date(inicio);
  fin.setDate(fin.getDate() + 1);
  const [planes, dias] = await Promise.all([
    // Uno más, por si el de hoy ya está hecho.
    proximosPlanificados(hoy, n + 1),
    getTrainedDays({ desde: inicio.toISOString(), hasta: fin.toISOString() }),
  ]);
  const sesionesPorDia = Object.fromEntries(dias.data.dias.map((d) => [d.dia, d.sesiones]));
  return { hoy, lista: proximos(planes.data.planificados, sesionesPorDia, hoy, n) };
};
