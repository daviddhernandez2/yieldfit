import apiClient from '@/api/client.js';

// GET /api/workouts
// Devuelve las rutinas del usuario, ordenadas por createdAt descendente.
export const listWorkouts = () => {
  return apiClient.get('/workouts');
};

// GET /api/workouts/:id
export const getWorkout = (id) => {
  return apiClient.get(`/workouts/${id}`);
};

// POST /api/workouts
// El servidor reasigna el campo "orden" de cada ejercicio según el índice del array.
export const createWorkout = (data) => {
  return apiClient.post('/workouts', data);
};

// PUT /api/workouts/:id
export const updateWorkout = (id, data) => {
  return apiClient.put(`/workouts/${id}`, data);
};

// DELETE /api/workouts/:id
export const deleteWorkout = (id) => {
  return apiClient.delete(`/workouts/${id}`);
};

// POST /api/workouts/:id/copia → 201 { workout }: "Duplicar" (bloque 16). El servidor copia la
// rutina entera como "Torso (copia)" en la misma carpeta y le apunta su plantilla (plantillaId).
export const copiaWorkout = (id) => {
  return apiClient.post(`/workouts/${id}/copia`);
};

// GET /api/workouts/resumen?ids=a,b → { resumenes: { <id>: { nombre, ejercicios: [{ nombre,
// numSeries }], ultimaSesion } } }: widget "Empezar rutina" del Dashboard (bloque 9d), todas sus
// rutinas en una petición. Las rutinas que ya no existen no vienen.
export const getResumenRutinas = (ids) => {
  return apiClient.get('/workouts/resumen', { params: { ids: [...new Set(ids)].join(',') } });
};
