import type { Request, Response, NextFunction } from 'express';
import * as notificationService from '../services/notification.service';

export async function registerPushToken(req: Request, res: Response, next: NextFunction) {
  try {
    await notificationService.registerToken(req.user!.id, req.body);
    res.json({ success: true, message: 'Push token registered' });
  } catch (err) { next(err); }
}

export async function getNotifications(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await notificationService.getAll(req.user!.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
}

export async function updateNotificationSettings(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await notificationService.updateSettings(req.user!.id, req.body);
    res.json({ success: true, data });
  } catch (err) { next(err); }
}

// CHECK-11: snooze 9PM check-in reminder by 30 or 60 minutes
export async function snoozeNotification(req: Request, res: Response, next: NextFunction) {
  try {
    const { minutes = 30 } = req.body as { minutes?: number };
    if (![30, 60].includes(minutes)) throw Object.assign(new Error('minutes must be 30 or 60'), { status: 400 });
    const snoozeUntil = new Date(Date.now() + minutes * 60 * 1000);
    // Store snooze in user preferences
    const db = (await import('../config/db')).default;
    await db('users').where({ id: req.user!.id }).update({
      preferences: db.raw(`preferences || ?::jsonb`, [JSON.stringify({ snoozedUntil: snoozeUntil.toISOString() })]),
    });
    res.json({ success: true, data: { snooze_until: snoozeUntil } });
  } catch (err) { next(err); }
}
