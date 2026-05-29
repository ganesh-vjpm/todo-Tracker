export type GoalType = 'habit' | 'task' | 'project';

export type TodoStatus =
  | 'draft'
  | 'active'
  | 'in_progress'
  | 'completed'
  | 'overdue'
  | 'extended'
  | 'abandoned';

export type Priority = 'high' | 'medium' | 'low';

export interface Todo {
  id: string;
  user_id: string;
  goal_type: GoalType;
  title: string;
  description?: string;
  due_date: string; // ISO date
  priority: Priority;
  status: TodoStatus;
  category?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateTodoDto {
  goal_type: GoalType;
  title: string;
  description?: string;
  due_date: string;
  priority: Priority;
  category?: string;
}

export interface UpdateTodoDto {
  title?: string;
  description?: string;
  due_date?: string;
  priority?: Priority;
  category?: string;
  status?: TodoStatus;
}

export interface OverdueAction {
  action: 'extend' | 'give_up';
  new_due_date?: string; // required when action === 'extend'
}
