'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { CheckCircle2 } from 'lucide-react';
import { RevealOnScroll } from './LandingMotion';

const ROUTE_STAGES = [
  { weeks: 'Semanas 1–2', title: 'Observar y preparar', objective: 'Reconoce tus rutinas y elige cambios pequeños que puedas sostener.' },
  { weeks: 'Semanas 3–4', title: 'Ordenar la alimentación', objective: 'Estructura comidas cotidianas priorizando alimentos reales.' },
  { weeks: 'Semanas 5–6', title: 'Moverse con regularidad', objective: 'Suma movimiento seguro y progresivo dentro de tu semana.' },
  { weeks: 'Semanas 7–8', title: 'Proteger descanso y energía', objective: 'Crea una rutina nocturna y observa cómo influye en tu energía.' },
  { weeks: 'Semanas 9–10', title: 'Consolidar', objective: 'Repite lo que funciona y prepara planes simples para días difíciles.' },
  { weeks: 'Semanas 11–12', title: 'Revisar y continuar', objective: 'Compara tus registros y acuerda tu siguiente etapa con tu profesional.' },
];

export function RouteTimelineSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInView(true);
      return;
    }
    const node = sectionRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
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
      id="ruta-12-semanas"
      className="scroll-mt-24 py-16 md:py-24 px-4 sm:px-6 bg-[#f4faf8] text-[#0c2735]"
    >
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-12">
          <RevealOnScroll className="lg:col-span-6 space-y-4">
            <span className="inline-flex rounded-full bg-emerald-100 border border-emerald-200 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-teal-800">
              Acto 5 · Ruta Nutrity 12 semanas
            </span>
            <h2 className="text-3xl md:text-5xl font-display font-bold text-[#0c2735] tracking-tight">
              Seis etapas quincenales con hitos claros
            </h2>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed">
              Sin prisas ni atajos: cada bloque te propone acciones observables y un registro sencillo para avanzar con confianza.
            </p>
            <div className="pt-2">
              <div className="h-3 w-full rounded-full bg-teal-900/10 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r from-teal-600 via-emerald-500 to-lime-400 transition-all duration-1000 ease-out motion-reduce:transition-none ${
                    inView ? 'w-full' : 'w-0 motion-reduce:w-full'
                  }`}
                />
              </div>
              <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-teal-800/80 mt-2">
                <span>Inicio</span>
                <span>6 hitos</span>
                <span>Semana 12</span>
              </div>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80} className="lg:col-span-6">
            <div className="rounded-[32px] overflow-hidden bg-white border border-teal-900/10 shadow-xl shadow-teal-900/5 p-3">
              <Image
                src="/bio/13-ruta-12-semanas.png"
                alt="Bio en una línea de tiempo de 12 semanas con hitos"
                width={680}
                height={480}
                loading="lazy"
                sizes="(max-width: 1024px) 92vw, 560px"
                className="w-full h-auto object-contain rounded-2xl"
              />
            </div>
          </RevealOnScroll>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ROUTE_STAGES.map((stage, idx) => (
            <RevealOnScroll key={stage.weeks} delayMs={idx * 55}>
              <article className="h-full rounded-[24px] bg-white border border-teal-900/10 p-6 shadow-sm hover:border-teal-500/40 transition-colors">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="rounded-full bg-[#0c2735] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-lime-300">
                    {stage.weeks}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-[#0c2735] mb-1.5">{stage.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{stage.objective}</p>
              </article>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  );
}
