import { Router } from 'express';
import express from 'express';
import { getSubscription, startTrial, createCheckout, createBillingPortal, stripeWebhook } from '../controllers/subscription.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// Stripe webhook must receive raw body — registered BEFORE json middleware
router.post('/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

// All other routes require auth
router.use(authMiddleware);

router.get('/', getSubscription);
router.post('/trial', startTrial);
router.post('/checkout', createCheckout);
router.post('/portal', createBillingPortal);

export default router;
