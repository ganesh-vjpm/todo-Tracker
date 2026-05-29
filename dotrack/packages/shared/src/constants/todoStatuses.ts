import type { TodoStatus } from '../types/todo.types';

export const TODO_STATUS_LABELS: Record<TodoStatus, string> = {
  draft: 'Draft',
  active: 'Active',
  in_progress: 'In Progress',
  completed: 'Completed',
  overdue: 'Overdue',
  extended: 'Extended',
  abandoned: 'Abandoned',
};

// Valid status transitions
export const TODO_STATUS_TRANSITIONS: Record<TodoStatus, TodoStatus[]> = {
  draft: ['active'],
  active: ['in_progress', 'overdue'],
  in_progress: ['completed', 'overdue'],
  completed: [],
  overdue: ['extended', 'abandoned'],
  extended: ['in_progress', 'overdue'],
  abandoned: [],
};
