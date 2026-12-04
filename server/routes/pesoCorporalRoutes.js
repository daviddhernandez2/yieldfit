import express from 'express';
import { list, create, remove } from '../controllers/pesoCorporalController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Registros de peso corporal (bloque 13, D4). Todas requieren autenticación.
router.use(requireAuth);

router.get('/', list);
router.post('/', create);
router.delete('/:id', remove);

export default router;
