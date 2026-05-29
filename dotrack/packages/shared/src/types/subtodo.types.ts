import type { Priority } from './todo.types';

export type SubTodoStatus = 'not_started' | 'in_progress' | 'done';

export interface SubTodo {
  id: string;
  todo_id: string;
  day_plan_id?: string;
  name: string;
  description?: string;
  priority: Priority;
  status: SubTodoStatus;
  progress: number; // 0–100
  is_repeating: boolean;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface CreateSubTodoDto {
  todo_id: string;
  day_plan_id?: string;
  name: string;
  description?: string;
  priority: Priority;
  is_repeating: boolean;
}

export interface UpdateSubTodoDto {
  name?: string;
  description?: string;
  priority?: Priority;
  status?: SubTodoStatus;
  progress?: number;
  order?: number;
}
