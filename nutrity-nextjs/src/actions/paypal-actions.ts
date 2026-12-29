'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/authz';
import { getPlanForKey } from '@/actions/plan-actions';
import { isPlanCurrentlyFree, type PlanKey } from '@/lib/plan-config';
import {
  getPayPalAccessToken,
  normalizePlanKeyToPayPal,
  parsePayPalCustomId,
  paypalBaseUrl,
  PAYPAL_PLANS,
  type PayPalPlan,
} from '@/lib/paypal';

type PayPalOrder = {
  id?: string;
  status?: string;
  purchase_units?: Array<{
    custom_id?: string;
    amount?: { currency_code?: string; value?: string };
    payments?: { captures?: Array<{ id?: string; status?: string; amount?: { currency_code?: string; value?: string } }> };
  }>;
};

async function paypalRequest(path: string, init: RequestInit = {}) {
  const token = await getPayPalAccessToken();
  return fetch(`${paypalBaseUrl()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });
}

async function resolveExpectedPlanPricing(ppPlan: PayPalPlan) {
  const fallback = PAYPAL_PLANS[ppPlan];
  const dbPlan = await getPlanForKey(fallback.dbPlan as PlanKey);
  if (dbPlan) {
    return {
      dbPlan: fallback.dbPlan,
      role: fallback.role,
      amount: (dbPlan.priceCents / 100).toFixed(2),
      currency: dbPlan.currency || 'USD',
      isFree: isPlanCurrentlyFree(dbPlan),
      displayName: dbPlan.displayName,
    };
  }
  return {
    dbPlan: fallback.dbPlan,
    role: fallback.role,
    amount: fallback.amount,
    currency: 'USD',
    isFree: false,
    displayName: fallback.dbPlan,
  };
}

export async function createOrder(_userId: string, planType: string) {
  try {
    void _userId;
    const user = await requireUser();
    const ppPlan = normalizePlanKeyToPayPal(planType);
    if (!ppPlan) throw new Error('Plan no válido');

    const pricing = await resolveExpectedPlanPricing(ppPlan);
    if (pricing.isFree || Number(pricing.amount) <= 0) {
      throw new Error('Este plan está disponible sin costo y no requiere pago.');
    }

    const response = await paypalRequest('/v2/checkout/orders', {
      method: 'POST',
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: `plan:${user.id}:${ppPlan}`,
            custom_id: `plan:${user.id}:${ppPlan}`,
            amount: { currency_code: pricing.currency, value: pricing.amount },
            description: `Nutrity Global - ${pricing.displayName}`,
          },
        ],
      }),
    });

    const data = (await response.json()) as PayPalOrder & { message?: string };
    if (!response.ok || !data.id) throw new Error(data.message || 'No se pudo crear la orden');
    return { success: true, orderId: data.id };
  } catch (error) {
    console.error('[PAYPAL_CREATE_ORDER]', error);
    return { success: false, error: error instanceof Error ? error.message : 'Error de PayPal' };
  }
}

export async function captureOrder(orderID: string, _userId?: string, _planType?: string) {
  try {
    void _userId;
    void _planType;
    const user = await requireUser();

    const detailsResponse = await paypalRequest(`/v2/checkout/orders/${encodeURIComponent(orderID)}`);
    const details = (await detailsResponse.json()) as PayPalOrder;
    const unit = details.purchase_units?.[0];
    const parsed = unit?.custom_id ? parsePayPalCustomId(unit.custom_id) : null;
    if (!detailsResponse.ok || !parsed || parsed.kind !== 'plan' || parsed.userId !== user.id) {
      throw new Error('Orden no autorizada');
    }

    const expected = await resolveExpectedPlanPricing(parsed.plan);
    if (
      unit?.amount?.currency_code !== expected.currency ||
      Math.round(Number(unit?.amount?.value) * 100) !== Math.round(Number(expected.amount) * 100)
    ) {
      throw new Error('El importe de la orden no coincide con el plan');
    }

    const captureResponse = await paypalRequest(
      `/v2/checkout/orders/${encodeURIComponent(orderID)}/capture`,
      { method: 'POST' }
    );
    const capture = (await captureResponse.json()) as PayPalOrder;
    const capturedPayment = capture.purchase_units?.[0]?.payments?.captures?.[0];
    const capturedAmount = capturedPayment?.amount;
    if (!captureResponse.ok || capture.status !== 'COMPLETED') {
      throw new Error('Pago no completado');
    }
    if (
      capturedAmount?.currency_code !== expected.currency ||
      Math.round(Number(capturedAmount?.value) * 100) !== Math.round(Number(expected.amount) * 100)
    ) {
      throw new Error('El importe capturado no coincide con el plan');
    }

    const paymentRef = `paypal:${capturedPayment?.id || orderID}`;
    if (user.subscriptionId !== paymentRef || user.plan !== expected.dbPlan) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          plan: expected.dbPlan,
          planSource: 'PAYPAL',
          planStartedAt: new Date(),
          planExpiresAt: null,
          subscriptionId: paymentRef,
          subscriptionStatus: 'ACTIVE',
          role: user.role === 'ADMIN' ? 'ADMIN' : expected.role || 'USER',
        },
      });
    }

    console.info(
      '[NUTRITY_FUNNEL]',
      JSON.stringify({
        event: 'payment_confirmed',
        path: '/paypal',
        metadata: { plan: expected.dbPlan, source: 'paypal' },
        at: new Date().toISOString(),
      })
    );
    revalidatePath('/dashboard');
    return { success: true };
  } catch (error) {
    console.error('[PAYPAL_CAPTURE_ORDER]', error);
    return { success: false, error: error instanceof Error ? error.message : 'Error de captura' };
  }
}

export async function createEbookPayPalOrder(ebookId: string) {
  try {
    const user = await requireUser();
    const ebook = await prisma.ebook.findUnique({ where: { id: ebookId } });
    if (!ebook || !ebook.isVisible) throw new Error('eBook no disponible');
    if (ebook.priceCents <= 0) throw new Error('Este eBook es gratuito y no requiere pago');

    const existing = await prisma.ebookPurchase.findUnique({
      where: { userId_ebookId: { userId: user.id, ebookId: ebook.id } },
      select: { status: true },
    });
    if (existing?.status === 'PAID') throw new Error('Ya adquiriste este eBook');

    const value = (ebook.priceCents / 100).toFixed(2);
    const currency = (ebook.currency || 'USD').toUpperCase();

    const response = await paypalRequest('/v2/checkout/orders', {
      method: 'POST',
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: `ebook:${user.id}:${ebook.id}`,
            custom_id: `ebook:${user.id}:${ebook.id}`,
            amount: { currency_code: currency, value },
            description: `Nutrity eBook - ${ebook.title.slice(0, 90)}`,
          },
        ],
      }),
    });

    const data = (await response.json()) as PayPalOrder & { message?: string };
    if (!response.ok || !data.id) throw new Error(data.message || 'No se pudo crear la orden PayPal');
    return { success: true, orderId: data.id };
  } catch (error) {
    console.error('[PAYPAL_EBOOK_CREATE_ORDER]', error);
    return { success: false, error: error instanceof Error ? error.message : 'Error al iniciar PayPal' };
  }
}

export async function captureEbookPayPalOrder(orderID: string) {
  try {
    const user = await requireUser();

    const detailsResponse = await paypalRequest(`/v2/checkout/orders/${encodeURIComponent(orderID)}`);
    const details = (await detailsResponse.json()) as PayPalOrder;
    const unit = details.purchase_units?.[0];
    const parsed = unit?.custom_id ? parsePayPalCustomId(unit.custom_id) : null;
    if (!detailsResponse.ok || !parsed || parsed.kind !== 'ebook' || parsed.userId !== user.id) {
      throw new Error('Orden de eBook no autorizada');
    }

    const ebook = await prisma.ebook.findUnique({ where: { id: parsed.ebookId } });
    if (!ebook) throw new Error('eBook no encontrado');

    const expectedCurrency = (ebook.currency || 'USD').toUpperCase();
    const paidCents = Math.round(Number(unit?.amount?.value) * 100);
    if (unit?.amount?.currency_code !== expectedCurrency || paidCents !== ebook.priceCents) {
      throw new Error('El importe de la orden no coincide con el eBook');
    }

    const captureResponse = await paypalRequest(
      `/v2/checkout/orders/${encodeURIComponent(orderID)}/capture`,
      { method: 'POST' }
    );
    const capture = (await captureResponse.json()) as PayPalOrder;
    const capturedPayment = capture.purchase_units?.[0]?.payments?.captures?.[0];
    const capturedAmount = capturedPayment?.amount;
    if (!captureResponse.ok || capture.status !== 'COMPLETED') {
      throw new Error('El pago no fue completado');
    }
    if (
      capturedAmount?.currency_code !== expectedCurrency ||
      Math.round(Number(capturedAmount?.value) * 100) !== ebook.priceCents
    ) {
      throw new Error('El importe capturado no coincide con el eBook');
    }

    const paymentRef = `paypal:${capturedPayment?.id || orderID}`;
    await prisma.ebookPurchase.upsert({
      where: { userId_ebookId: { userId: user.id, ebookId: ebook.id } },
      update: {
        amountCents: ebook.priceCents,
        currency: expectedCurrency,
        stripeSessionId: paymentRef,
        status: 'PAID',
      },
      create: {
        userId: user.id,
        ebookId: ebook.id,
        amountCents: ebook.priceCents,
        currency: expectedCurrency,
        stripeSessionId: paymentRef,
        status: 'PAID',
      },
    });

    revalidatePath('/dashboard');
    return { success: true, ebookId: ebook.id };
  } catch (error) {
    console.error('[PAYPAL_EBOOK_CAPTURE]', error);
    return { success: false, error: error instanceof Error ? error.message : 'Error al confirmar pago' };
  }
}
