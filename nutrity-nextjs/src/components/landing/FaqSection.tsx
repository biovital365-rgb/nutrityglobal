'use client';

import React, { useState } from 'react';
import Image from 'next/image';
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
      question: '¿Qué es Nutrity Global y para quién es?',
      answer:
        'Una plataforma educativa para adultos que desean ordenar alimentación, movimiento, descanso y registros diarios paso a paso, con metas semanales realistas.',
    },
    {
      question: '¿Reemplaza a mi médico o nutricionista?',
      answer:
        'No. Nutrity brinda educación en hábitos y organización de registros personales. No diagnostica enfermedades, no prescribe tratamientos ni sustituye la consulta profesional.',
    },
    {
      question: promoActive
        ? `¿Cómo funciona Plus gratis por ${monthsLabel} y qué pasa al vencer?`
        : '¿Cómo funciona el plan Inicio gratis?',
      answer: promoActive
        ? `Al registrarte recibes acceso al plan Plus sin costo por ${monthsLabel} y sin tarjeta. Al vencer, tu cuenta pasa automáticamente al plan Inicio gratuito sin borrar tus datos ni realizar cobros automáticos.`
        : 'Comienzas en el plan Inicio sin costo ni tarjeta. Tus registros se conservan y solo pasas a un plan pago si tú lo decides.',
    },
    {
      question: '¿Cómo cancelo o solicito soporte?',
      answer:
        'Desde el portal de facturación en tu panel puedes cancelar cuando quieras y conservar acceso hasta el final del periodo pagado. Soporte: admin@nutrity.global.',
    },
  ];

  return (
    <section
      id="preguntas"
      className="scroll-mt-24 py-16 md:py-24 px-4 sm:px-6 bg-[#fbf8f1] text-[#0c2735]"
    >
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <RevealOnScroll className="lg:col-span-5 text-center lg:text-left">
          <span className="inline-flex rounded-full bg-teal-100 border border-teal-200 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-teal-800 mb-4">
            Acto 8 · Preguntas frecuentes
          </span>
          <h2 className="text-3xl md:text-4xl font-display font-bold text-[#0c2735] tracking-tight mb-4">
            Dudas claras antes de dar tu primer paso
          </h2>
          <div className="rounded-[28px] overflow-hidden bg-white border border-teal-900/10 p-3 max-w-sm mx-auto lg:mx-0 shadow-lg shadow-teal-900/5">
            <Image
              src="/bio/19-faq-bio.png"
              alt="Bio respondiendo preguntas frecuentes"
              width={420}
              height={420}
              loading="lazy"
              sizes="(max-width: 1024px) 80vw, 360px"
              className="w-full h-auto object-contain rounded-2xl"
            />
          </div>
        </RevealOnScroll>

        <div className="lg:col-span-7 space-y-3">
          {items.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className="rounded-[24px] border border-teal-900/10 bg-white overflow-hidden shadow-sm"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full min-h-[56px] px-5 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-[#0c2735] hover:bg-[#f4faf8] transition-colors"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-teal-700 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-teal-900/10 pt-3">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}

          <p className="pt-4 text-center lg:text-left text-xs text-slate-600">
            Revisa también{' '}
            <Link href="/terms" className="font-bold underline text-[#0c2735]">
              Términos de Uso
            </Link>{' '}
            y{' '}
            <Link href="/privacy" className="font-bold underline text-[#0c2735]">
              Aviso de Privacidad
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
