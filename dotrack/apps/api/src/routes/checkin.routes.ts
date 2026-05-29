import { Router } from 'express';
import { getCheckIns, submitCheckIn, skipCheckIn } from '../controllers/checkin.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createCheckInSchema } from '../validators/checkin.validator';

const router = Router();

router.use(authMiddleware);

router.get('/todo/:todoId', getCheckIns);
router.post('/', validate(createCheckInSchema), submitCheckIn);
router.post('/todo/:todoId/skip', skipCheckIn);

export default router;
