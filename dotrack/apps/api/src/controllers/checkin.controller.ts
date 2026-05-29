import type { Request, Response, NextFunction } from 'express';
import * as checkInService from '../services/checkin.service';

export async function getCheckIns(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await checkInService.getByTodoId(req.params.todoId, req.user!.id);
    res.json({ success: true, data: items });
  } catch (err) { next(err); }
}

export async function submitCheckIn(req: Request, res: Response, next: NextFunction) {
  try {
    const checkIn = await checkInService.submit(req.body, req.user!.id);
    res.status(201).json({ success: true, data: checkIn });
  } catch (err) { next(err); }
}

export async function skipCheckIn(req: Request, res: Response, next: NextFunction) {
  try {
    const checkIn = await checkInService.skip(req.params.todoId, req.user!.id);
    res.json({ success: true, data: checkIn });
  } catch (err) { next(err); }
}
