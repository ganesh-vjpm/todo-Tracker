import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import todoRoutes from './todo.routes';
import dayPlanRoutes from './dayplan.routes';
import subTodoRoutes from './subtodo.routes';
import checkInRoutes from './checkin.routes';
import historyRoutes from './history.routes';
import analyticsRoutes from './analytics.routes';
import notificationRoutes from './notification.routes';
import exportRoutes from './export.routes';
import subscriptionRoutes from './subscription.routes';
import tagsRoutes from './tags.routes';
import intentionRoutes from './intention.routes';
import focusRoutes from './focus.routes';
import weeklyReviewRoutes from './weekly-review.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/todos', todoRoutes);
router.use('/day-plans', dayPlanRoutes);
router.use('/sub-todos', subTodoRoutes);
router.use('/check-ins', checkInRoutes);
router.use('/history', historyRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/notifications', notificationRoutes);
router.use('/export', exportRoutes);
router.use('/subscription', subscriptionRoutes);
router.use('/tags', tagsRoutes);
router.use('/intentions', intentionRoutes);
router.use('/focus', focusRoutes);
router.use('/weekly-reviews', weeklyReviewRoutes);

export default router;
