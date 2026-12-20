'use client';

import React from 'react';
import Image from 'next/image';
import { RevealOnScroll } from './LandingMotion';

const PAIN_SOLUTION_CARDS = [
  {
    src: '/bio/03-dolor-glucosa.png',
    alt: 'Bio preocupado mirando un gráfico de glucosa desordenado',
    pain: 'Números sin contexto',
    solution: 'Ordena tus registros diarios y entiende tus patrones con calma para conversar mejor con tu profesional.',
  },
  {
    src: '/bio/04-dolor-dietas.png',
    alt: 'Bio con un plato y un calendario tachado',
    pain: 'Planes extremos que abandonas',
    solution: 'Cambia un hábito realista a la vez en lugar de dietas rígidas imposibles de sostener.',
  },
  {
    src: '/bio/05-dolor-registro.png',
    alt: 'Bio confundido entre notas y métricas dispersas',
    pain: 'Notas sueltas por todas partes',
    solution: 'Un solo lugar móvil para tu ruta, comidas, mediciones y reportes educativos en PDF.',
  },
  {
    src: '/bio/06-dolor-solo.png',
    alt: 'Bio solo en un camino mirando una comunidad luminosa',
    pain: 'Sentir que lo haces solo',
    solution: 'Avanza acompañado en la Comunidad y la Academia Nutrity con personas en tu mismo proceso.',
  },
];

export function PainsSection() {
  return (
    <section
      id="dolores"
      className="scroll-mt-24 py-16 md:py-24 px-4 sm:px-6 bg-[#0c2735] text-[#f3faf8] relative overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl"
      />
      <div className="max-w-6xl mx-auto relative z-10">
        <RevealOnScroll className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
          <span className="inline-flex rounded-full bg-lime-400/15 border border-lime-300/30 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-lime-300 mb-4">
            Acto 2 · Del caos a la claridad
          </span>
          <h2 className="text-3xl md:text-5xl font-display font-bold text-white tracking-tight mb-4">
            Si te cuesta sostener el cambio, no estás fallando tú
          </h2>
          <p className="text-sm md:text-base text-teal-100/80 leading-relaxed">
            La mayoría tiene demasiada información suelta y poca estructura. Por eso diseñamos una ruta amable que sí cabe en tu día.
          </p>
        </RevealOnScroll>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PAIN_SOLUTION_CARDS.map((card, idx) => (
            <RevealOnScroll key={card.src} delayMs={idx * 60}>
              <article className="h-full rounded-[28px] bg-[#113446]/90 border border-teal-300/15 p-4 flex flex-col hover:border-lime-300/40 transition-colors">
                <div className="rounded-2xl overflow-hidden bg-[#0a212d] mb-4 aspect-square flex items-center justify-center">
                  <Image
                    src={card.src}
                    alt={card.alt}
                    width={420}
                    height={420}
                    loading="lazy"
                    sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 240px"
                    className="w-full h-full object-contain"
                  />
                </div>
                <h3 className="text-lg font-bold text-white mb-2 px-1">{card.pain}</h3>
                <p className="text-sm text-teal-100/80 leading-relaxed px-1 mt-auto">
                  {card.solution}
                </p>
              </article>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  );
}
