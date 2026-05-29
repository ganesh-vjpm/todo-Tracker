import { z } from 'zod';

export const createDayPlanSchema = z.object({
  todo_id: z.string().uuid(),
  day_number: z.number().int().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  daily_todo: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
  expected_result: z.string().min(1).max(1000),
});

export const updateDayPlanSchema = z.object({
  daily_todo: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  expected_result: z.string().min(1).max(1000).optional(),
});
