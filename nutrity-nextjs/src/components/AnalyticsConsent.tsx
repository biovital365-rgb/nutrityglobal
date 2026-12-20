"use client";

import { useEffect, useState } from "react";
import { ANALYTICS_CONSENT_KEY, recordFirstVisit, trackEventOnce } from "@/lib/analytics";

export function AnalyticsConsent() {
  const [choice, setChoice] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(ANALYTICS_CONSENT_KEY);
    setChoice(saved);
    recordFirstVisit();
    if (saved === "granted") trackEventOnce("landing_view", { source: "direct_or_saved" });
  }, []);

  function decide(value: "granted" | "denied") {
    localStorage.setItem(ANALYTICS_CONSENT_KEY, value);
    setChoice(value);
    window.dispatchEvent(new CustomEvent("nutrity:analytics-consent", { detail: value }));
    if (value === "granted") {
      recordFirstVisit();
      trackEventOnce("landing_view", { source: "consent" });
    }
  }

  if (choice) return null;

  return (
    <aside
      className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-3xl rounded-2xl border border-teal-900/15 bg-white/95 backdrop-blur-md px-4 py-3 text-[#0c2735] shadow-xl"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Preferencias de métricas"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-slate-700">
          <strong className="text-[#0c2735]">Métricas opcionales.</strong> Eventos anónimos para mejorar la app, sin datos de salud.{" "}
          <a href="/privacy" className="font-bold underline text-teal-800">Privacidad</a>.
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={() => decide("denied")} className="min-h-[38px] rounded-xl border border-teal-900/15 px-3 py-1.5 text-xs font-bold text-[#0c2735] hover:bg-teal-50">
            Solo esenciales
          </button>
          <button type="button" onClick={() => decide("granted")} className="min-h-[38px] rounded-xl bg-[#0c2735] px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800">
            Aceptar
          </button>
        </div>
      </div>
    </aside>
  );
}
