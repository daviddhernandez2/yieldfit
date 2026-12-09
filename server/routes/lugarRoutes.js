import express from 'express';
import { list, create, update, remove } from '../controllers/lugarController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Lugares del entrenamiento (bloque 19). Todas requieren autenticación.
router.use(requireAuth);

router.get('/', list);
router.post('/', create);
router.patch('/:id', update);
router.delete('/:id', remove);

export default router;
