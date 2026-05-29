import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import db from '../config/db';

const router = Router();
router.use(authMiddleware);

// FOCUS-01: Start a focus session
router.post('/start', async (req, res, next) => {
  try {
    const { todo_id, sub_todo_id, work_minutes = 25, break_minutes = 5 } = req.body;
    // Cancel any running sessions first
    await db('focus_sessions').where({ user_id: req.user!.id, status: 'running' }).update({ status: 'canceled', ended_at: new Date() });
    const [session] = await db('focus_sessions').insert({
      user_id: req.user!.id, todo_id, sub_todo_id, work_minutes, break_minutes, status: 'running',
    }).returning('*');
    res.status(201).json({ success: true, data: session });
  } catch (err) { next(err); }
});

// FOCUS-07: Pause
router.post('/:id/pause', async (req, res, next) => {
  try {
    const [session] = await db('focus_sessions').where({ id: req.params.id, user_id: req.user!.id })
      .update({ status: 'paused' }).returning('*');
    res.json({ success: true, data: session });
  } catch (err) { next(err); }
});

// FOCUS-07: Resume
router.post('/:id/resume', async (req, res, next) => {
  try {
    const [session] = await db('focus_sessions').where({ id: req.params.id, user_id: req.user!.id })
      .update({ status: 'running' }).returning('*');
    res.json({ success: true, data: session });
  } catch (err) { next(err); }
});

// FOCUS-04: Complete with points
router.post('/:id/complete', async (req, res, next) => {
  try {
    const { points_earned } = req.body;
    const session = await db('focus_sessions').where({ id: req.params.id, user_id: req.user!.id }).first();
    if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });
    const durationMs = Date.now() - new Date(session.started_at).getTime();
    const duration_minutes = Math.round(durationMs / 60000);
    const [updated] = await db('focus_sessions').where({ id: req.params.id })
      .update({ status: 'completed', ended_at: new Date(), duration_minutes, points_earned })
      .returning('*');
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// FOCUS-07: Cancel
router.post('/:id/cancel', async (req, res, next) => {
  try {
    const [session] = await db('focus_sessions').where({ id: req.params.id, user_id: req.user!.id })
      .update({ status: 'canceled', ended_at: new Date() }).returning('*');
    res.json({ success: true, data: session });
  } catch (err) { next(err); }
});

// Get active session
router.get('/active', async (req, res, next) => {
  try {
    const session = await db('focus_sessions').where({ user_id: req.user!.id, status: 'running' }).first();
    res.json({ success: true, data: session ?? null });
  } catch (err) { next(err); }
});

// FOCUS-05: history
router.get('/history', async (req, res, next) => {
  try {
    const sessions = await db('focus_sessions').where({ user_id: req.user!.id })
      .whereIn('status', ['completed', 'canceled']).orderBy('started_at', 'desc').limit(50);
    res.json({ success: true, data: sessions });
  } catch (err) { next(err); }
});

export default router;
