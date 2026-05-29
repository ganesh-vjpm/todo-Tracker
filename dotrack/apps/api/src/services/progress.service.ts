import db from '../config/db';
import { calculateSubTodoRollup, calculateCompletionPct } from '@dotrack/shared';

/**
 * Recalculates and stores the progress log entry for a todo on a given date.
 * Called after every check-in submission.
 */
export async function recalculate(todoId: string, date: string): Promise<void> {
  const checkIns = await db('daily_checkins')
    .where({ todo_id: todoId, state: 'submitted' })
    .select('progress_points');

  const points = checkIns.map((c: { progress_points: number }) => c.progress_points);
  const completionPct = calculateCompletionPct(points);

  const subTodos = await db('sub_todos').where({ todo_id: todoId });
  const rollupPct = calculateSubTodoRollup(subTodos);

  await db('progress_logs')
    .insert({
      todo_id: todoId,
      date,
      points_earned: points.reduce((a: number, b: number) => a + b, 0),
      max_points: points.length * 10,
      completion_pct: completionPct,
      subtodo_rollup_pct: rollupPct,
    })
    .onConflict(['todo_id', 'date'])
    .merge();
}
