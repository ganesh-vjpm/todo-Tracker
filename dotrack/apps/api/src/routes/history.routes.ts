import { Router } from 'express';
import { getHistory, getTodoHistory } from '../controllers/history.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/', getHistory);
router.get('/todo/:todoId', getTodoHistory);

export default router;
