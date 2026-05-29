import type { Request, Response, NextFunction } from 'express';
import * as subTodoService from '../services/subtodo.service';

export async function getSubTodos(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await subTodoService.getByTodoId(req.params.todoId, req.user!.id);
    res.json({ success: true, data: items });
  } catch (err) { next(err); }
}

export async function createSubTodo(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await subTodoService.create(req.body, req.user!.id);
    res.status(201).json({ success: true, data: item });
  } catch (err) { next(err); }
}

export async function updateSubTodo(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await subTodoService.update(req.params.id, req.body, req.user!.id);
    res.json({ success: true, data: item });
  } catch (err) { next(err); }
}

export async function deleteSubTodo(req: Request, res: Response, next: NextFunction) {
  try {
    await subTodoService.remove(req.params.id, req.user!.id);
    res.json({ success: true, message: 'Sub-todo deleted' });
  } catch (err) { next(err); }
}

export async function reorderSubTodos(req: Request, res: Response, next: NextFunction) {
  try {
    await subTodoService.reorder(req.params.todoId, req.body.order, req.user!.id);
    res.json({ success: true, message: 'Reordered' });
  } catch (err) { next(err); }
}
