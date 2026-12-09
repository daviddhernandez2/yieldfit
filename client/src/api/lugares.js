import apiClient from '@/api/client.js';

// Los lugares del entrenamiento (bloque 19). Cada usuario tiene los suyos (como mucho 20) y la
// sesión guarda solo el id: renombrar uno cambia el nombre en todo el historial.

// GET /api/lugares → { lugares: [{ _id, nombre }] }, por orden alfabético.
export const listLugares = () => apiClient.get('/lugares');

// POST /api/lugares { nombre } → 201 { lugar }. 409 si ya hay uno con ese nombre (sin mirar
// mayúsculas ni tildes); 400 si pasa del límite.
export const createLugar = (nombre) => apiClient.post('/lugares', { nombre });

// PATCH /api/lugares/:id { nombre } → { lugar }: renombrar.
export const updateLugar = (id, nombre) => apiClient.patch(`/lugares/${id}`, { nombre });

// DELETE /api/lugares/:id → 204. Sus sesiones se quedan sin lugar; no se borra ninguna.
export const deleteLugar = (id) => apiClient.delete(`/lugares/${id}`);
