import type { Request, Response, NextFunction } from 'express';
import * as subService from '../services/subscription.service';
import { env } from '../config/env';

export async function getSubscription(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.getSubscription(req.user!.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
}

export async function startTrial(req: Request, res: Response, next: NextFunction) {
  try {
    await subService.startTrial(req.user!.id);
    res.json({ success: true, message: '14-day Pro trial started' });
  } catch (err) { next(err); }
}

export async function createCheckout(req: Request, res: Response, next: NextFunction) {
  try {
    const { plan, interval } = req.body as { plan: 'pro' | 'team'; interval: 'monthly' | 'annual' };

    // Map plan+interval to Stripe price ID
    const priceMap: Record<string, string | undefined> = {
      'pro:monthly': env.STRIPE_PRICE_PRO_MONTHLY,
      'pro:annual': env.STRIPE_PRICE_PRO_ANNUAL,
      'team:monthly': env.STRIPE_PRICE_TEAM_MONTHLY,
      'team:annual': env.STRIPE_PRICE_TEAM_ANNUAL,
    };
    const priceId = priceMap[`${plan}:${interval}`];
    if (!priceId) throw Object.assign(new Error('Invalid plan or interval'), { status: 400 });

    const { url } = await subService.createCheckoutSession(req.user!.id, priceId, interval);
    res.json({ success: true, data: { url } });
  } catch (err) { next(err); }
}

export async function createBillingPortal(req: Request, res: Response, next: NextFunction) {
  try {
    const { url } = await subService.createBillingPortalSession(req.user!.id);
    res.json({ success: true, data: { url } });
  } catch (err) { next(err); }
}

// Raw body needed for Stripe signature verification
export async function stripeWebhook(req: Request, res: Response, next: NextFunction) {
  try {
    const signature = req.headers['stripe-signature'] as string;
    await subService.handleWebhook(req.body as Buffer, signature);
    res.json({ received: true });
  } catch (err) { next(err); }
}
