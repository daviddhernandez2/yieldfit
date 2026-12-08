import express from 'express';
import { actividad, record, volumen, tonelaje } from '../controllers/estadisticasController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Estadísticas para los widgets del Dashboard (bloque 9d). Todas requieren autenticación.
router.use(requireAuth);

router.get('/actividad', actividad);
router.get('/record', record);
// La sección Volumen de Inicio (bloque 13d).
router.get('/volumen', volumen);
router.get('/tonelaje', tonelaje);

export default router;
