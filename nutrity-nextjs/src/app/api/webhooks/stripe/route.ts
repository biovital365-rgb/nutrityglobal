import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { prisma as db } from '@/lib/prisma';

const ALLOWED_PLANS = new Set(['BASIC', 'ADVANCED', 'ELITE']);

async function planFromSubscription(subscription: Stripe.Subscription): Promise<string | null> {
  const priceId = subscription.items.data[0]?.price.id;
  if (!priceId) return null;

  try {
    const dbPlan = await db.planConfig.findFirst({
      where: { gatewayPriceId: priceId },
      select: { planKey: true },
    });
    if (dbPlan && ALLOWED_PLANS.has(dbPlan.planKey)) {
      return dbPlan.planKey;
    }
  } catch (error: unknown) {
    console.warn(
      '[STRIPE_WEBHOOK_PLAN_LOOKUP_FALLBACK]',
      JSON.stringify({ priceId, error: error instanceof Error ? error.message : 'Unknown error' })
    );
  }

  const entries = [
    ['BASIC', process.env.STRIPE_PRICE_BASIC],
    ['ADVANCED', process.env.STRIPE_PRICE_ADVANCED],
    ['ELITE', process.env.STRIPE_PRICE_ELITE],
  ] as const;
  return entries.find(([, configuredPriceId]) => configuredPriceId && configuredPriceId === priceId)?.[0] || null;
}

function paidRole(currentRole: string, plan: string) {
  if (currentRole === 'ADMIN') return 'ADMIN';
  return plan === 'ELITE' ? 'COACH' : 'USER';
}

export async function POST(req: Request) {
  try {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!stripeKey || !webhookSecret) {
      return new NextResponse('Webhook not configured', { status: 503 });
    }
    const stripe = new Stripe(stripeKey, { apiVersion: '2026-04-22.dahlia' });
    const body = await req.text();
    const signature = (await headers()).get('stripe-signature') as string;

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Invalid signature';
      console.error(`Webhook signature verification failed: ${message}`);
      return new NextResponse(`Webhook Error: ${message}`, { status: 400 });
    }

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === 'subscription') {
          const subscriptionId = session.subscription as string;
          const userId = session.metadata?.userId;

          if (userId && subscriptionId) {
            const [user, subscription] = await Promise.all([
              db.user.findUnique({ where: { id: userId } }),
              stripe.subscriptions.retrieve(subscriptionId),
            ]);
            const planType = await planFromSubscription(subscription);
            const isEntitled = subscription.status === 'active' || subscription.status === 'trialing';
            const customerMatches = Boolean(user?.stripeCustomerId && user.stripeCustomerId === session.customer);
            if (!user || !planType || !ALLOWED_PLANS.has(planType) || !isEntitled || !customerMatches) {
              return new NextResponse('Invalid subscription entitlement', { status: 400 });
            }
            await db.user.update({
              where: { id: userId },
              data: {
                subscriptionId: subscriptionId,
                subscriptionStatus: subscription.status.toUpperCase(),
                plan: planType,
                planSource: 'STRIPE',
                planStartedAt: new Date(),
                planExpiresAt: null,
                role: paidRole(user.role, planType),
              },
            });
            console.info('[NUTRITY_FUNNEL]', JSON.stringify({ event: 'payment_confirmed', path: '/api/webhooks/stripe', metadata: { plan: planType, source: 'stripe' }, at: new Date().toISOString() }));
            console.log(`User ${userId} upgraded to ${planType}`);
          }
        } else if (session.mode === 'payment' && session.metadata?.kind === 'ebook') {
          if (session.payment_status !== 'paid') {
            return new NextResponse('Payment not completed', { status: 400 });
          }
          const ebookId = session.metadata.ebookId;
          const userId = session.metadata.userId;
          if (!ebookId || !userId) {
            return new NextResponse('Missing ebook metadata', { status: 400 });
          }

          const [ebook, user] = await Promise.all([
            db.ebook.findUnique({ where: { id: ebookId } }),
            db.user.findUnique({ where: { id: userId }, select: { id: true } }),
          ]);

          if (
            !ebook ||
            !user ||
            session.amount_total !== ebook.priceCents ||
            (session.currency || '').toUpperCase() !== ebook.currency.toUpperCase()
          ) {
            return new NextResponse('Invalid ebook payment verification', { status: 400 });
          }

          await db.ebookPurchase.upsert({
            where: { userId_ebookId: { userId: user.id, ebookId: ebook.id } },
            update: {
              amountCents: ebook.priceCents,
              currency: ebook.currency,
              stripeSessionId: session.id,
              status: 'PAID',
            },
            create: {
              userId: user.id,
              ebookId: ebook.id,
              amountCents: ebook.priceCents,
              currency: ebook.currency,
              stripeSessionId: session.id,
              status: 'PAID',
            },
          });

          console.info(
            '[NUTRITY_FUNNEL]',
            JSON.stringify({
              event: 'ebook_purchased',
              path: '/api/webhooks/stripe',
              metadata: { ebookId: ebook.id, userId: user.id },
              at: new Date().toISOString(),
            })
          );
        }
        break;
      }
      
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        const user = await db.user.findUnique({
          where: { stripeCustomerId: customerId },
        });

        if (user) {
          const planType = await planFromSubscription(subscription);
          const isEntitled = subscription.status === 'active' || subscription.status === 'trialing';
          if (!isEntitled || !planType) {
            await db.user.update({
              where: { id: user.id },
              data: {
                subscriptionStatus: subscription.status.toUpperCase(),
                plan: 'FREE',
                planSource: 'FREE',
                planExpiresAt: null,
                role: user.role === 'ADMIN' ? 'ADMIN' : 'USER',
              },
            });
          } else {
             await db.user.update({
              where: { id: user.id },
              data: {
                subscriptionStatus: subscription.status.toUpperCase(),
                plan: planType,
                planSource: 'STRIPE',
                planStartedAt: new Date(),
                planExpiresAt: null,
                role: paidRole(user.role, planType),
              },
            });
          }
        }
        break;
      }

      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    return new NextResponse(null, { status: 200 });
  } catch (error: unknown) {
    console.error('[STRIPE_WEBHOOK_ERROR]', error);
    return new NextResponse('Internal Error', { status: 500 });
  }
}
