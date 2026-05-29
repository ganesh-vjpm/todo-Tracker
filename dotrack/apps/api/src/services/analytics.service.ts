import db from '../config/db';
import { calculateCompletionPct } from '@dotrack/shared';
import type { OverallAnalytics } from '@dotrack/shared';
import { getUserPlan, PLAN_LIMITS } from './subscription.service';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export async function getOverall(userId: string, filters: Record<string, string>): Promise<OverallAnalytics & Record<string, unknown>> {
  const plan = await getUserPlan(userId);
  const isPro = PLAN_LIMITS[plan].analytics === 'full'; // ANL-11/12

  const todos = await db('todos').where({ user_id: userId }).whereNull('deleted_at');
  let ciQuery = db('daily_checkins')
    .join('todos', 'todos.id', 'daily_checkins.todo_id')
    .where('todos.user_id', userId)
    .select('daily_checkins.*');

  if (filters.from) ciQuery = ciQuery.where('daily_checkins.date', '>=', filters.from);
  if (filters.to)   ciQuery = ciQuery.where('daily_checkins.date', '<=', filters.to);

  const checkIns = await ciQuery;
  const submitted = checkIns.filter((c: { state: string }) => c.state === 'submitted');
  const totalPoints = submitted.reduce((s: number, c: { progress_points: number }) => s + c.progress_points, 0);

  // avg_completion_pct
  const todoIds = [...new Set(submitted.map((c: { todo_id: string }) => c.todo_id))];
  let sumPct = 0;
  for (const tid of todoIds) {
    const pts = submitted.filter((c: { todo_id: string }) => c.todo_id === tid).map((c: { progress_points: number }) => c.progress_points);
    sumPct += calculateCompletionPct(pts);
  }
  const avgCompletionPct = todoIds.length > 0 ? Math.round(sumPct / todoIds.length) : 0;

  // best / worst day by total points
  const pointsByDate: Record<string, number> = {};
  for (const c of submitted) {
    const d = (c as { date: string; progress_points: number }).date;
    pointsByDate[d] = (pointsByDate[d] ?? 0) + (c as { progress_points: number }).progress_points;
  }
  const dates = Object.entries(pointsByDate);
  const bestDay = dates.length > 0 ? dates.reduce((a, b) => (b[1] > a[1] ? b : a))[0] : '';
  const worstDay = dates.length > 0 ? dates.reduce((a, b) => (b[1] < a[1] ? b : a))[0] : '';

  const base: OverallAnalytics = {
    total_todos: todos.length,
    completed_todos: todos.filter((t: { status: string }) => t.status === 'completed').length,
    abandoned_todos: todos.filter((t: { status: string }) => t.status === 'abandoned').length,
    avg_completion_pct: avgCompletionPct,
    total_points_earned: totalPoints,
    best_day: bestDay,
    worst_day: worstDay,
  };

  // ANL-11: free users get basic only
  if (!isPro) return { ...base, plan: 'free', analytics_restricted: true };

  // ANL-09: mood to performance correlation (after 30+ days of data)
  let moodCorrelation: Record<string, { avg_points: number; count: number }> | null = null;
  if (submitted.length >= 30) {
    const moodMap: Record<string, number[]> = {};
    submitted.forEach((c: { daily_status: string; progress_points: number }) => {
      if (!moodMap[c.daily_status]) moodMap[c.daily_status] = [];
      moodMap[c.daily_status].push(c.progress_points);
    });
    moodCorrelation = {};
    for (const [mood, pts] of Object.entries(moodMap)) {
      moodCorrelation[mood] = {
        avg_points: Math.round((pts.reduce((a, b) => a + b, 0) / pts.length) * 10) / 10,
        count: pts.length,
      };
    }
  }

  // ANL-10: best performing day of the week
  const pointsByDow: Record<number, number[]> = {};
  submitted.forEach((c: { date: string; progress_points: number }) => {
    const dow = new Date(c.date + 'T12:00:00').getDay();
    if (!pointsByDow[dow]) pointsByDow[dow] = [];
    pointsByDow[dow].push(c.progress_points);
  });
  let bestDayOfWeek: string | null = null;
  if (Object.keys(pointsByDow).length > 0) {
    const avgByDow = Object.entries(pointsByDow).map(([dow, pts]) => ({
      dow: parseInt(dow), avg: pts.reduce((a, b) => a + b, 0) / pts.length,
    }));
    const best = avgByDow.reduce((a, b) => b.avg > a.avg ? b : a);
    bestDayOfWeek = DAY_NAMES[best.dow];
  }

  return {
    ...base,
    plan,
    analytics_restricted: false,
    mood_correlation: moodCorrelation,
    best_day_of_week: bestDayOfWeek,
  };
}

export async function getByTodo(todoId: string, userId: string, filters: Record<string, string>) {
  await db('todos').where({ id: todoId, user_id: userId }).first().then((t: unknown) => {
    if (!t) throw Object.assign(new Error('Todo not found'), { status: 404 });
  });

  const plan = await getUserPlan(userId);
  const isPro = PLAN_LIMITS[plan].analytics === 'full';

  let query = db('daily_checkins').where({ todo_id: todoId });
  if (filters.from) query = query.where('date', '>=', filters.from);
  if (filters.to)   query = query.where('date', '<=', filters.to);

  const checkIns = await query.orderBy('date', 'asc');
  const submitted = checkIns.filter((c: { state: string }) => c.state === 'submitted');
  const points = submitted.map((c: { progress_points: number }) => c.progress_points);

  // Streak from streak_records
  const streakRecord = await db('streak_records').where({ todo_id: todoId }).first();

  // Basic for all users
  const base = {
    check_ins: checkIns,
    completion_pct: calculateCompletionPct(points),
    total_points: points.reduce((a: number, b: number) => a + b, 0),
    streak: streakRecord ? {
      current_streak: streakRecord.current_streak,
      longest_streak: streakRecord.longest_streak,
      last_checkin_date: streakRecord.last_checkin_date,
    } : null,
  };

  if (!isPro) return { ...base, analytics_restricted: true };

  // ANL-09: mood correlation for this todo
  let moodCorrelation: Record<string, { avg_points: number; count: number }> | null = null;
  if (submitted.length >= 30) {
    const moodMap: Record<string, number[]> = {};
    submitted.forEach((c: { daily_status: string; progress_points: number }) => {
      if (!moodMap[c.daily_status]) moodMap[c.daily_status] = [];
      moodMap[c.daily_status].push(c.progress_points);
    });
    moodCorrelation = {};
    for (const [mood, pts] of Object.entries(moodMap)) {
      moodCorrelation[mood] = { avg_points: Math.round((pts.reduce((a, b) => a + b, 0) / pts.length) * 10) / 10, count: pts.length };
    }
  }

  return { ...base, analytics_restricted: false, mood_correlation: moodCorrelation };
}
