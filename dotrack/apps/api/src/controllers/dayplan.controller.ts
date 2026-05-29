import type { Request, Response, NextFunction } from 'express';
import * as dayPlanService from '../services/dayplan.service';

export async function getDayPlans(req: Request, res: Response, next: NextFunction) {
  try {
    const plans = await dayPlanService.getByTodoId(req.params.todoId, req.user!.id);
    res.json({ success: true, data: plans });
  } catch (err) { next(err); }
}

export async function createDayPlan(req: Request, res: Response, next: NextFunction) {
  try {
    const plan = await dayPlanService.create(req.body, req.user!.id);
    res.status(201).json({ success: true, data: plan });
  } catch (err) { next(err); }
}

export async function updateDayPlan(req: Request, res: Response, next: NextFunction) {
  try {
    const plan = await dayPlanService.update(req.params.id, req.body, req.user!.id);
    res.json({ success: true, data: plan });
  } catch (err) { next(err); }
}

export async function deleteDayPlan(req: Request, res: Response, next: NextFunction) {
  try {
    await dayPlanService.remove(req.params.id, req.user!.id);
    res.json({ success: true, message: 'Day plan deleted' });
  } catch (err) { next(err); }
}
