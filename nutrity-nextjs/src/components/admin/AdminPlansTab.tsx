'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  History,
  Loader2,
  RefreshCw,
  Save,
  Star,
} from 'lucide-react';
import {
  getAdminPlans,
  getPlanAuditLogs,
  updatePlanConfig,
} from '@/actions/plan-actions';
import {
  BILLING_PERIODS,
  billingPeriodLabel,
  formatPlanPrice,
  isPromoActive,
  type BillingPeriod,
  type PlanAuditEntry,
  type PlanKey,
  type PublicPlan,
} from '@/lib/plan-config';

interface PlanDraft {
  planKey: PlanKey;
  displayName: string;
  eyebrow: string;
  audience: string;
  description: string;
  benefitsText: string;
  priceUsd: string;
  currency: string;
  billingPeriod: BillingPeriod;
  isFreeEnabled: boolean;
  freeMonths: string;
  promoStartsAt: string;
  promoEndsAt: string;
  isVisible: boolean;
  isFeatured: boolean;
  sortOrder: string;
  gatewayPriceId: string;
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromDatetimeLocalValue(localValue: string): string | null {
  const trimmed = localValue.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function planToDraft(plan: PublicPlan): PlanDraft {
  return {
    planKey: plan.planKey,
    displayName: plan.displayName,
    eyebrow: plan.eyebrow ?? '',
    audience: plan.audience,
    description: plan.description,
    benefitsText: plan.benefits.join('\n'),
    priceUsd: (plan.priceCents / 100).toFixed(2),
    currency: plan.currency,
    billingPeriod: plan.billingPeriod,
    isFreeEnabled: plan.isFreeEnabled,
    freeMonths: String(plan.freeMonths),
    promoStartsAt: toDatetimeLocalValue(plan.promoStartsAt),
    promoEndsAt: toDatetimeLocalValue(plan.promoEndsAt),
    isVisible: plan.isVisible,
    isFeatured: plan.isFeatured,
    sortOrder: String(plan.sortOrder),
    gatewayPriceId: plan.gatewayPriceId ?? '',
  };
}

function summarizeAuditSnapshot(snapshot: Record<string, unknown>): string {
  if (!snapshot || Object.keys(snapshot).length === 0) return 'Sin registro previo';
  const name = typeof snapshot.displayName === 'string' ? snapshot.displayName : 'Plan';
  const cents = typeof snapshot.priceCents === 'number' ? snapshot.priceCents : 0;
  const currency = typeof snapshot.currency === 'string' ? snapshot.currency : 'USD';
  const period = typeof snapshot.billingPeriod === 'string' ? snapshot.billingPeriod : 'MONTHLY';
  const freeEnabled = snapshot.isFreeEnabled === true;
  const freeMonths = typeof snapshot.freeMonths === 'number' ? snapshot.freeMonths : 0;
  const visible = snapshot.isVisible === false ? 'oculto' : 'visible';
  const promoText = freeEnabled && freeMonths > 0 ? `promo ${freeMonths}m` : 'sin promo';
  return `${name} · ${formatPlanPrice(cents, currency)} ${billingPeriodLabel(period as BillingPeriod)} · ${promoText} · ${visible}`;
}

export function AdminPlansTab() {
  const [plans, setPlans] = useState<PublicPlan[]>([]);
  const [drafts, setDrafts] = useState<Record<string, PlanDraft>>({});
  const [auditLogs, setAuditLogs] = useState<PlanAuditEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<PlanKey | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string; planKey?: PlanKey } | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [fetchedPlans, fetchedLogs] = await Promise.all([
        getAdminPlans(),
        getPlanAuditLogs(30),
      ]);
      setPlans(fetchedPlans);
      const nextDrafts: Record<string, PlanDraft> = {};
      for (const plan of fetchedPlans) {
        nextDrafts[plan.planKey] = planToDraft(plan);
      }
      setDrafts(nextDrafts);
      setAuditLogs(fetchedLogs);
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'No se pudieron cargar los planes.',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateDraft = <K extends keyof PlanDraft>(
    planKey: PlanKey,
    field: K,
    value: PlanDraft[K]
  ) => {
    setDrafts((prev) => {
      const current = prev[planKey];
      if (!current) return prev;
      return {
        ...prev,
        [planKey]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const handleSave = async (planKey: PlanKey) => {
    const draft = drafts[planKey];
    if (!draft) return;

    const numericPrice = Number(draft.priceUsd.replace(',', '.'));
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setFeedback({
        type: 'error',
        message: 'El monto en USD debe ser un número válido mayor o igual a 0.',
        planKey,
      });
      return;
    }

    const freeMonthsInt = Number.parseInt(draft.freeMonths, 10);
    if (!Number.isFinite(freeMonthsInt) || freeMonthsInt < 0) {
      setFeedback({
        type: 'error',
        message: 'Los meses gratis deben ser un entero mayor o igual a 0.',
        planKey,
      });
      return;
    }

    const sortOrderInt = Number.parseInt(draft.sortOrder, 10);
    if (!Number.isFinite(sortOrderInt) || sortOrderInt < 0) {
      setFeedback({
        type: 'error',
        message: 'El orden debe ser un entero mayor o igual a 0.',
        planKey,
      });
      return;
    }

    const benefits = draft.benefitsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setSavingKey(planKey);
    setFeedback(null);

    try {
      const result = await updatePlanConfig({
        planKey,
        displayName: draft.displayName.trim(),
        eyebrow: draft.eyebrow.trim() || null,
        audience: draft.audience.trim(),
        description: draft.description.trim(),
        benefits,
        priceCents: Math.round(numericPrice * 100),
        currency: draft.currency.trim().toUpperCase(),
        billingPeriod: draft.billingPeriod,
        isFreeEnabled: draft.isFreeEnabled,
        freeMonths: freeMonthsInt,
        promoStartsAt: fromDatetimeLocalValue(draft.promoStartsAt),
        promoEndsAt: fromDatetimeLocalValue(draft.promoEndsAt),
        isVisible: draft.isVisible,
        isFeatured: draft.isFeatured,
        sortOrder: sortOrderInt,
        gatewayPriceId: draft.gatewayPriceId.trim() || null,
      });

      if (!result.success) {
        setFeedback({
          type: 'error',
          message: result.error || 'Error de validación al guardar el plan.',
          planKey,
        });
        return;
      }

      setFeedback({
        type: 'success',
        message: `Plan "${result.plan?.displayName ?? planKey}" actualizado y registrado en auditoría.`,
        planKey,
      });
      await loadData();
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Error inesperado al guardar el plan.',
        planKey,
      });
    } finally {
      setSavingKey(null);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-3xl border border-nutrity-border p-12 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#2f6fed]" aria-hidden="true" />
        <p className="text-sm font-semibold text-[#17324d]">Cargando configuración de planes…</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-3xl border border-nutrity-border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-display font-bold text-[#17324d] flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#3a6447]" aria-hidden="true" />
            Gestor de Planes y Promociones
          </h3>
          <p className="text-xs text-slate-600 mt-1">
            Fuente única para la landing, el panel de suscripción y los Términos de Uso. Cada cambio queda auditado.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-nutrity-border text-xs font-bold text-[#17324d] hover:bg-[#fbf8f1] transition-colors"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Recargar
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl px-5 py-4 text-sm font-semibold flex items-center gap-3 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-[#1e5233] border-emerald-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {plans.map((plan) => {
          const draft = drafts[plan.planKey];
          if (!draft) return null;
          const isSaving = savingKey === plan.planKey;
          const promoLive = isPromoActive({
            isFreeEnabled: draft.isFreeEnabled,
            freeMonths: Number.parseInt(draft.freeMonths, 10) || 0,
            promoStartsAt: fromDatetimeLocalValue(draft.promoStartsAt),
            promoEndsAt: fromDatetimeLocalValue(draft.promoEndsAt),
          });

          return (
            <section
              key={plan.planKey}
              className={`bg-white rounded-3xl border p-6 space-y-5 shadow-sm ${
                draft.isFeatured ? 'border-[#ffcc00] ring-2 ring-[#ffcc00]/30' : 'border-nutrity-border'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#17324d] text-white">
                      {plan.planKey}
                    </span>
                    {draft.isFeatured && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#ffcc00]/25 text-[#17324d]">
                        <Star className="w-3 h-3" aria-hidden="true" />
                        Destacado
                      </span>
                    )}
                    {promoLive && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-100 text-[#1e5233]">
                        Promo activa
                      </span>
                    )}
                  </div>
                  <h4 className="text-lg font-bold text-[#17324d] mt-2">{draft.displayName}</h4>
                </div>
                <div className="text-right">
                  <p className="text-lg font-display font-bold text-[#17324d]">
                    {formatPlanPrice(Math.round((Number(draft.priceUsd) || 0) * 100), draft.currency)}
                  </p>
                  <p className="text-[11px] text-slate-500 font-semibold">
                    {billingPeriodLabel(draft.billingPeriod)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Nombre visible
                  </span>
                  <input
                    type="text"
                    value={draft.displayName}
                    onChange={(e) => updateDraft(plan.planKey, 'displayName', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2f6fed]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Eyebrow / Etiqueta
                  </span>
                  <input
                    type="text"
                    value={draft.eyebrow}
                    onChange={(e) => updateDraft(plan.planKey, 'eyebrow', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2f6fed]"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Para quién es (audiencia)
                </span>
                <input
                  type="text"
                  value={draft.audience}
                  onChange={(e) => updateDraft(plan.planKey, 'audience', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2f6fed]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Descripción corta
                </span>
                <textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) => updateDraft(plan.planKey, 'description', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2f6fed]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Beneficios (uno por línea)
                </span>
                <textarea
                  rows={4}
                  value={draft.benefitsText}
                  onChange={(e) => updateDraft(plan.planKey, 'benefitsText', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:border-[#2f6fed]"
                />
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Monto (USD)
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.priceUsd}
                    onChange={(e) => updateDraft(plan.planKey, 'priceUsd', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:border-[#2f6fed]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Moneda
                  </span>
                  <input
                    type="text"
                    maxLength={3}
                    value={draft.currency}
                    onChange={(e) => updateDraft(plan.planKey, 'currency', e.target.value.toUpperCase())}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm uppercase focus:outline-none focus:border-[#2f6fed]"
                  />
                </label>

                <label className="block space-y-1.5 col-span-2 sm:col-span-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Periodicidad
                  </span>
                  <select
                    value={draft.billingPeriod}
                    onChange={(e) =>
                      updateDraft(plan.planKey, 'billingPeriod', e.target.value as BillingPeriod)
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#2f6fed]"
                  >
                    {BILLING_PERIODS.map((period) => (
                      <option key={period} value={period}>
                        {period}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="rounded-2xl bg-[#fbf8f1] border border-[#17324d]/10 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isFreeEnabled}
                      onChange={(e) => updateDraft(plan.planKey, 'isFreeEnabled', e.target.checked)}
                      className="w-4 h-4 rounded accent-[#3a6447]"
                    />
                    <span className="text-xs font-bold text-[#17324d]">
                      Habilitar gratuidad / promoción sin tarjeta
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#17324d]">
                    <span>Meses gratis:</span>
                    <input
                      type="number"
                      min="0"
                      max="36"
                      step="1"
                      value={draft.freeMonths}
                      onChange={(e) => updateDraft(plan.planKey, 'freeMonths', e.target.value)}
                      className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-center"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                      Inicio promo (opcional)
                    </span>
                    <input
                      type="datetime-local"
                      value={draft.promoStartsAt}
                      onChange={(e) => updateDraft(plan.planKey, 'promoStartsAt', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                      Fin promo (opcional)
                    </span>
                    <input
                      type="datetime-local"
                      value={draft.promoEndsAt}
                      onChange={(e) => updateDraft(plan.planKey, 'promoEndsAt', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Stripe Price ID (gatewayPriceId)
                  </span>
                  <input
                    type="text"
                    placeholder="price_..."
                    value={draft.gatewayPriceId}
                    onChange={(e) => updateDraft(plan.planKey, 'gatewayPriceId', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-[#2f6fed]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Orden
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={draft.sortOrder}
                    onChange={(e) => updateDraft(plan.planKey, 'sortOrder', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:border-[#2f6fed]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-5">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#17324d] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isVisible}
                      onChange={(e) => updateDraft(plan.planKey, 'isVisible', e.target.checked)}
                      className="w-4 h-4 rounded accent-[#3a6447]"
                    />
                    Visible en público
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#17324d] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isFeatured}
                      onChange={(e) => updateDraft(plan.planKey, 'isFeatured', e.target.checked)}
                      className="w-4 h-4 rounded accent-[#d5aa00]"
                    />
                    Plan destacado
                  </label>
                </div>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSave(plan.planKey)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#17324d] text-white text-xs font-bold uppercase tracking-widest hover:bg-[#3a6447] transition-colors disabled:opacity-60"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-4 h-4" aria-hidden="true" />
                  )}
                  {isSaving ? 'Guardando…' : 'Guardar cambios'}
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {/* Registro de Auditoría */}
      <section className="bg-white rounded-3xl border border-nutrity-border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-[#3a6447]" aria-hidden="true" />
          <h4 className="text-lg font-display font-bold text-[#17324d]">
            Registro de Auditoría (PlanAuditLog)
          </h4>
        </div>

        {auditLogs.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center bg-[#fbf8f1] rounded-2xl border border-dashed border-slate-200">
            Aún no hay cambios registrados en el historial de planes.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Fecha</th>
                  <th className="py-3 pr-4">Plan</th>
                  <th className="py-3 pr-4">Usuario</th>
                  <th className="py-3 pr-4">Anterior</th>
                  <th className="py-3">Nuevo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="py-3 pr-4 whitespace-nowrap text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {new Date(entry.createdAt).toLocaleString('es-ES')}
                      </span>
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full bg-[#17324d]/10 text-[#17324d] font-bold">
                        {entry.planKey}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-700 font-medium">{entry.changedByEmail}</td>
                    <td className="py-3 pr-4 text-slate-500 max-w-xs">
                      {summarizeAuditSnapshot(entry.previousValue)}
                    </td>
                    <td className="py-3 text-[#1e5233] font-semibold max-w-xs">
                      {summarizeAuditSnapshot(entry.newValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
