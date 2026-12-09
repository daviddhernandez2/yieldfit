import express from 'express';
import { list, create, update, ordenar, remove } from '../controllers/carpetaController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Carpetas de rutinas (bloque 16). Todas requieren autenticación.
router.use(requireAuth);

router.get('/', list);
router.post('/', create);
// Reordenar todas a la vez. No choca con /:id: aquel es PATCH y DELETE, y este, PUT.
router.put('/orden', ordenar);
router.patch('/:id', update);
router.delete('/:id', remove);

export default router;
