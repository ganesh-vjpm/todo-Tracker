import cron from 'node-cron';
import { runMorningBriefing } from '../jobs/morningBriefing.job';
import { runEveningCheckIn } from '../jobs/eveningCheckin.job';
import { runOverdueDetection } from '../jobs/overdueDetection.job';
import { runGracePeriodLock } from '../jobs/gracePeriodLock.job';
import db from '../config/db';
import { scheduleForUser } from './notification.service';

/**
 * All cron jobs run every minute and self-filter by user timezone.
 */
export function initScheduler(): void {
  // Morning briefing — every minute, fires for users whose local time matches their morningTime
  cron.schedule('* * * * *', runMorningBriefing);

  // Evening check-in — every minute, fires for users whose local time matches their eveningTime
  cron.schedule('* * * * *', runEveningCheckIn);

  // Overdue detection — once per day at midnight UTC
  cron.schedule('0 0 * * *', runOverdueDetection);

  // Grace period lock — once per hour
  cron.schedule('0 * * * *', runGracePeriodLock);

  // NOTIF-05: Weekly review — every minute, fires for users whose local Sunday 19:00 matches
  cron.schedule('* * * * *', runWeeklyReviewNotification);

  console.log('[Scheduler] Cron jobs initialized');
}

async function runWeeklyReviewNotification(): Promise<void> {
  try {
    const users = await db('users')
      .whereRaw(`preferences->'notifications'->>'weeklyReviewEnabled' != 'false'`);

    for (const user of users) {
      // Fire at 19:00 on Sundays in user's local timezone
      const now = new Date();
      const local = new Intl.DateTimeFormat('en-GB', {
        weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false,
        timeZone: user.timezone ?? 'UTC',
      }).format(now).replace(',', '').trim(); // e.g. "Sun 19:00"

      if (!local.startsWith('Sun') || !local.includes('19:00')) continue;

      // Build weekly stats for the email
      const weekStart = getMonday(now);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      const checkIns = await db('daily_checkins')
        .join('todos', 'todos.id', 'daily_checkins.todo_id')
        .where('todos.user_id', user.id)
        .whereBetween('daily_checkins.date', [weekStart, weekEnd.toISOString().split('T')[0]])
        .where('daily_checkins.state', 'submitted')
        .select('daily_checkins.progress_points', 'daily_checkins.date');

      const totalPoints = checkIns.reduce((a: number, c: { progress_points: number }) => a + c.progress_points, 0);
      const maxPoints = checkIns.length * 10;
      const completionPct = maxPoints > 0 ? Math.round((totalPoints / maxPoints) * 100) : 0;

      const byDate: Record<string, number> = {};
      checkIns.forEach((c: { date: string; progress_points: number }) => {
        byDate[c.date] = (byDate[c.date] ?? 0) + c.progress_points;
      });
      const dates = Object.entries(byDate);
      const bestDay = dates.length ? dates.reduce((a, b) => b[1] > a[1] ? b : a)[0] : null;

      await scheduleForUser(user.id, 'weekly_review', undefined, {
        total_points: totalPoints, completion_pct: completionPct, best_day: bestDay,
      });
    }
  } catch (err) {
    console.error('[WeeklyReview] Cron error:', err);
  }
}

function getMonday(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split('T')[0];
}
