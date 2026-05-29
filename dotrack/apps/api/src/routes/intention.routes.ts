import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import db from '../config/db';

const router = Router();
router.use(authMiddleware);

// GET /intentions/:date  — get intention for a given date (YYYY-MM-DD)
router.get('/:date', async (req, res, next) => {
  try {
    const intention = await db('daily_intentions')
      .where({ user_id: req.user!.id, date: req.params.date })
      .first();
    res.json({ success: true, data: intention ?? null });
  } catch (err) { next(err); }
});

// PUT /intentions/:date  — upsert intention for a date
router.put('/:date', async (req, res, next) => {
  try {
    const { intention } = req.body;
    if (!intention) throw Object.assign(new Error('intention text required'), { status: 400 });
    const [row] = await db('daily_intentions')
      .insert({ user_id: req.user!.id, date: req.params.date, intention })
      .onConflict(['user_id', 'date'])
      .merge({ intention, updated_at: new Date() })
      .returning('*');
    res.json({ success: true, data: row });
  } catch (err) { next(err); }
});

// DELETE /intentions/:date
router.delete('/:date', async (req, res, next) => {
  try {
    await db('daily_intentions').where({ user_id: req.user!.id, date: req.params.date }).delete();
    res.json({ success: true });
  } catch (err) { next(err); }
});

export default router;
