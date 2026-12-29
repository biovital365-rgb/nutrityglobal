'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js';
import { Check, Crown, Gift, Loader2, Shield, Star, Zap } from 'lucide-react';
import Link from 'next/link';
import { captureOrder, createOrder } from '@/actions/paypal-actions';
import { getPublicPlans } from '@/actions/plan-actions';
import {
  billingPeriodLabel,
  formatPlanPrice,
  isPlanCurrentlyFree,
  isPromoActive,
  type PlanKey,
  type PublicPlan,
} from '@/lib/plan-config';
import { trackEvent } from '@/lib/analytics';

interface PricingTableProps {
  currentPlan?: string;
  userId: string;
}

function getPlanVisuals(planKey: PlanKey) {
  switch (planKey) {
    case 'BASIC':
      return {
        icon: Zap,
        color: 'bg-[#3a6447]/10 text-[#3a6447]',
        borderColor: 'border-[#3a6447]/20',
      };
    case 'ADVANCED':
      return {
        icon: Star,
        color: 'bg-[#ffcc00]/20 text-[#17324d]',
        borderColor: 'border-[#ffcc00]',
      };
    case 'ELITE':
      return {
        icon: Crown,
        color: 'bg-[#17324d]/10 text-[#17324d]',
        borderColor: 'border-[#17324d]/25',
      };
    case 'FREE':
    default:
      return {
        icon: Shield,
        color: 'bg-emerald-500/10 text-emerald-700',
        borderColor: 'border-emerald-500/20',
      };
  }
}

export const PricingTable: React.FC<PricingTableProps> = ({ currentPlan = 'FREE', userId }) => {
  const [plans, setPlans] = useState<PublicPlan[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const paypalClientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || '';

  useEffect(() => {
    let active = true;
    getPublicPlans()
      .then((fetched) => {
        if (!active) return;
        const paidOrPromoPlans = fetched
          .filter((plan) => plan.isVisible && plan.planKey !== 'FREE')
          .sort((a, b) => a.sortOrder - b.sortOrder);
        setPlans(paidOrPromoPlans);
      })
      .catch((error) => {
        console.error('Error loading public plans:', error);
        if (active) setErrorMessage('No se pudieron cargar los planes en este momento.');
      })
      .finally(() => {
        if (active) setIsLoadingPlans(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleFreeInfo = (plan: PublicPlan) => {
    setErrorMessage(null);
    const promoText = isPromoActive(plan)
      ? ` por ${plan.freeMonths === 1 ? '1 mes' : `${plan.freeMonths} meses`}`
      : '';
    setStatusMessage(
      `${plan.displayName} está disponible gratis${promoText} sin tarjeta de crédito. No se realiza ningún cobro.`
    );
  };

  const inner = (
    <div className="w-full py-10">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-bold text-[#17324d] mb-3">Elige el apoyo que necesitas</h2>
        <p className="text-slate-600 max-w-xl mx-auto">
          Elige las herramientas y el acompañamiento educativo que mejor se adapten a tus próximos pasos.
        </p>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="max-w-4xl mx-auto mb-8 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-[#1e5233] text-center"
        >
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="max-w-4xl mx-auto mb-8 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700 text-center"
        >
          {errorMessage}
        </div>
      )}

      {isLoadingPlans ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#2f6fed]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#17324d]">Cargando planes vigentes…</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto px-4">
          {plans.map((plan) => {
            const isCurrentPlan = currentPlan.toUpperCase() === plan.planKey;
            const promoActive = isPromoActive(plan);
            const currentlyFree = isPlanCurrentlyFree(plan);
            const visuals = getPlanVisuals(plan.planKey);
            const Icon = visuals.icon;

            return (
              <motion.div
                key={plan.planKey}
                whileHover={{ y: -5 }}
                className={`nutrity-card relative overflow-hidden flex flex-col p-8 ${
                  plan.isFeatured ? 'border-2 shadow-2xl shadow-[#ffcc00]/15' : 'border'
                } ${visuals.borderColor} transition-all duration-300`}
              >
                {plan.isFeatured && (
                  <div className="absolute top-0 right-0 bg-[#ffcc00] text-[#17324d] px-4 py-1 text-[10px] font-bold uppercase tracking-widest rounded-bl-xl">
                    Recomendado
                  </div>
                )}

                <div className="flex justify-between items-start gap-3 mb-5">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${visuals.color}`}>
                      <Icon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-[#17324d]">{plan.displayName}</h3>
                      {plan.eyebrow && (
                        <p className="text-[10px] font-bold text-[#3a6447] uppercase tracking-widest">
                          {plan.eyebrow}
                        </p>
                      )}
                    </div>
                  </div>
                  {isCurrentPlan && (
                    <span className="text-xs font-bold text-[#17324d] bg-[#fbf8f1] border border-[#17324d]/10 py-1 px-2.5 rounded-full flex items-center gap-1 shrink-0">
                      <Shield className="w-3 h-3" aria-hidden="true" /> Activo
                    </span>
                  )}
                </div>

                {promoActive && (
                  <div className="inline-flex self-start items-center gap-1.5 rounded-full bg-emerald-100 text-[#1e5233] border border-emerald-300 px-3 py-1 text-[10px] font-bold uppercase tracking-wider mb-4">
                    <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                    Gratis por {plan.freeMonths === 1 ? '1 mes' : `${plan.freeMonths} meses`} · sin tarjeta
                  </div>
                )}

                <div className="mb-6">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-bold font-display text-[#17324d]">
                      {formatPlanPrice(plan.priceCents, plan.currency)}
                    </span>
                    <span className="text-slate-500 text-sm">{billingPeriodLabel(plan.billingPeriod)}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-3 leading-relaxed">{plan.description}</p>
                </div>

                <div className="space-y-4 mb-10 flex-1">
                  {plan.benefits.map((feat, i) => (
                    <div key={`${plan.planKey}-${i}`} className="flex items-start gap-3">
                      <div className="mt-1 bg-[#3a6447]/10 p-0.5 rounded-full shrink-0">
                        <Check className="w-3 h-3 text-[#3a6447]" aria-hidden="true" />
                      </div>
                      <span className="text-sm text-[#17324d]/85 font-medium">{feat}</span>
                    </div>
                  ))}
                </div>

                {isCurrentPlan ? (
                  <button
                    disabled
                    className="w-full py-4 rounded-xl font-bold text-xs flex items-center justify-center gap-3 bg-[#fbf8f1] text-slate-500 border border-slate-200 cursor-not-allowed"
                  >
                    Tu Plan Actual
                  </button>
                ) : currentlyFree ? (
                  <button
                    type="button"
                    onClick={() => handleFreeInfo(plan)}
                    className="w-full py-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 bg-[#3a6447] text-white hover:bg-[#2d5038] transition-all shadow-md"
                  >
                    <Gift className="w-4 h-4" aria-hidden="true" />
                    Disponible gratis sin tarjeta
                  </button>
                ) : paypalClientId ? (
                  <PayPalButtons
                    style={{ layout: 'vertical', color: 'gold', shape: 'rect', label: 'pay', height: 44, tagline: false }}
                    createOrder={async () => {
                      setErrorMessage(null);
                      setStatusMessage(null);
                      trackEvent('checkout_started', { plan: plan.planKey, source: 'paypal' });
                      const res = await createOrder(userId, plan.planKey);
                      if (!res.success || !res.orderId) {
                        const msg = res.error || 'No se pudo iniciar el pago con PayPal.';
                        setErrorMessage(msg);
                        throw new Error(msg);
                      }
                      return res.orderId;
                    }}
                    onApprove={async (data) => {
                      const cap = await captureOrder(data.orderID, userId, plan.planKey);
                      if (!cap.success) {
                        setErrorMessage(cap.error || 'No se pudo confirmar el pago.');
                        return;
                      }
                      window.location.assign('/dashboard?checkout=success');
                    }}
                    onCancel={() => {
                      setErrorMessage('Pago cancelado. Puedes reintentar cuando quieras.');
                    }}
                    onError={() => {
                      setErrorMessage('Ocurrió un error con PayPal. Intenta nuevamente.');
                    }}
                  />
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800 text-center">
                    PayPal no está configurado en este entorno.
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      <p className="mx-auto mt-8 max-w-3xl text-center text-xs leading-5 text-slate-600">
        Precios en USD procesados de forma segura mediante PayPal. No se realizan cobros en planes gratuitos o promocionales. Consulta los{' '}
        <Link href="/terms" className="font-bold underline text-[#17324d]">
          Términos de Uso
        </Link>
        .
      </p>
    </div>
  );

  if (!paypalClientId) return inner;

  return (
    <PayPalScriptProvider
      options={{
        clientId: paypalClientId,
        currency: 'USD',
        intent: 'capture',
      }}
    >
      {inner}
    </PayPalScriptProvider>
  );
};
