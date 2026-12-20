'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Activity, ClipboardList, Utensils } from 'lucide-react';
import { RevealOnScroll } from './LandingMotion';

type PreviewTab = 'ruta' | 'registros' | 'menu';

const PREVIEW_ITEMS: Array<{
  id: PreviewTab;
  label: string;
  title: string;
  description: string;
  src: string;
  alt: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'ruta',
    label: 'Mi Ruta',
    title: 'Tu panel Mi Ruta de 12 semanas',
    description:
      'Visualiza en qué semana estás, marca tus acciones completadas y descarga tu resumen educativo en PDF.',
    src: '/bio/10-producto-mi-ruta.png',
    alt: 'Bio junto al panel Mi Ruta de 12 semanas',
    icon: ClipboardList,
  },
  {
    id: 'registros',
    label: 'Registros',
    title: 'Comida, energía y glucosa en un solo lugar',
    description:
      'Anota tus mediciones reales en segundos desde el móvil. Nutrity organiza hechos; no estima valores clínicos.',
    src: '/bio/11-producto-registros.png',
    alt: 'Bio registrando comida, energía y glucosa en la app',
    icon: Activity,
  },
  {
    id: 'menu',
    label: 'Plan Semanal',
    title: 'Menú y plan semanal organizado',
    description:
      'Consulta sugerencias prácticas para organizar tus comidas cotidianas y ajusta tu semana sin complicaciones.',
    src: '/bio/12-producto-plan-semanal.png',
    alt: 'Bio con un menú y plan semanal organizado',
    icon: Utensils,
  },
];

export function ProductPreviewSection() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('ruta');
  const active = PREVIEW_ITEMS.find((item) => item.id === activeTab) || PREVIEW_ITEMS[0];

  return (
    <section
      id="producto"
      className="scroll-mt-24 py-16 md:py-24 px-4 sm:px-6 bg-[#0c2735] text-[#f3faf8]"
    >
      <div className="max-w-6xl mx-auto">
        <RevealOnScroll className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex rounded-full bg-teal-400/15 border border-teal-300/30 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-teal-200 mb-4">
            Acto 4 · Producto por dentro
          </span>
          <h2 className="text-3xl md:text-5xl font-display font-bold text-white tracking-tight mb-4">
            Pensado para abrirlo en 2 minutos desde tu móvil
          </h2>
          <p className="text-sm md:text-base text-teal-100/80 leading-relaxed">
            Sin hojas de cálculo ni ruido: tres vistas claras para pasar del video a tu rutina real.
          </p>
        </RevealOnScroll>

        <div
          role="tablist"
          aria-label="Vistas del producto Nutrity"
          className="flex flex-wrap justify-center gap-2.5 mb-8"
        >
          {PREVIEW_ITEMS.map((item) => {
            const Icon = item.icon;
            const selected = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[46px] inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                  selected
                    ? 'bg-lime-400 text-[#0c2735]'
                    : 'bg-[#113446] text-teal-100 border border-teal-300/20 hover:border-lime-300/40'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>

        <RevealOnScroll>
          <div className="rounded-[32px] bg-[#113446] border border-teal-300/20 p-5 sm:p-8 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-flex rounded-full bg-emerald-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                {active.label}
              </span>
              <h3 className="text-2xl sm:text-3xl font-display font-bold text-white leading-tight">
                {active.title}
              </h3>
              <p className="text-sm sm:text-base text-teal-100/85 leading-relaxed">
                {active.description}
              </p>
              <div className="grid grid-cols-3 gap-2 pt-2">
                {PREVIEW_ITEMS.map((thumb) => (
                  <button
                    key={thumb.id}
                    type="button"
                    onClick={() => setActiveTab(thumb.id)}
                    aria-label={`Ver vista ${thumb.label}`}
                    className={`rounded-2xl overflow-hidden border-2 transition-all aspect-square bg-[#0a212d] ${
                      thumb.id === activeTab
                        ? 'border-lime-400 scale-[1.02]'
                        : 'border-white/10 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <Image
                      src={thumb.src}
                      alt={thumb.alt}
                      width={180}
                      height={180}
                      loading="lazy"
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-3xl overflow-hidden bg-[#0a212d] border border-teal-300/15 aspect-[4/3] flex items-center justify-center p-2">
                <Image
                  src={active.src}
                  alt={active.alt}
                  width={680}
                  height={510}
                  loading="lazy"
                  sizes="(max-width: 1024px) 92vw, 600px"
                  className="w-full h-full object-contain rounded-2xl"
                />
              </div>
            </div>
          </div>
        </RevealOnScroll>
      </div>
    </section>
  );
}
