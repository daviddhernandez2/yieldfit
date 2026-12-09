import apiClient from '@/api/client.js';

// Las carpetas de rutinas (bloque 16). Un nivel, sin límite, cada usuario las suyas y en el orden
// que él elige. La rutina guarda el id de su carpeta (Workout.carpetaId): renombrar una carpeta no
// toca ninguna rutina.

// GET /api/carpetas → { carpetas: [{ _id, nombre, orden }] }, en su orden.
export const listCarpetas = () => apiClient.get('/carpetas');

// POST /api/carpetas { nombre } → 201 { carpeta }, al final. 409 si ya hay una con ese nombre (sin
// mirar mayúsculas ni tildes).
export const createCarpeta = (nombre) => apiClient.post('/carpetas', { nombre });

// PATCH /api/carpetas/:id { nombre } → { carpeta }: renombrar.
export const updateCarpeta = (id, nombre) => apiClient.patch(`/carpetas/${id}`, { nombre });

// PUT /api/carpetas/orden { ids } → { carpetas }: el orden nuevo, con todas las carpetas. 409 si la
// lista no es exactamente la del servidor (se ha creado o quitado una en otro dispositivo).
export const ordenarCarpetas = (ids) => apiClient.put('/carpetas/orden', { ids });

// DELETE /api/carpetas/:id → 204. Sus rutinas pasan a "Sin carpeta"; no se borra ninguna.
export const deleteCarpeta = (id) => apiClient.delete(`/carpetas/${id}`);
