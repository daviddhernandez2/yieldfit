import express from 'express';
import { list, create, update, remove } from '../controllers/planificadoController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Entrenamientos planificados del Calendario (bloque 8c). Todas requieren autenticación.
router.use(requireAuth);

router.get('/', list);
router.post('/', create);
router.patch('/:id', update);
router.delete('/:id', remove);

export default router;
