'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BookOpen, GraduationCap, MessageSquare } from 'lucide-react';
import { appendUtmParams } from '@/lib/utm';
import { RevealOnScroll } from './LandingMotion';

interface AcademyShowcaseProps {
  isAuthenticated: boolean;
}

const ACADEMY_CARDS = [
  {
    src: '/bio/16-academia-cursos.png',
    alt: 'Bio en un aula digital con tarjetas de cursos',
    eyebrow: 'Classroom',
    title: 'Cursos paso a paso',
    description:
      'Módulos organizados por nivel, videos con reproducción diferida, progreso persistente y desbloqueo progresivo.',
    icon: GraduationCap,
  },
  {
    src: '/bio/17-academia-ebooks.png',
    alt: 'Bio con eBooks digitales flotantes y una biblioteca',
    eyebrow: 'Biblioteca',
    title: 'eBooks y guías prácticas',
    description:
      'Materiales gratuitos descargables al instante y guías digitales en tu biblioteca personal Mis eBooks.',
    icon: BookOpen,
  },
  {
    src: '/bio/18-comunidad.png',
    alt: 'Bio moderando una comunidad con burbujas de chat',
    eyebrow: 'Estilo Skool',
    title: 'Comunidad y calendario',
    description:
      'Publicaciones por categorías, preguntas, victorias cotidianas y vivos del sprint en horario America/La_Paz.',
    icon: MessageSquare,
  },
];

export function AcademyShowcaseSection({ isAuthenticated }: AcademyShowcaseProps) {
  const academyHref = isAuthenticated
    ? '/dashboard?tab=academy'
    : appendUtmParams('/auth?mode=register');

  return (
    <section
      id="academia"
      className="scroll-mt-24 py-16 md:py-24 px-4 sm:px-6 bg-[#0c2735] text-[#f3faf8] relative overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl"
      />
      <div className="max-w-6xl mx-auto relative z-10">
        <RevealOnScroll className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <span className="inline-flex rounded-full bg-teal-400/15 border border-teal-300/30 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-teal-200 mb-4">
              Acto 7 · Aprende acompañado
            </span>
            <h2 className="text-3xl md:text-5xl font-display font-bold text-white tracking-tight">
              Academia y Comunidad Nutrity
            </h2>
            <p className="mt-3 text-sm md:text-base text-teal-100/80 leading-relaxed">
              Un espacio cálido y ordenado con cursos, eBooks, calendario en vivo y comunidad moderada para sostener tus hábitos.
            </p>
          </div>
          <Link
            href={academyHref}
            className="min-h-[48px] shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-lime-400 px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0c2735] hover:bg-lime-300 transition-colors"
          >
            <span>{isAuthenticated ? 'Entrar a la Academia' : 'Unirme gratis'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ACADEMY_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <RevealOnScroll key={card.src} delayMs={idx * 70}>
                <article className="h-full rounded-[28px] bg-[#113446]/95 border border-teal-300/15 overflow-hidden flex flex-col hover:border-lime-300/40 shadow-xl shadow-black/20 transition-colors">
                  <div className="w-full aspect-video overflow-hidden bg-[#0a212d]">
                    <Image
                      src={card.src}
                      alt={card.alt}
                      width={640}
                      height={360}
                      loading="lazy"
                      sizes="(max-width: 768px) 94vw, 380px"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                  <div className="p-5 sm:p-6 flex flex-col flex-1">
                    <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-lime-300 mb-2">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>{card.eyebrow}</span>
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">{card.title}</h3>
                    <p className="text-sm text-teal-100/80 leading-relaxed flex-1">
                      {card.description}
                    </p>
                  </div>
                </article>
              </RevealOnScroll>
            );
          })}
        </div>
      </div>
    </section>
  );
}
