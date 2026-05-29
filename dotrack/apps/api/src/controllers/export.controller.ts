import type { Request, Response, NextFunction } from 'express';
import * as exportService from '../services/export.service';
import { assertCanExport } from '../services/subscription.service';

export async function exportTodoPdf(req: Request, res: Response, next: NextFunction) {
  try {
    await assertCanExport(req.user!.id);
    const buffer = await exportService.todoToPdf(req.params.todoId, req.user!.id, req.query as Record<string, string>);
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="todo-history.pdf"' });
    res.send(buffer);
  } catch (err) { next(err); }
}

export async function exportTodoCsv(req: Request, res: Response, next: NextFunction) {
  try {
    await assertCanExport(req.user!.id);
    const csv = await exportService.todoToCsv(req.params.todoId, req.user!.id, req.query as Record<string, string>);
    res.set({ 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="todo-history.csv"' });
    res.send(csv);
  } catch (err) { next(err); }
}

export async function exportAllPdf(req: Request, res: Response, next: NextFunction) {
  try {
    await assertCanExport(req.user!.id);
    const buffer = await exportService.allToPdf(req.user!.id, req.query as Record<string, string>);
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="dotrack-export.pdf"' });
    res.send(buffer);
  } catch (err) { next(err); }
}

export async function exportAllCsv(req: Request, res: Response, next: NextFunction) {
  try {
    await assertCanExport(req.user!.id);
    const csv = await exportService.allToCsv(req.user!.id, req.query as Record<string, string>);
    res.set({ 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="dotrack-export.csv"' });
    res.send(csv);
  } catch (err) { next(err); }
}
