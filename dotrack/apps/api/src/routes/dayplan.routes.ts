import { Router } from 'express';
import { getDayPlans, createDayPlan, updateDayPlan, deleteDayPlan } from '../controllers/dayplan.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createDayPlanSchema, updateDayPlanSchema } from '../validators/dayplan.validator';

const router = Router();

router.use(authMiddleware);

router.get('/todo/:todoId', getDayPlans);
router.post('/', validate(createDayPlanSchema), createDayPlan);
router.patch('/:id', validate(updateDayPlanSchema), updateDayPlan);
router.delete('/:id', deleteDayPlan);

export default router;
