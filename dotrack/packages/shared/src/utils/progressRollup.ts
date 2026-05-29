import { PRIORITY_WEIGHTS } from '../constants/priorities';
import type { SubTodo } from '../types/subtodo.types';

/**
 * SUB-05, SUB-06
 * Calculates the weighted progress rollup from sub-todos to the parent todo.
 * Priority weighting: High = 50%, Medium = 30%, Low = 20%.
 */
export function calculateSubTodoRollup(subTodos: SubTodo[]): number {
  if (subTodos.length === 0) return 0;

  const totalWeight = subTodos.reduce(
    (sum, sub) => sum + PRIORITY_WEIGHTS[sub.priority],
    0
  );

  if (totalWeight === 0) return 0;

  const weightedProgress = subTodos.reduce(
    (sum, sub) => sum + sub.progress * PRIORITY_WEIGHTS[sub.priority],
    0
  );

  return Math.round(weightedProgress / totalWeight);
}

/**
 * PROG-03
 * Calculates overall todo completion % from daily check-in points.
 * Formula: (Sum of daily points earned / Sum of max possible points) * 100
 */
export function calculateCompletionPct(
  pointsEarned: number[],
  maxPointsPerDay: number = 10
): number {
  const totalEarned = pointsEarned.reduce((sum, p) => sum + p, 0);
  const totalMax = pointsEarned.length * maxPointsPerDay;
  if (totalMax === 0) return 0;
  return Math.round((totalEarned / totalMax) * 100);
}
