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
    objectPos: 'object-center',
  },
  {
    src: '/bio/04-dolor-dietas.png',
    alt: 'Bio con un plato y un calendario tachado',
    pain: 'Planes extremos que abandonas',
    solution: 'Cambia un hábito realista a la vez en lugar de dietas rígidas imposibles de sostener.',
    objectPos: 'object-center',
  },
  {
    src: '/bio/05-dolor-registro.png',
    alt: 'Bio confundido entre notas y métricas dispersas',
    pain: 'Notas sueltas por todas partes',
    solution: 'Un solo lugar móvil para tu ruta, comidas, mediciones y reportes educativos en PDF.',
    objectPos: 'object-center',
  },
  {
    src: '/bio/06-dolor-solo.png',
    alt: 'Bio solo en un camino mirando una comunidad luminosa',
    pain: 'Sentir que lo haces solo',
    solution: 'Avanza acompañado en la Comunidad y la Academia Nutrity con personas en tu mismo proceso.',
    objectPos: 'object-[38%_center]',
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
        <RevealOnScroll className="text-center max-w-2xl mx-auto mb-12 md:mb-14">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {PAIN_SOLUTION_CARDS.map((card, idx) => (
            <RevealOnScroll key={card.src} delayMs={idx * 60}>
              <article className="h-full rounded-[28px] bg-[#113446]/95 border border-teal-300/15 overflow-hidden flex flex-col hover:border-lime-300/40 shadow-xl shadow-black/20 transition-colors">
                <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#0a212d]">
                  <Image
                    src={card.src}
                    alt={card.alt}
                    width={640}
                    height={480}
                    loading="lazy"
                    sizes="(max-width: 640px) 94vw, 560px"
                    className={`w-full h-full object-cover ${card.objectPos}`}
                  />
                </div>
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <h3 className="text-xl font-bold text-white mb-2">{card.pain}</h3>
                  <p className="text-sm text-teal-100/85 leading-relaxed">
                    {card.solution}
                  </p>
                </div>
              </article>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  );
}
