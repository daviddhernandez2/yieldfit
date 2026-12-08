import apiClient from '@/api/client.js';

// Registros de peso corporal (bloque 13, D4). Uno por día.

// GET /api/peso-corporal?desde=AAAA-MM-DD → { registros } de más antiguo a más reciente (como mucho
// 1000). Sin `desde`, todos (Perfil); con él, desde ese día (el widget del Dashboard, 12 semanas).
export const listPesos = (desde) => apiClient.get('/peso-corporal', { params: desde ? { desde } : undefined });

// POST /api/peso-corporal  { fecha: 'AAAA-MM-DD', kg } → { registro }. Si ese día ya tenía
// registro, lo sustituye.
export const registrarPeso = (fecha, kg) => apiClient.post('/peso-corporal', { fecha, kg });

// DELETE /api/peso-corporal/:id → 204
export const quitarPeso = (id) => apiClient.delete(`/peso-corporal/${id}`);
