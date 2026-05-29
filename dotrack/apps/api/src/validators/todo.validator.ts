import { z } from 'zod';

export const createTodoSchema = z.object({
  goal_type: z.enum(['habit', 'task', 'project']),
  title: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  priority: z.enum(['high', 'medium', 'low']).default('medium'),
  category: z.string().max(100).optional(),
  commitment_statement: z.string().max(500).optional(), // TODO-02
  tag_ids: z.array(z.string().uuid()).optional(),        // TODO-10
});

export const updateTodoSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  priority: z.enum(['high', 'medium', 'low']).optional(),
  category: z.string().max(100).optional(),
  commitment_statement: z.string().max(500).optional(),
  tag_ids: z.array(z.string().uuid()).optional(),
  status: z.enum(['draft','active','in_progress','completed','overdue','extended','abandoned']).optional(),
  onboarding_completed: z.boolean().optional(),
});

export const overdueActionSchema = z.object({
  action: z.enum(['extend', 'give_up']),
  new_due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
}).refine(data => data.action !== 'extend' || !!data.new_due_date, {
  message: 'new_due_date is required when action is extend',
  path: ['new_due_date'],
});
