import type { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';

/**
 * AUTH-04: Allows both authenticated and guest users.
 * Sets req.user for authenticated requests, req.guestId for guest sessions.
 */
export function guestMiddleware(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (header?.startsWith('Bearer ')) {
    try {
      const payload = verifyAccessToken(header.slice(7));
      req.user = { id: payload.sub as string, email: payload.email as string };
    } catch {
      // Token invalid — treat as unauthenticated
    }
  }

  if (!req.user) {
    // Guest identified by session header
    const guestId = req.headers['x-guest-id'] as string;
    if (guestId) {
      req.guestId = guestId;
    } else {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }
  }

  next();
}
