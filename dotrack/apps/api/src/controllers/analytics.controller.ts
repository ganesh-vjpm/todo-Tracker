import type { Request, Response, NextFunction } from 'express';
import * as analyticsService from '../services/analytics.service';

export async function getOverallAnalytics(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await analyticsService.getOverall(req.user!.id, req.query as Record<string, string>);
    res.json({ success: true, data });
  } catch (err) { next(err); }
}

export async function getTodoAnalytics(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await analyticsService.getByTodo(req.params.todoId, req.user!.id, req.query as Record<string, string>);
    res.json({ success: true, data });
  } catch (err) { next(err); }
}
