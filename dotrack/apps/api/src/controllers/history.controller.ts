import type { Request, Response, NextFunction } from 'express';
import * as historyService from '../services/history.service';

export async function getHistory(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await historyService.getAll(req.user!.id, req.query as Record<string, string>);
    res.json({
      success: true,
      data: result.items,
      meta: { total: result.total, page: result.page, limit: result.limit, pages: result.pages, history_days: result.history_days },
    });
  } catch (err) { next(err); }
}

export async function getTodoHistory(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await historyService.getByTodoId(req.params.todoId, req.user!.id, req.query as Record<string, string>);
    res.json({ success: true, data });
  } catch (err) { next(err); }
}
