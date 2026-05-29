import { z } from 'zod';

export const createSubTodoSchema = z.object({
  todo_id: z.string().uuid(),
  day_plan_id: z.string().uuid().optional(),
  name: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
  priority: z.enum(['high', 'medium', 'low']).default('medium'),
  is_repeating: z.boolean().default(false),
});

export const updateSubTodoSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  priority: z.enum(['high', 'medium', 'low']).optional(),
  status: z.enum(['not_started', 'in_progress', 'done']).optional(),
  progress: z.number().int().min(0).max(100).optional(),
  order: z.number().int().min(1).optional(),
});

export const reorderSubTodosSchema = z.object({
  order: z.array(z.string().uuid()).min(1),
});
