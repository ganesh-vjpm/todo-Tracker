import type { Request, Response, NextFunction } from 'express';
import * as userService from '../services/user.service';

export async function getProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await userService.getById(req.user!.id);
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
}

export async function updateProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await userService.update(req.user!.id, req.body);
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
}

export async function deleteAccount(req: Request, res: Response, next: NextFunction) {
  try {
    await userService.deleteAccount(req.user!.id);
    res.json({ success: true, message: 'Account scheduled for deletion' });
  } catch (err) { next(err); }
}
