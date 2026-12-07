import apiClient from '@/api/client.js';

// Registros de peso corporal (bloque 13, D4). Uno por día.

// GET /api/peso-corporal → { registros } de más antiguo a más reciente (como mucho 1000).
export const listPesos = () => apiClient.get('/peso-corporal');

// POST /api/peso-corporal  { fecha: 'AAAA-MM-DD', kg } → { registro }. Si ese día ya tenía
// registro, lo sustituye.
export const registrarPeso = (fecha, kg) => apiClient.post('/peso-corporal', { fecha, kg });

// DELETE /api/peso-corporal/:id → 204
export const quitarPeso = (id) => apiClient.delete(`/peso-corporal/${id}`);
