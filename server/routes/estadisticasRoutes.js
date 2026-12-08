import express from 'express';
import { actividad, record, volumen, fuerza, fuerzaEjercicio } from '../controllers/estadisticasController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Estadísticas para los widgets del Dashboard (bloque 9d). Todas requieren autenticación.
router.use(requireAuth);

router.get('/actividad', actividad);
router.get('/record', record);
// La sección Volumen de Inicio (bloque 13d).
router.get('/volumen', volumen);
// La sección Fuerza de Inicio (bloque 13e): la lista y el detalle de un ejercicio.
router.get('/fuerza', fuerza);
router.get('/fuerza/:exerciseId', fuerzaEjercicio);

export default router;
