'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { isPromoActive, type PublicPlan } from '@/lib/plan-config';
import { RevealOnScroll } from './LandingMotion';

interface FaqSectionProps {
  basicPlan?: PublicPlan | null;
}

export function FaqSection({ basicPlan }: FaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const promoActive = basicPlan ? isPromoActive(basicPlan) : false;
  const monthsLabel =
    basicPlan && basicPlan.freeMonths === 1
      ? '1 mes'
      : `${basicPlan?.freeMonths ?? 0} meses`;

  const items = [
    {
      question: '¿Qué es Nutrity Global y para quién está pensada?',
      answer:
        'Es una plataforma educativa para adultos que desean ordenar sus hábitos de alimentación, movimiento, descanso y registro diario paso a paso, con metas semanales claras y herramientas de seguimiento.',
    },
    {
      question: '¿Nutrity reemplaza a mi médico o nutricionista?',
      answer:
        'No. Nutrity ofrece educación en hábitos y organización de registros personales. No diagnostica enfermedades, no prescribe tratamientos ni sustituye la consulta ni las indicaciones de tu profesional de salud.',
    },
    {
      question: promoActive
        ? `¿Cómo funciona Plus gratis por ${monthsLabel} y qué pasa al vencer?`
        : '¿Cómo funciona el plan Inicio gratis y qué pasa si decido cambiar de plan?',
      answer: promoActive
        ? `Al crear tu cuenta nueva recibes acceso al plan Plus sin costo durante ${monthsLabel} y sin ingresar tarjeta. Cuando finaliza ese plazo, tu cuenta pasa automáticamente al plan Inicio gratuito sin borrar tus registros ni generar cobros automáticos.`
        : 'Puedes comenzar en el plan Inicio sin costo y sin tarjeta. Tus registros permanecen en tu cuenta y solo pasas a un plan pago si tú eliges suscribirte.',
    },
    {
      question: '¿Cómo cancelo una suscripción paga o pido soporte?',
      answer:
        'Si activas un plan pago, puedes cancelar en cualquier momento desde el portal de facturación en tu panel y conservarás el acceso hasta el final del período ya abonado. También puedes escribir a admin@nutrity.global.',
    },
  ];

  return (
    <section
      id="preguntas"
      className="scroll-mt-24 py-16 md:py-24 px-4 sm:px-6 bg-[#fbf8f1] border-t border-[#d7e0e7]"
    >
      <div className="max-w-3xl mx-auto">
        <RevealOnScroll className="text-center mb-10 md:mb-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#3a6447] mb-3">
            Preguntas frecuentes
          </p>
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#17324d] tracking-tight">
            Dudas claras antes de empezar
          </h2>
        </RevealOnScroll>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className="rounded-2xl border border-[#d7e0e7] bg-white overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full min-h-[52px] px-5 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-[#17324d] hover:bg-[#fbf8f1]/70 transition-colors"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-[#3a6447] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-sm text-[#4b5f70] leading-relaxed border-t border-[#d7e0e7]/60 pt-3">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-8 text-center text-xs text-[#4b5f70]">
          Más detalles en{' '}
          <Link href="/terms" className="font-bold underline text-[#17324d]">
            Términos de Uso
          </Link>{' '}
          y{' '}
          <Link href="/privacy" className="font-bold underline text-[#17324d]">
            Aviso de Privacidad
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
