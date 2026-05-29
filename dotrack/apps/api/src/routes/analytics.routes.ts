import { Router } from 'express';
import { getOverallAnalytics, getTodoAnalytics } from '../controllers/analytics.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/', getOverallAnalytics);
router.get('/todo/:todoId', getTodoAnalytics);

export default router;
