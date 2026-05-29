import type { GoalType } from '../types/todo.types';

export const GOAL_TYPES: Record<GoalType, { label: string; description: string }> = {
  habit: {
    label: 'Habit',
    description: 'A recurring daily activity you want to build and maintain with streak tracking.',
  },
  task: {
    label: 'Task',
    description: 'A one-time or short-term goal with a clear completion point.',
  },
  project: {
    label: 'Project',
    description: 'A multi-day structured goal with defined sub-tasks and milestones.',
  },
};
