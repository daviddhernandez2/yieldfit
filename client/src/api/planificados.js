import apiClient from '@/api/client.js';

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
