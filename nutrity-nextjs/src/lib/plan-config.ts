import { z } from 'zod';

export type PlanKey = 'FREE' | 'BASIC' | 'ADVANCED' | 'ELITE';
export type BillingPeriod = 'FREE' | 'ONE_TIME' | 'MONTHLY' | 'YEARLY';
export type PlanSource = 'FREE' | 'PROMO' | 'STRIPE' | 'PAYPAL' | 'ADMIN';

export interface PublicPlan {
  id: string;
  planKey: PlanKey;
  displayName: string;
  eyebrow: string | null;
  audience: string;
  description: string;
  benefits: string[];
  priceCents: number;
  currency: string;
  billingPeriod: BillingPeriod;
  isFreeEnabled: boolean;
  freeMonths: number;
  promoStartsAt: string | null;
  promoEndsAt: string | null;
  isVisible: boolean;
  isFeatured: boolean;
  sortOrder: number;
  gatewayPriceId: string | null;
  updatedAt: string;
}

export interface PlanAuditEntry {
  id: string;
  planKey: string;
  changedByUserId: string;
  changedByEmail: string;
  previousValue: Record<string, unknown>;
  newValue: Record<string, unknown>;
  createdAt: string;
}

export const PLAN_KEYS: readonly PlanKey[] = ['FREE', 'BASIC', 'ADVANCED', 'ELITE'] as const;
export const BILLING_PERIODS: readonly BillingPeriod[] = ['FREE', 'ONE_TIME', 'MONTHLY', 'YEARLY'] as const;

export const PlanConfigUpdateSchema = z
  .object({
    planKey: z.enum(['FREE', 'BASIC', 'ADVANCED', 'ELITE']),
    displayName: z.string().trim().min(2, 'Nombre requerido').max(80),
    eyebrow: z.string().trim().max(60).nullable().optional(),
    audience: z.string().trim().min(5, 'Describe para quién es').max(220),
    description: z.string().trim().min(5, 'Descripción requerida').max(320),
    benefits: z.array(z.string().trim().min(2).max(160)).min(1, 'Agrega al menos un beneficio').max(12),
    priceCents: z.number().int('El monto debe ser un entero en centavos').min(0, 'El monto no puede ser negativo').max(10000000),
    currency: z.string().trim().length(3).transform((v) => v.toUpperCase()),
    billingPeriod: z.enum(['FREE', 'ONE_TIME', 'MONTHLY', 'YEARLY']),
    isFreeEnabled: z.boolean(),
    freeMonths: z.number().int('El plazo en meses debe ser entero').min(0, 'El plazo no puede ser negativo').max(36),
    promoStartsAt: z.string().datetime({ offset: true }).nullable().optional(),
    promoEndsAt: z.string().datetime({ offset: true }).nullable().optional(),
    isVisible: z.boolean(),
    isFeatured: z.boolean(),
    sortOrder: z.number().int().min(0).max(100),
    gatewayPriceId: z.string().trim().max(120).nullable().optional(),
  })
  .refine(
    (data) => {
      if (data.promoStartsAt && data.promoEndsAt) {
        return new Date(data.promoStartsAt).getTime() <= new Date(data.promoEndsAt).getTime();
      }
      return true;
    },
    { message: 'La fecha de inicio de promoción no puede ser posterior a la fecha de fin.', path: ['promoEndsAt'] }
  );

export type PlanConfigUpdateInput = z.infer<typeof PlanConfigUpdateSchema>;

export const DEFAULT_PLAN_SEEDS: PublicPlan[] = [
  {
    id: 'plan-free',
    planKey: 'FREE',
    displayName: 'Inicio',
    eyebrow: 'Punto de partida',
    audience: 'Para personas que quieren ordenar sus hábitos básicos sin costo.',
    description: 'Conoce tu Ruta Nutrity y comienza con registros claros desde el primer día.',
    benefits: [
      'Diagnóstico educativo inicial y Ruta Nutrity',
      'Registro personal de mediciones y agenda',
      'Hasta 1 reporte educativo parcial en PDF',
      'Acceso inicial a lecciones gratuitas de la Academia',
    ],
    priceCents: 0,
    currency: 'USD',
    billingPeriod: 'FREE',
    isFreeEnabled: true,
    freeMonths: 0,
    promoStartsAt: null,
    promoEndsAt: null,
    isVisible: true,
    isFeatured: false,
    sortOrder: 1,
    gatewayPriceId: null,
    updatedAt: '2026-12-19T00:00:00.000Z',
  },
  {
    id: 'plan-basic',
    planKey: 'BASIC',
    displayName: 'Plus',
    eyebrow: 'Rutina mensual',
    audience: 'Para quienes desean convertir su ruta en acciones semanales con apoyo educativo.',
    description: 'Organiza tus comidas, consulta tu progreso y descarga tus reportes educativos.',
    benefits: [
      'Planificación semanal educativa con IA (sujeta a uso responsable)',
      'Hasta 4 reportes educativos en PDF por cuenta',
      'Acceso a los primeros módulos de la Academia',
      'Registro personal de mediciones y metas',
    ],
    priceCents: 999,
    currency: 'USD',
    billingPeriod: 'MONTHLY',
    isFreeEnabled: true,
    freeMonths: 3,
    promoStartsAt: null,
    promoEndsAt: null,
    isVisible: true,
    isFeatured: false,
    sortOrder: 2,
    gatewayPriceId: null,
    updatedAt: '2026-12-19T00:00:00.000Z',
  },
  {
    id: 'plan-advanced',
    planKey: 'ADVANCED',
    displayName: 'Ruta Nutrity 12 semanas',
    eyebrow: 'Programa principal',
    audience: 'Para personas comprometidas con un recorrido completo de 12 semanas en hábitos.',
    description: 'Accede a la experiencia educativa completa, recursos prácticos y revisión de avances.',
    benefits: [
      'Planificación semanal educativa con IA (sujeta a uso responsable)',
      'Reportes educativos en PDF ilimitados',
      'Solicitud de ajustes y revisión de avances',
      'Acceso completo a Cursos y Recetario',
    ],
    priceCents: 4900,
    currency: 'USD',
    billingPeriod: 'MONTHLY',
    isFreeEnabled: false,
    freeMonths: 0,
    promoStartsAt: null,
    promoEndsAt: null,
    isVisible: true,
    isFeatured: true,
    sortOrder: 3,
    gatewayPriceId: null,
    updatedAt: '2026-12-19T00:00:00.000Z',
  },
  {
    id: 'plan-elite',
    planKey: 'ELITE',
    displayName: 'Profesional',
    eyebrow: 'Para coaches y clínicas',
    audience: 'Para profesionales autorizados que acompañan a participantes en su organización.',
    description: 'Herramientas de gestión y seguimiento educativo para coaches y equipos.',
    benefits: [
      'Panel administrativo para coach',
      'Gestión de participantes de tu organización',
      'Aprobación manual de menús semanales',
      'Reportes educativos en modo profesional ilimitados',
    ],
    priceCents: 14900,
    currency: 'USD',
    billingPeriod: 'MONTHLY',
    isFreeEnabled: false,
    freeMonths: 0,
    promoStartsAt: null,
    promoEndsAt: null,
    isVisible: true,
    isFeatured: false,
    sortOrder: 4,
    gatewayPriceId: null,
    updatedAt: '2026-12-19T00:00:00.000Z',
  },
];

export function isPromoActive(
  plan: Pick<PublicPlan, 'isFreeEnabled' | 'freeMonths' | 'promoStartsAt' | 'promoEndsAt'>,
  now: Date = new Date()
): boolean {
  if (!plan.isFreeEnabled || plan.freeMonths <= 0) return false;
  if (plan.promoStartsAt && new Date(plan.promoStartsAt).getTime() > now.getTime()) return false;
  if (plan.promoEndsAt && new Date(plan.promoEndsAt).getTime() < now.getTime()) return false;
  return true;
}

export function isPlanCurrentlyFree(
  plan: Pick<PublicPlan, 'priceCents' | 'billingPeriod' | 'isFreeEnabled' | 'freeMonths' | 'promoStartsAt' | 'promoEndsAt'>,
  now: Date = new Date()
): boolean {
  return plan.billingPeriod === 'FREE' || plan.priceCents === 0 || isPromoActive(plan, now);
}

export function formatPlanPrice(priceCents: number, currency = 'USD'): string {
  const amount = priceCents / 100;
  if (amount <= 0) return 'Gratis';
  const formatted = amount % 1 === 0 ? amount.toFixed(0) : amount.toFixed(2);
  return `${currency} ${formatted}`;
}

export function billingPeriodLabel(billingPeriod: BillingPeriod): string {
  switch (billingPeriod) {
    case 'FREE':
      return 'sin costo';
    case 'ONE_TIME':
      return 'pago único';
    case 'YEARLY':
      return '/ año';
    case 'MONTHLY':
    default:
      return '/ mes';
  }
}

export function addMonthsUTC(date: Date, months: number): Date {
  const next = new Date(date.getTime());
  next.setUTCMonth(next.getUTCMonth() + months);
  return next;
}

export function getPromoDaysRemaining(expiresAt: string | Date | null | undefined, now: Date = new Date()): number | null {
  if (!expiresAt) return null;
  const target = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  if (Number.isNaN(target.getTime())) return null;
  const diffMs = target.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}
