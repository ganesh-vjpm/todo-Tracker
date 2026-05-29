import { z } from 'zod';

export const createCheckInSchema = z.object({
  todo_id: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  actual_progress: z.number().int().min(0).max(100),
  progress_points: z.number().int().min(0).max(10),
  daily_status: z.enum(['great', 'good', 'nice', 'bad', 'worse']),
  daily_note: z.string().max(2000).optional(),
});
