import type { Priority } from '../types/todo.types';

// SUB-06: Priority weighting for progress rollup
export const PRIORITY_WEIGHTS: Record<Priority, number> = {
  high: 0.5,
  medium: 0.3,
  low: 0.2,
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};
