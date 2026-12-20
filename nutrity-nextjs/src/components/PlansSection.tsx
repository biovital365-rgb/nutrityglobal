'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Gift, ShieldCheck, Sparkles, Star } from 'lucide-react';
import {
  billingPeriodLabel,
  formatPlanPrice,
  isPlanCurrentlyFree,
  isPromoActive,
  type PublicPlan,
} from '@/lib/plan-config';
import { trackEvent, trackEventOnce } from '@/lib/analytics';
import { appendUtmParams } from '@/lib/utm';
import { RevealOnScroll } from './landing/LandingMotion';

interface PlansSectionProps {
  plans: PublicPlan[];
  onSelectPlan?: (plan: PublicPlan) => void;
  isAuthenticated?: boolean;
}

function getPlanHref(plan: PublicPlan, isAuthenticated: boolean): string {
  if (plan.planKey === 'FREE') {
    return isAuthenticated ? '/dashboard' : '/onboarding';
  }
  if (plan.planKey === 'BASIC' && isPromoActive(plan)) {
    return isAuthenticated ? '/dashboard' : '/auth?mode=register&plan=BASIC';
  }
  return isAuthenticated
    ? '/dashboard?tab=subscription'
    : `/auth?mode=register&plan=${plan.planKey}`;
}

function getPlanCtaLabel(plan: PublicPlan, isAuthenticated: boolean): string {
  if (plan.planKey === 'FREE') {
    return isAuthenticated ? 'Ir a mi panel' : 'Empezar gratis';
  }
  if (plan.planKey === 'BASIC' && isPromoActive(plan)) {
    const monthsLabel = plan.freeMonths === 1 ? '1 mes' : `${plan.freeMonths} meses`;
    return isAuthenticated ? 'Ver mi plan Plus' : `Activar ${monthsLabel} gratis`;
  }
  if (plan.isFeatured) {
    return isAuthenticated ? 'Ver suscripción' : 'Elegir Ruta 12 semanas';
  }
  if (plan.planKey === 'ELITE') {
    return isAuthenticated ? 'Ver plan Profesional' : 'Solicitar plan Profesional';
  }
  return isAuthenticated ? 'Ver suscripción' : `Elegir ${plan.displayName}`;
}

function promoBadgeText(plan: PublicPlan): string {
  const monthsLabel = plan.freeMonths === 1 ? '1 mes' : `${plan.freeMonths} meses`;
  return `Gratis por ${monthsLabel} · sin tarjeta`;
}

export function PlansSection({
  plans,
  onSelectPlan,
  isAuthenticated = false,
}: PlansSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const visiblePlans = [...plans]
    .filter((plan) => plan.isVisible)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          trackEventOnce('plan_viewed', { source: 'landing_plans' });
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="planes"
      className="scroll-mt-24 py-16 md:py-24 pb-24 px-4 sm:px-6 bg-white border-t border-[#ffcc00]/20"
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-3 mb-4 justify-center">
            <span className="w-8 h-[1px] bg-[#d5aa00]" />
            <span className="text-[10px] md:text-xs font-bold text-[#3a6447] uppercase tracking-[0.28em]">
              Planes transparentes
            </span>
            <span className="w-8 h-[1px] bg-[#d5aa00]" />
          </div>
          <h2 className="text-3xl md:text-5xl font-serif font-bold text-[#17324d] tracking-tight mb-4">
            Elige el nivel de acompañamiento educativo
          </h2>
          <p className="text-sm md:text-base text-[#34495b] leading-relaxed">
            Comienza sin costo con tu Ruta Nutrity y avanza a tu ritmo. Sin compromisos ocultos ni promesas médicas irreales: educación clara en hábitos cotidianos.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-stretch">
          {visiblePlans.map((plan, index) => {
            const promoActive = isPromoActive(plan);
            const currentlyFree = isPlanCurrentlyFree(plan);
            const href = getPlanHref(plan, isAuthenticated);
            const ctaLabel = getPlanCtaLabel(plan, isAuthenticated);
            const priceLabel = formatPlanPrice(plan.priceCents, plan.currency);
            const periodLabel = billingPeriodLabel(plan.billingPeriod);

            return (
              <RevealOnScroll key={plan.planKey} delayMs={index * 60}>
                <article
                  className={`relative h-full flex flex-col rounded-3xl p-6 sm:p-7 transition-all duration-300 ${
                    plan.isFeatured
                      ? 'bg-[#17324d] text-[#fbf8f1] border-2 border-[#ffcc00] shadow-2xl shadow-[#17324d]/20 xl:-translate-y-2'
                      : 'bg-[#fbf8f1] text-[#17324d] border border-[#17324d]/10 hover:border-[#3a6447]/40 hover:shadow-xl hover:shadow-[#17324d]/5'
                  }`}
                >
                {plan.isFeatured && (
                  <div className="inline-flex self-start items-center gap-1.5 rounded-full bg-[#ffcc00] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#17324d] mb-4">
                    <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    Recomendado
                  </div>
                )}

                {promoActive && (
                  <div
                    className={`inline-flex self-start items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider mb-4 ${
                      plan.isFeatured
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                        : 'bg-emerald-100 text-[#1e5233] border border-emerald-300'
                    }`}
                  >
                    <Gift className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {promoBadgeText(plan)}
                  </div>
                )}

                {plan.eyebrow && (
                  <p
                    className={`text-[10px] font-bold uppercase tracking-[0.22em] mb-1.5 ${
                      plan.isFeatured ? 'text-[#ffcc00]' : 'text-[#3a6447]'
                    }`}
                  >
                    {plan.eyebrow}
                  </p>
                )}

                <h3
                  className={`text-2xl font-serif font-bold leading-tight ${
                    plan.isFeatured ? 'text-white' : 'text-[#17324d]'
                  }`}
                >
                  {plan.displayName}
                </h3>

                <div
                  className={`mt-3 rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    plan.isFeatured
                      ? 'bg-white/10 text-[#fbf8f1]/90'
                      : 'bg-white text-[#34495b] border border-[#17324d]/8'
                  }`}
                >
                  <span
                    className={`font-bold block mb-0.5 uppercase tracking-wider text-[9px] ${
                      plan.isFeatured ? 'text-[#ffcc00]' : 'text-[#3a6447]'
                    }`}
                  >
                    Para quién es
                  </span>
                  {plan.audience}
                </div>

                <p
                  className={`mt-4 text-sm leading-relaxed ${
                    plan.isFeatured ? 'text-white/80' : 'text-[#34495b]'
                  }`}
                >
                  {plan.description}
                </p>

                <div
                  className={`mt-6 pt-5 border-t ${
                    plan.isFeatured ? 'border-white/15' : 'border-[#17324d]/10'
                  }`}
                >
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span
                      className={`text-3xl font-display font-bold tracking-tight ${
                        plan.isFeatured ? 'text-white' : 'text-[#17324d]'
                      }`}
                    >
                      {priceLabel}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        plan.isFeatured ? 'text-white/75' : 'text-[#3a6447]'
                      }`}
                    >
                      {periodLabel}
                    </span>
                  </div>
                  {promoActive && plan.priceCents > 0 && (
                    <p
                      className={`mt-1.5 text-[11px] font-semibold ${
                        plan.isFeatured ? 'text-emerald-200' : 'text-[#1e5233]'
                      }`}
                    >
                      Hoy $0 durante el periodo promocional; luego {priceLabel} {periodLabel}.
                    </p>
                  )}
                  {!promoActive && currentlyFree && (
                    <p
                      className={`mt-1.5 text-[11px] font-semibold ${
                        plan.isFeatured ? 'text-emerald-200' : 'text-[#3a6447]'
                      }`}
                    >
                      Acceso inicial sin tarjeta de crédito.
                    </p>
                  )}
                </div>

                <ul className="mt-6 space-y-3 flex-1 mb-8">
                  {plan.benefits.map((benefit, idx) => (
                    <li key={`${plan.planKey}-benefit-${idx}`} className="flex items-start gap-2.5 text-sm">
                      <span
                        className={`mt-0.5 rounded-full p-0.5 shrink-0 ${
                          plan.isFeatured
                            ? 'bg-[#ffcc00]/20 text-[#ffcc00]'
                            : 'bg-[#3a6447]/15 text-[#3a6447]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      <span className={plan.isFeatured ? 'text-white/90' : 'text-[#2d3748]'}>
                        {benefit}
                      </span>
                    </li>
                  ))}
                </ul>

                {onSelectPlan ? (
                  <button
                    type="button"
                    onClick={() => {
                      trackEvent('plan_clicked', { plan: plan.planKey, source: 'landing_plans' });
                      onSelectPlan(plan);
                    }}
                    className={`w-full min-h-[48px] py-3.5 px-4 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                      plan.isFeatured
                        ? 'bg-[#ffcc00] text-[#17324d] hover:bg-[#f0c000] shadow-lg shadow-[#ffcc00]/20'
                        : plan.planKey === 'FREE' || promoActive
                        ? 'bg-[#3a6447] text-white hover:bg-[#2d5038] shadow-md'
                        : 'bg-[#17324d] text-white hover:bg-[#2f6fed] shadow-md'
                    }`}
                  >
                    <span>{ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                ) : (
                  <Link
                    href={appendUtmParams(href)}
                    onClick={() => trackEvent('plan_clicked', { plan: plan.planKey, source: 'landing_plans' })}
                    className={`w-full min-h-[48px] py-3.5 px-4 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                      plan.isFeatured
                        ? 'bg-[#ffcc00] text-[#17324d] hover:bg-[#f0c000] shadow-lg shadow-[#ffcc00]/20'
                        : plan.planKey === 'FREE' || promoActive
                        ? 'bg-[#3a6447] text-white hover:bg-[#2d5038] shadow-md'
                        : 'bg-[#17324d] text-white hover:bg-[#2f6fed] shadow-md'
                    }`}
                  >
                    <span>{ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </Link>
                )}
              </article>
              </RevealOnScroll>
            );
          })}
        </div>

        <div className="mt-10 rounded-2xl bg-[#fbf8f1] border border-[#17324d]/10 px-6 py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-[#34495b]">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#3a6447] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong className="text-[#17324d]">Precios expresados en USD.</strong> Nutrity Global ofrece educación en hábitos y organización personal; no realiza diagnósticos, no prescribe tratamientos ni garantiza resultados clínicos.
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0 font-bold text-[#17324d]">
            <Link href="/terms" className="underline hover:text-[#2f6fed] transition-colors inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Términos de Uso
            </Link>
            <Link href="/privacy" className="underline hover:text-[#2f6fed] transition-colors">
              Privacidad
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
