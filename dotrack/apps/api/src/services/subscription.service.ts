import db from '../config/db';
import { env } from '../config/env';
import { sendPaymentReceipt } from './email.service';

// ─── Plan constants (MON rules) ──────────────────────────────────────────────

export const PLAN_LIMITS = {
  free: {
    max_active_todos: 5,
    max_subtodos_per_todo: 3,
    history_days: 7,
    analytics: 'basic' as const,
    export: false,
    focus_mode: false,
    weekly_review: false,
    forecasting: false,
    templates: false,
    ai_coach: false,
  },
  pro: {
    max_active_todos: Infinity,
    max_subtodos_per_todo: Infinity,
    history_days: Infinity,
    analytics: 'full' as const,
    export: true,
    focus_mode: true,
    weekly_review: true,
    forecasting: true,
    templates: true,
    ai_coach: true,
  },
  team: {
    max_active_todos: Infinity,
    max_subtodos_per_todo: Infinity,
    history_days: Infinity,
    analytics: 'full' as const,
    export: true,
    focus_mode: true,
    weekly_review: true,
    forecasting: true,
    templates: true,
    ai_coach: true,
  },
} as const;

export type Plan = keyof typeof PLAN_LIMITS;

// ─── Get user's current plan ─────────────────────────────────────────────────

export async function getUserPlan(userId: string): Promise<Plan> {
  const sub = await db('subscriptions').where({ user_id: userId }).first();
  if (!sub) return 'free';

  // MON-06: cancelled plan stays active until end of billing period
  if (sub.status === 'canceled' && sub.current_period_end && new Date(sub.current_period_end) > new Date()) {
    return sub.plan as Plan;
  }
  if (['active', 'trialing'].includes(sub.status)) return sub.plan as Plan;
  return 'free';
}

export async function getSubscription(userId: string) {
  const sub = await db('subscriptions').where({ user_id: userId }).first();
  const plan = await getUserPlan(userId);
  return {
    plan,
    status: sub?.status ?? 'active',
    trial_ends_at: sub?.trial_ends_at ?? null,
    current_period_end: sub?.current_period_end ?? null,
    stripe_customer_id: sub?.stripe_customer_id ?? null,
    stripe_subscription_id: sub?.stripe_subscription_id ?? null,
    limits: PLAN_LIMITS[plan],
    trial_used: sub?.trial_used ?? false,
  };
}

// ─── Stripe helpers ──────────────────────────────────────────────────────────

function getStripe() {
  if (!env.STRIPE_SECRET_KEY) return null;
  const Stripe = require('stripe');
  return new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: '2024-04-10' });
}

// MON-03: Start 14-day free trial — no credit card required
export async function startTrial(userId: string): Promise<void> {
  const existing = await db('subscriptions').where({ user_id: userId }).first();
  if (existing) {
    if (existing.trial_used) throw Object.assign(new Error('Trial already used'), { status: 400 });
    await db('subscriptions').where({ user_id: userId }).update({
      plan: 'pro',
      status: 'trialing',
      trial_used: true,
      trial_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      updated_at: new Date(),
    });
  } else {
    await db('subscriptions').insert({
      user_id: userId,
      plan: 'pro',
      status: 'trialing',
      trial_used: true,
      trial_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    });
  }
  await db('users').where({ id: userId }).update({ plan: 'pro' });
}

// MON-07: Create Stripe checkout session
export async function createCheckoutSession(
  userId: string,
  priceId: string,
  billingInterval: 'monthly' | 'annual'
): Promise<{ url: string }> {
  const stripe = getStripe();
  if (!stripe) throw Object.assign(new Error('Payments not configured'), { status: 503 });

  const user = await db('users').where({ id: userId }).first();
  const sub = await db('subscriptions').where({ user_id: userId }).first();

  let customerId = sub?.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({ email: user.email, name: user.name });
    customerId = customer.id;
    if (sub) {
      await db('subscriptions').where({ user_id: userId }).update({ stripe_customer_id: customerId });
    } else {
      await db('subscriptions').insert({ user_id: userId, plan: 'free', status: 'active', stripe_customer_id: customerId });
    }
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${env.WEB_URL}/settings?billing=success`,
    cancel_url: `${env.WEB_URL}/settings?billing=canceled`,
    subscription_data: {
      trial_period_days: sub?.trial_used ? undefined : 14,
      metadata: { user_id: userId },
    },
    metadata: { user_id: userId },
  });

  return { url: session.url! };
}

// Create billing portal session (manage/cancel)
export async function createBillingPortalSession(userId: string): Promise<{ url: string }> {
  const stripe = getStripe();
  if (!stripe) throw Object.assign(new Error('Payments not configured'), { status: 503 });

  const sub = await db('subscriptions').where({ user_id: userId }).first();
  if (!sub?.stripe_customer_id) throw Object.assign(new Error('No billing account found'), { status: 404 });

  const session = await stripe.billingPortal.sessions.create({
    customer: sub.stripe_customer_id,
    return_url: `${env.WEB_URL}/settings?tab=billing`,
  });

  return { url: session.url };
}

// MON-08: Handle Stripe webhooks — keep DB in sync with Stripe events
export async function handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
  const stripe = getStripe();
  if (!stripe || !env.STRIPE_WEBHOOK_SECRET) return;

  let event: import('stripe').Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    throw Object.assign(new Error('Webhook signature verification failed'), { status: 400 });
  }

  const data = event.data.object as Record<string, unknown>;

  switch (event.type) {
    case 'checkout.session.completed': {
      const userId = (data.metadata as Record<string, string>)?.user_id;
      const subscriptionId = data.subscription as string;
      if (!userId || !subscriptionId) break;

      const stripeSub = await stripe.subscriptions.retrieve(subscriptionId);
      const plan = getPlanFromPriceId(stripeSub.items.data[0].price.id);
      const trialUsed = !!stripeSub.trial_start;

      await db('subscriptions').where({ user_id: userId }).update({
        plan,
        status: stripeSub.status,
        stripe_subscription_id: subscriptionId,
        stripe_price_id: stripeSub.items.data[0].price.id,
        trial_used: trialUsed || db.raw('trial_used'),
        trial_ends_at: stripeSub.trial_end ? new Date(stripeSub.trial_end * 1000) : null,
        current_period_start: new Date(stripeSub.current_period_start * 1000),
        current_period_end: new Date(stripeSub.current_period_end * 1000),
        updated_at: new Date(),
      });
      await db('users').where({ id: userId }).update({ plan });

      // MON-08: Send payment receipt email
      const user = await db('users').where({ id: userId }).first();
      if (user && !stripeSub.trial_start) {
        // Only send receipt for real payments (not trial starts)
        const invoice = await stripe.invoices.retrieve(stripeSub.latest_invoice as string).catch(() => null);
        const amount = invoice ? `${((invoice.amount_paid ?? 0) / 100).toFixed(2)}` : 'N/A';
        const periodEnd = new Date(stripeSub.current_period_end * 1000).toLocaleDateString();
        sendPaymentReceipt(user.email, user.name, plan, amount, periodEnd).catch(console.error);
      }
      break;
    }

    case 'customer.subscription.updated': {
      const stripeSub = data as import('stripe').Stripe.Subscription;
      const sub = await db('subscriptions').where({ stripe_subscription_id: stripeSub.id }).first();
      if (!sub) break;
      const plan = getPlanFromPriceId(stripeSub.items.data[0].price.id);
      await db('subscriptions').where({ id: sub.id }).update({
        plan,
        status: stripeSub.status,
        current_period_start: new Date(stripeSub.current_period_start * 1000),
        current_period_end: new Date(stripeSub.current_period_end * 1000),
        canceled_at: stripeSub.canceled_at ? new Date(stripeSub.canceled_at * 1000) : null,
        updated_at: new Date(),
      });
      await db('users').where({ id: sub.user_id }).update({ plan: stripeSub.status === 'canceled' ? 'free' : plan });
      break;
    }

    case 'customer.subscription.deleted': {
      const stripeSub = data as import('stripe').Stripe.Subscription;
      const sub = await db('subscriptions').where({ stripe_subscription_id: stripeSub.id }).first();
      if (!sub) break;
      await db('subscriptions').where({ id: sub.id }).update({
        plan: 'free', status: 'expired', canceled_at: new Date(), updated_at: new Date(),
      });
      await db('users').where({ id: sub.user_id }).update({ plan: 'free' });
      break;
    }

    case 'invoice.payment_failed': {
      const invoice = data as import('stripe').Stripe.Invoice;
      const sub = await db('subscriptions').where({ stripe_subscription_id: invoice.subscription as string }).first();
      if (sub) {
        await db('subscriptions').where({ id: sub.id }).update({ status: 'past_due', updated_at: new Date() });
      }
      break;
    }
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getPlanFromPriceId(priceId: string): Plan {
  const { STRIPE_PRICE_PRO_MONTHLY, STRIPE_PRICE_PRO_ANNUAL, STRIPE_PRICE_TEAM_MONTHLY, STRIPE_PRICE_TEAM_ANNUAL } = env;
  if (priceId === STRIPE_PRICE_TEAM_MONTHLY || priceId === STRIPE_PRICE_TEAM_ANNUAL) return 'team';
  if (priceId === STRIPE_PRICE_PRO_MONTHLY || priceId === STRIPE_PRICE_PRO_ANNUAL) return 'pro';
  return 'free';
}

// ─── Plan limit checkers used by other services ──────────────────────────────

export async function assertCanCreateTodo(userId: string): Promise<void> {
  const plan = await getUserPlan(userId);
  const limit = PLAN_LIMITS[plan].max_active_todos;
  if (limit === Infinity) return;

  const count = await db('todos')
    .where({ user_id: userId })
    .whereIn('status', ['draft', 'active', 'in_progress', 'overdue', 'extended'])
    .whereNull('deleted_at')
    .count('id as c').first();

  if (Number(count?.c ?? 0) >= limit) {
    throw Object.assign(
      new Error(`Free plan limit reached (${limit} active todos). Upgrade to Pro for unlimited todos.`),
      { status: 402, code: 'PLAN_LIMIT_TODOS' }
    );
  }
}

export async function assertCanCreateSubTodo(userId: string, todoId: string): Promise<void> {
  const plan = await getUserPlan(userId);
  const limit = PLAN_LIMITS[plan].max_subtodos_per_todo;
  if (limit === Infinity) return;

  const count = await db('sub_todos').where({ todo_id: todoId }).count('id as c').first();
  if (Number(count?.c ?? 0) >= limit) {
    throw Object.assign(
      new Error(`Free plan limit reached (${limit} sub-todos per todo). Upgrade to Pro for unlimited.`),
      { status: 402, code: 'PLAN_LIMIT_SUBTODOS' }
    );
  }
}

export async function assertCanExport(userId: string): Promise<void> {
  const plan = await getUserPlan(userId);
  if (!PLAN_LIMITS[plan].export) {
    throw Object.assign(
      new Error('Data export requires Pro plan.'),
      { status: 402, code: 'PLAN_LIMIT_EXPORT' }
    );
  }
}
