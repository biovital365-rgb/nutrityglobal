'use client';

import React, { useState } from 'react';
import { Activity, CalendarCheck, CheckCircle2, ClipboardList, FileText, Utensils } from 'lucide-react';
import { RevealOnScroll } from './LandingMotion';

type PreviewTab = 'ruta' | 'registros' | 'menu';

const PREVIEW_TABS: Array<{ id: PreviewTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'ruta', label: 'Mi Ruta', icon: ClipboardList },
  { id: 'registros', label: 'Registros', icon: Activity },
  { id: 'menu', label: 'Plan Semanal', icon: Utensils },
];

export function ProductPreviewSection() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('ruta');

  return (
    <section
      id="producto"
      className="scroll-mt-24 py-16 md:py-24 px-4 sm:px-6 bg-[#fbf8f1] border-t border-[#d7e0e7]"
    >
      <div className="max-w-6xl mx-auto">
        <RevealOnScroll className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
          <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#3a6447] mb-3">
            Así se ve por dentro
          </p>
          <h2 className="text-3xl md:text-5xl font-serif font-bold text-[#17324d] tracking-tight mb-4">
            Un panel claro, sin ruido ni complicaciones
          </h2>
          <p className="text-sm md:text-base text-[#4b5f70] leading-relaxed">
            Diseñado para el teléfono: revisa tus acciones de la semana, anota tus mediciones reales y descarga tu reporte educativo en PDF.
          </p>
        </RevealOnScroll>

        <RevealOnScroll delayMs={80}>
          <div className="rounded-3xl bg-[#17324d] p-4 sm:p-6 md:p-8 shadow-2xl shadow-[#17324d]/15 border border-[#17324d]">
            {/* App Top Bar Mockup matching NutrityDashboard */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-white/10">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-[#ffcc00] font-bold text-sm">
                  NG
                </span>
                <div>
                  <p className="text-sm font-bold text-white">Panel Nutrity Global</p>
                  <p className="text-xs text-[#e6d3a8]">Semana 1 · Observar y preparar</p>
                </div>
              </div>

              <div
                role="tablist"
                aria-label="Vistas del panel de Nutrity"
                className="flex flex-wrap gap-2"
              >
                {PREVIEW_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                        selected
                          ? 'bg-[#ffcc00] text-[#17324d]'
                          : 'bg-white/10 text-white/85 hover:bg-white/15'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Tab Content */}
            <div className="mt-6 rounded-2xl bg-white p-5 sm:p-7 text-[#17324d]">
              {activeTab === 'ruta' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-[#17324d]">Acciones educativas de esta semana</h3>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-[#2f6b5d]">
                        Ruta 2.0
                      </span>
                    </div>
                    {[
                      {
                        title: 'Construye una comida equilibrada',
                        freq: '5 días esta semana',
                        done: true,
                      },
                      {
                        title: 'Añade 10 min de movimiento suave',
                        freq: '4 días esta semana',
                        done: true,
                      },
                      {
                        title: 'Protege tu ventana de descanso nocturno',
                        freq: '5 noches esta semana',
                        done: false,
                      },
                    ].map((item) => (
                      <div
                        key={item.title}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#d7e0e7] bg-[#fbf8f1] px-4 py-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <CheckCircle2
                            className={`w-5 h-5 shrink-0 ${
                              item.done ? 'text-[#2f6b5d]' : 'text-[#4b5f70]/40'
                            }`}
                            aria-hidden="true"
                          />
                          <div>
                            <p className="text-sm font-bold text-[#17324d]">{item.title}</p>
                            <p className="text-xs text-[#4b5f70]">{item.freq}</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#3a6447]">
                          {item.done ? 'Hecho' : 'Pendiente'}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="lg:col-span-5 rounded-2xl border border-[#d7e0e7] bg-[#fbf8f1] p-5 space-y-4">
                    <div className="flex items-center gap-2 text-[#3a6447]">
                      <FileText className="w-5 h-5" aria-hidden="true" />
                      <h4 className="text-sm font-bold uppercase tracking-wider">Reporte educativo PDF</h4>
                    </div>
                    <p className="text-sm text-[#4b5f70] leading-relaxed">
                      Descarga tu resumen de hábitos, acciones semanales y datos ingresados por ti para conversar con tu profesional de salud.
                    </p>
                    <div className="rounded-xl bg-white p-3.5 border border-[#d7e0e7] text-xs text-[#4b5f70]">
                      <strong className="block text-[#17324d] mb-1">Recordatorio responsable</strong>
                      Nutrity no estima valores clínicos ni sustituye la consulta médica.
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'registros' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { label: 'Glucosa (ingresada por ti)', value: '108 mg/dL', note: 'Registro matutino' },
                    { label: 'Peso registrado', value: '74.5 kg', note: 'Seguimiento semanal' },
                    { label: 'Próximo control en agenda', value: 'En 15 días', note: 'Recordatorio personal' },
                  ].map((card) => (
                    <div
                      key={card.label}
                      className="rounded-2xl border border-[#d7e0e7] bg-[#fbf8f1] p-5 flex flex-col justify-between"
                    >
                      <p className="text-xs font-bold uppercase tracking-wider text-[#4b5f70]">{card.label}</p>
                      <p className="text-2xl font-display font-bold text-[#17324d] my-3">{card.value}</p>
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2f6b5d]">
                        <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                        {card.note}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'menu' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="rounded-2xl border border-[#d7e0e7] bg-[#fbf8f1] p-5 space-y-3">
                    <span className="inline-block rounded-full bg-[#3a6447] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
                      Ejemplo educativo · Día 1
                    </span>
                    <h3 className="text-lg font-bold text-[#17324d]">Organización de comidas cotidianas</h3>
                    <ul className="space-y-2 text-sm text-[#4b5f70]">
                      <li><strong className="text-[#17324d]">Desayuno:</strong> Tortilla de verduras con huevo y palta.</li>
                      <li><strong className="text-[#17324d]">Almuerzo:</strong> Ensalada amplia de hojas verdes, pollo a la plancha y quinua.</li>
                      <li><strong className="text-[#17324d]">Cena:</strong> Sopa casera de verduras con proteína ligera.</li>
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-[#d7e0e7] bg-white p-5 flex flex-col justify-center space-y-3">
                    <p className="text-xs font-bold uppercase tracking-widest text-[#3a6447]">
                      Catálogo y Academia incluidos
                    </p>
                    <p className="text-sm text-[#4b5f70] leading-relaxed">
                      Consulta fichas prácticas de alimentos cotidianos y lecciones educativas paso a paso dentro de la misma plataforma.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </RevealOnScroll>
      </div>
    </section>
  );
}
