import express from 'express';
import { list, getOne, create, update, remove, previousSets, contexto, previousNote, days, records } from '../controllers/sessionController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(requireAuth);

router.get('/', list);
// Antes de '/:id': si no, Express tomaría "previous-sets", "contexto", "previous-note", "days" o "records"
// por un id.
router.get('/previous-sets', previousSets);
router.get('/contexto', contexto);
router.get('/previous-note', previousNote);
router.get('/days', days);
router.get('/records', records);
router.get('/:id', getOne);
router.post('/', create);
// Editar una sesión del historial (bloque 13-4c). El PUT antiguo se quitó porque regeneraba
// los snapshots con los nombres actuales (0004); este conserva los de los ejercicios que ya
// estaban y recalcula el 1RM y los récords.
router.put('/:id', update);
router.delete('/:id', remove);

export default router;