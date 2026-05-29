import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import db from '../config/db';

const router = Router();
router.use(authMiddleware);

function getMondayOf(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split('T')[0];
}

async function buildWeeklySummary(userId: string, weekStart: string) {
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekEndStr = weekEnd.toISOString().split('T')[0];

  // Get check-ins for the week
  const checkIns = await db('daily_checkins')
    .join('todos', 'todos.id', 'daily_checkins.todo_id')
    .where('todos.user_id', userId)
    .whereBetween('daily_checkins.date', [weekStart, weekEndStr])
    .select('daily_checkins.*', 'todos.title as todo_title', 'todos.goal_type');

  const submitted = checkIns.filter((c: { state: string }) => c.state === 'submitted');
  const totalPoints = submitted.reduce((a: number, c: { progress_points: number }) => a + c.progress_points, 0);
  const targetPoints = submitted.length * 10;

  // Best/worst day
  const byDate: Record<string, number> = {};
  submitted.forEach((c: { date: string; progress_points: number }) => {
    byDate[c.date] = (byDate[c.date] ?? 0) + c.progress_points;
  });
  const dates = Object.entries(byDate);
  const bestDay = dates.length ? dates.reduce((a, b) => b[1] > a[1] ? b : a)[0] : null;
  const worstDay = dates.length ? dates.reduce((a, b) => b[1] < a[1] ? b : a)[0] : null;

  // Mood trend
  const moodCounts: Record<string, number> = {};
  submitted.forEach((c: { daily_status: string }) => { moodCounts[c.daily_status] = (moodCounts[c.daily_status] ?? 0) + 1; });

  // Streaks
  const streaks = await db('streak_records')
    .join('todos', 'todos.id', 'streak_records.todo_id')
    .where('todos.user_id', userId)
    .where('todos.goal_type', 'habit')
    .select('streak_records.current_streak', 'streak_records.longest_streak', 'todos.title');

  return {
    week_start: weekStart,
    week_end: weekEndStr,
    total_checkins: submitted.length,
    total_points: totalPoints,
    target_points: targetPoints,
    completion_pct: targetPoints > 0 ? Math.round((totalPoints / targetPoints) * 100) : 0,
    best_day: bestDay,
    worst_day: worstDay,
    mood_trend: moodCounts,
    streaks,
    skipped_days: checkIns.filter((c: { state: string }) => c.state === 'skipped').length,
    missed_days: checkIns.filter((c: { state: string }) => c.state === 'missed').length,
  };
}

// WR-01: Get current week review
router.get('/current', async (req, res, next) => {
  try {
    const weekStart = getMondayOf(new Date());
    const summary = await buildWeeklySummary(req.user!.id, weekStart);
    res.json({ success: true, data: summary });
  } catch (err) { next(err); }
});

// Get specific week
router.get('/:weekStart', async (req, res, next) => {
  try {
    const summary = await buildWeeklySummary(req.user!.id, req.params.weekStart);
    // Save/update in DB for history
    await db('weekly_reviews')
      .insert({ user_id: req.user!.id, week_start_date: req.params.weekStart, summary_json: JSON.stringify(summary) })
      .onConflict(['user_id', 'week_start_date']).merge();
    res.json({ success: true, data: summary });
  } catch (err) { next(err); }
});

// WR-06: List past weekly reviews
router.get('/', async (req, res, next) => {
  try {
    const reviews = await db('weekly_reviews').where({ user_id: req.user!.id })
      .orderBy('week_start_date', 'desc').limit(12);
    res.json({ success: true, data: reviews });
  } catch (err) { next(err); }
});

export default router;
