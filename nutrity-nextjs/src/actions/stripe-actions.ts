'use server';

import Stripe from 'stripe';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/authz';
import { getPlanForKey } from '@/actions/plan-actions';
import { isPlanCurrentlyFree } from '@/lib/plan-config';

type PurchasablePlan = 'BASIC' | 'ADVANCED' | 'ELITE';

const PLAN_PRICE_ENV: Record<PurchasablePlan, keyof NodeJS.ProcessEnv> = {
  BASIC: 'STRIPE_PRICE_BASIC',
  ADVANCED: 'STRIPE_PRICE_ADVANCED',
  ELITE: 'STRIPE_PRICE_ELITE',
};

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key === 'sk_test_mock') throw new Error('Stripe no está configurado');
  return new Stripe(key, { apiVersion: '2026-04-22.dahlia' });
}

function getAppUrl() {
  const value = process.env.NEXT_PUBLIC_APP_URL;
  if (!value) throw new Error('NEXT_PUBLIC_APP_URL no está configurado');
  return value.replace(/\/$/, '');
}

function resolvePriceId(plan: PurchasablePlan, configuredGatewayPriceId: string | null) {
  const priceId = configuredGatewayPriceId?.trim() || process.env[PLAN_PRICE_ENV[plan]];
  if (!priceId || priceId.endsWith('_mock')) throw new Error('El precio solicitado no está configurado');
  return priceId;
}

export async function createCheckoutSession(_userId: string, planType: PurchasablePlan) {
  try {
    void _userId;
    const user = await requireUser();
    const plan = await getPlanForKey(planType);

    if (!plan || isPlanCurrentlyFree(plan)) {
      return { error: 'Este plan está disponible sin costo en este momento y no requiere tarjeta.' };
    }

    const stripe = getStripe();
    const priceId = resolvePriceId(planType, plan.gatewayPriceId);
    const appUrl = getAppUrl();
    const mode: 'payment' | 'subscription' = plan.billingPeriod === 'ONE_TIME' ? 'payment' : 'subscription';

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name || undefined,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      await prisma.user.update({ where: { id: user.id }, data: { stripeCustomerId: customerId } });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode,
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/dashboard?checkout=success`,
      cancel_url: `${appUrl}/dashboard?checkout=cancelled`,
      client_reference_id: user.id,
      metadata: { userId: user.id, planType },
      ...(mode === 'subscription'
        ? { subscription_data: { metadata: { userId: user.id, planType } } }
        : {}),
    });

    return { url: session.url };
  } catch (error) {
    console.error('[STRIPE_CHECKOUT_ERROR]', error);
    return { error: error instanceof Error ? error.message : 'No se pudo iniciar el pago' };
  }
}

export async function createCustomerPortal(_userId: string) {
  try {
    void _userId;
    const user = await requireUser();
    if (!user.stripeCustomerId) throw new Error('El usuario no tiene una suscripción de Stripe');

    const session = await getStripe().billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${getAppUrl()}/dashboard`,
    });
    return { url: session.url };
  } catch (error) {
    console.error('[STRIPE_PORTAL_ERROR]', error);
    return { error: error instanceof Error ? error.message : 'No se pudo abrir el portal' };
  }
}

export async function createEbookCheckoutSession(ebookId: string) {
  try {
    const user = await requireUser();
    if (!ebookId || !ebookId.trim()) {
      return { error: 'eBook inválido' };
    }

    const ebook = await prisma.ebook.findUnique({ where: { id: ebookId.trim() } });
    if (!ebook || !ebook.isVisible || ebook.priceCents <= 0) {
      return { error: 'Este eBook no está disponible para compra.' };
    }

    const existingPurchase = await prisma.ebookPurchase.findUnique({
      where: { userId_ebookId: { userId: user.id, ebookId: ebook.id } },
      select: { status: true },
    });
    if (existingPurchase?.status === 'PAID') {
      return { error: 'Ya adquiriste este eBook.' };
    }

    const stripe = getStripe();
    const appUrl = getAppUrl();

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name || undefined,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      await prisma.user.update({ where: { id: user.id }, data: { stripeCustomerId: customerId } });
    }

    const lineItems = ebook.gatewayPriceId?.trim()
      ? [{ price: ebook.gatewayPriceId.trim(), quantity: 1 }]
      : [
          {
            price_data: {
              currency: ebook.currency.toLowerCase(),
              product_data: {
                name: ebook.title,
                ...(ebook.description.slice(0, 200)
                  ? { description: ebook.description.slice(0, 200) }
                  : {}),
              },
              unit_amount: ebook.priceCents,
            },
            quantity: 1,
          },
        ];

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: lineItems,
      success_url: `${appUrl}/dashboard?tab=academy&ebook_checkout=success`,
      cancel_url: `${appUrl}/dashboard?tab=academy&ebook_checkout=cancelled`,
      client_reference_id: user.id,
      metadata: {
        kind: 'ebook',
        ebookId: ebook.id,
        userId: user.id,
        expectedAmountCents: String(ebook.priceCents),
        expectedCurrency: ebook.currency,
      },
    });

    return { url: session.url };
  } catch (error) {
    console.error('[STRIPE_EBOOK_CHECKOUT_ERROR]', error);
    return { error: error instanceof Error ? error.message : 'No se pudo iniciar el pago del eBook' };
  }
}
