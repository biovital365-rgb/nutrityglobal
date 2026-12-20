'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { RevealOnScroll } from './LandingMotion';

const ROUTE_STAGES = [
  {
    weeks: 'Semanas 1–2',
    title: 'Observar y preparar',
    objective: 'Reconocer rutinas actuales y elegir cambios pequeños que puedas sostener.',
  },
  {
    weeks: 'Semanas 3–4',
    title: 'Ordenar la alimentación',
    objective: 'Dar estructura a las comidas y priorizar alimentos mínimamente procesados.',
  },
  {
    weeks: 'Semanas 5–6',
    title: 'Moverse con regularidad',
    objective: 'Incorporar movimiento seguro y progresivo dentro de la vida diaria.',
  },
  {
    weeks: 'Semanas 7–8',
    title: 'Proteger descanso y energía',
    objective: 'Crear una rutina de sueño y observar su relación con energía y apetito.',
  },
  {
    weeks: 'Semanas 9–10',
    title: 'Consolidar',
    objective: 'Repetir lo que funciona y preparar alternativas para días difíciles.',
  },
  {
    weeks: 'Semanas 11–12',
    title: 'Revisar y continuar',
    objective: 'Comparar hábitos registrados y acordar el siguiente ciclo con el equipo de salud.',
  },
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
      className="scroll-mt-24 py-16 md:py-24 px-4 sm:px-6 bg-[#17324d] text-[#fbf8f1] border-t border-[#ffcc00]/20"
    >
      <div className="max-w-6xl mx-auto">
        <RevealOnScroll className="text-center max-w-3xl mx-auto mb-12 md:mb-16">
          <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#ffcc00] mb-3">
            Ruta Nutrity 12 semanas
          </p>
          <h2 className="text-3xl md:text-5xl font-serif font-bold text-white tracking-tight mb-4">
            Un recorrido por etapas, sin improvisar
          </h2>
          <p className="text-sm md:text-base text-[#e6d3a8] leading-relaxed">
            Avanzas en 6 bloques quincenales con acciones semanales concretas, registro personal y revisión de progreso.
          </p>
        </RevealOnScroll>

        {/* Progress Bar */}
        <div className="max-w-4xl mx-auto mb-10">
          <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full bg-gradient-to-r from-[#3a6447] via-emerald-400 to-[#ffcc00] transition-all duration-1000 ease-out motion-reduce:transition-none ${
                inView ? 'w-full' : 'w-0 motion-reduce:w-full'
              }`}
            />
          </div>
          <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-white/70 mt-2">
            <span>Inicio</span>
            <span>6 bloques educativos</span>
            <span>Semana 12</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ROUTE_STAGES.map((stage, index) => (
            <RevealOnScroll key={stage.weeks} delayMs={index * 60}>
              <article className="h-full rounded-2xl border border-white/10 bg-white/[0.06] p-6 flex flex-col justify-between hover:border-[#ffcc00]/40 transition-colors">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="rounded-full bg-[#ffcc00] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#17324d]">
                      {stage.weeks}
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{stage.title}</h3>
                  <p className="text-sm text-white/80 leading-relaxed">{stage.objective}</p>
                </div>
              </article>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  );
}
