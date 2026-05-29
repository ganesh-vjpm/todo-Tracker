import type { Request, Response, NextFunction } from 'express';
import * as todoService from '../services/todo.service';

export async function getTodos(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id ?? req.guestId!;
    const result = await todoService.getAll(userId, req.query as Record<string, string>);
    res.json({ success: true, data: result.todos, meta: { total: result.total, page: result.page, limit: result.limit, pages: result.pages } });
  } catch (err) { next(err); }
}

export async function getTodoById(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id ?? req.guestId!;
    const todo = await todoService.getById(req.params.id, userId);
    res.json({ success: true, data: todo });
  } catch (err) { next(err); }
}

export async function createTodo(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id ?? req.guestId!;
    const todo = await todoService.create(userId, req.body, !!req.guestId);
    res.status(201).json({ success: true, data: todo });
  } catch (err) { next(err); }
}

export async function updateTodo(req: Request, res: Response, next: NextFunction) {
  try {
    const todo = await todoService.update(req.params.id, req.user!.id, req.body);
    res.json({ success: true, data: todo });
  } catch (err) { next(err); }
}

export async function deleteTodo(req: Request, res: Response, next: NextFunction) {
  try {
    await todoService.remove(req.params.id, req.user!.id);
    res.json({ success: true, message: 'Todo archived' });
  } catch (err) { next(err); }
}

export async function handleOverdue(req: Request, res: Response, next: NextFunction) {
  try {
    const todo = await todoService.handleOverdue(req.params.id, req.user!.id, req.body);
    res.json({ success: true, data: todo });
  } catch (err) { next(err); }
}

// ─── Templates (TODO-11) ───────────────────────────────────────────────────────

export async function getTemplates(req: Request, res: Response, next: NextFunction) {
  try {
    const templates = await todoService.getTemplates(req.user!.id);
    res.json({ success: true, data: templates });
  } catch (err) { next(err); }
}

export async function createTemplate(req: Request, res: Response, next: NextFunction) {
  try {
    const template = await todoService.createTemplate(req.user!.id, req.body);
    res.status(201).json({ success: true, data: template });
  } catch (err) { next(err); }
}

export async function deleteTemplate(req: Request, res: Response, next: NextFunction) {
  try {
    await todoService.deleteTemplate(req.user!.id, req.params.id);
    res.json({ success: true, message: 'Template deleted' });
  } catch (err) { next(err); }
}

export async function createFromTemplate(req: Request, res: Response, next: NextFunction) {
  try {
    const todo = await todoService.createFromTemplate(req.user!.id, req.params.id, req.body);
    res.status(201).json({ success: true, data: todo });
  } catch (err) { next(err); }
}
