import { Router } from 'express';
import { registerPushToken, getNotifications, updateNotificationSettings, snoozeNotification } from '../controllers/notification.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { scheduleForUser } from '../services/notification.service';

const router = Router();

router.use(authMiddleware);

router.post('/token', registerPushToken);
router.get('/', getNotifications);
router.patch('/settings', updateNotificationSettings);
router.post('/snooze', snoozeNotification);

// DEV: test endpoint — trigger any notification type immediately
// POST /api/v1/notifications/test  { type: 'evening_checkin' | 'morning_briefing' | 'overdue_alert' }
router.post('/test', async (req, res, next) => {
  try {
    const { type = 'evening_checkin' } = req.body;
    await scheduleForUser(req.user!.id, type);
    res.json({ success: true, message: `Triggered "${type}" notification for user ${req.user!.id}` });
  } catch (err) { next(err); }
});

export default router;
