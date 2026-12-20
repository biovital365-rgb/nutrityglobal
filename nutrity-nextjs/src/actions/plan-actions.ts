'use server';

import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import type { PlanConfig, PlanAuditLog } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/authz';
import {
  DEFAULT_PLAN_SEEDS,
  PlanConfigUpdateSchema,
  type BillingPeriod,
  type PlanAuditEntry,
  type PlanKey,
  type PublicPlan,
} from '@/lib/plan-config';

const VALID_PLAN_KEYS: readonly PlanKey[] = ['FREE', 'BASIC', 'ADVANCED', 'ELITE'];
const VALID_BILLING_PERIODS: readonly BillingPeriod[] = ['FREE', 'ONE_TIME', 'MONTHLY', 'YEARLY'];

function toPlanKey(value: string): PlanKey {
  return VALID_PLAN_KEYS.includes(value as PlanKey) ? (value as PlanKey) : 'FREE';
}

function toBillingPeriod(value: string): BillingPeriod {
  return VALID_BILLING_PERIODS.includes(value as BillingPeriod) ? (value as BillingPeriod) : 'MONTHLY';
}

function parseBenefits(value: Prisma.JsonValue): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function toRecord(value: Prisma.JsonValue): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function mapPlanConfig(row: PlanConfig): PublicPlan {
  return {
    id: row.id,
    planKey: toPlanKey(row.planKey),
    displayName: row.displayName,
    eyebrow: row.eyebrow,
    audience: row.audience,
    description: row.description,
    benefits: parseBenefits(row.benefits),
    priceCents: row.priceCents,
    currency: row.currency,
    billingPeriod: toBillingPeriod(row.billingPeriod),
    isFreeEnabled: row.isFreeEnabled,
    freeMonths: row.freeMonths,
    promoStartsAt: row.promoStartsAt ? row.promoStartsAt.toISOString() : null,
    promoEndsAt: row.promoEndsAt ? row.promoEndsAt.toISOString() : null,
    isVisible: row.isVisible,
    isFeatured: row.isFeatured,
    sortOrder: row.sortOrder,
    gatewayPriceId: row.gatewayPriceId,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapAuditLog(row: PlanAuditLog): PlanAuditEntry {
  return {
    id: row.id,
    planKey: row.planKey,
    changedByUserId: row.changedByUserId,
    changedByEmail: row.changedByEmail,
    previousValue: toRecord(row.previousValue),
    newValue: toRecord(row.newValue),
    createdAt: row.createdAt.toISOString(),
  };
}

function serializePlanForAudit(row: PlanConfig | null): Prisma.InputJsonValue {
  if (!row) return {};
  return {
    planKey: row.planKey,
    displayName: row.displayName,
    eyebrow: row.eyebrow,
    audience: row.audience,
    description: row.description,
    benefits: parseBenefits(row.benefits),
    priceCents: row.priceCents,
    currency: row.currency,
    billingPeriod: row.billingPeriod,
    isFreeEnabled: row.isFreeEnabled,
    freeMonths: row.freeMonths,
    promoStartsAt: row.promoStartsAt ? row.promoStartsAt.toISOString() : null,
    promoEndsAt: row.promoEndsAt ? row.promoEndsAt.toISOString() : null,
    isVisible: row.isVisible,
    isFeatured: row.isFeatured,
    sortOrder: row.sortOrder,
    gatewayPriceId: row.gatewayPriceId,
  };
}

function isMissingTableError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === 'P2021' || error.code === 'P2022';
  }
  const message = error instanceof Error ? error.message : String(error);
  return message.includes('does not exist') || message.includes('PlanConfig') || message.includes('PlanAuditLog');
}

async function seedDefaultPlansIfEmpty(): Promise<void> {
  await prisma.planConfig.createMany({
    data: DEFAULT_PLAN_SEEDS.map((seed) => ({
      planKey: seed.planKey,
      displayName: seed.displayName,
      eyebrow: seed.eyebrow,
      audience: seed.audience,
      description: seed.description,
      benefits: seed.benefits,
      priceCents: seed.priceCents,
      currency: seed.currency,
      billingPeriod: seed.billingPeriod,
      isFreeEnabled: seed.isFreeEnabled,
      freeMonths: seed.freeMonths,
      promoStartsAt: seed.promoStartsAt ? new Date(seed.promoStartsAt) : null,
      promoEndsAt: seed.promoEndsAt ? new Date(seed.promoEndsAt) : null,
      isVisible: seed.isVisible,
      isFeatured: seed.isFeatured,
      sortOrder: seed.sortOrder,
      gatewayPriceId: seed.gatewayPriceId,
    })),
    skipDuplicates: true,
  });
}

export async function getPublicPlans(): Promise<PublicPlan[]> {
  try {
    const existing = await prisma.planConfig.findMany({
      where: { isVisible: true },
      orderBy: { sortOrder: 'asc' },
    });

    if (existing.length > 0) {
      return existing.map(mapPlanConfig);
    }

    const totalCount = await prisma.planConfig.count();
    if (totalCount === 0) {
      await seedDefaultPlansIfEmpty();
      const seeded = await prisma.planConfig.findMany({
        where: { isVisible: true },
        orderBy: { sortOrder: 'asc' },
      });
      return seeded.map(mapPlanConfig);
    }

    return [];
  } catch (error: unknown) {
    console.warn(
      '[PLAN_CONFIG_FALLBACK]',
      JSON.stringify({
        action: 'getPublicPlans',
        missingTable: isMissingTableError(error),
        error: error instanceof Error ? error.message : 'Unknown error',
        at: new Date().toISOString(),
      })
    );
    return DEFAULT_PLAN_SEEDS.filter((p) => p.isVisible);
  }
}

export async function getPlanForKey(planKey: PlanKey): Promise<PublicPlan | null> {
  try {
    const row = await prisma.planConfig.findUnique({ where: { planKey } });
    if (row) return mapPlanConfig(row);

    const totalCount = await prisma.planConfig.count();
    if (totalCount === 0) {
      await seedDefaultPlansIfEmpty();
      const seeded = await prisma.planConfig.findUnique({ where: { planKey } });
      return seeded ? mapPlanConfig(seeded) : null;
    }

    return null;
  } catch (error: unknown) {
    console.warn(
      '[PLAN_CONFIG_FALLBACK]',
      JSON.stringify({
        action: 'getPlanForKey',
        planKey,
        missingTable: isMissingTableError(error),
        error: error instanceof Error ? error.message : 'Unknown error',
        at: new Date().toISOString(),
      })
    );
    return DEFAULT_PLAN_SEEDS.find((p) => p.planKey === planKey) ?? null;
  }
}

export async function getAdminPlans(): Promise<PublicPlan[]> {
  await requireRole('ADMIN');

  try {
    const existing = await prisma.planConfig.findMany({
      orderBy: { sortOrder: 'asc' },
    });

    if (existing.length > 0) {
      return existing.map(mapPlanConfig);
    }

    await seedDefaultPlansIfEmpty();
    const seeded = await prisma.planConfig.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    return seeded.map(mapPlanConfig);
  } catch (error: unknown) {
    console.warn(
      '[PLAN_CONFIG_FALLBACK]',
      JSON.stringify({
        action: 'getAdminPlans',
        missingTable: isMissingTableError(error),
        error: error instanceof Error ? error.message : 'Unknown error',
        at: new Date().toISOString(),
      })
    );
    return DEFAULT_PLAN_SEEDS;
  }
}

export async function getPlanAuditLogs(limit = 30): Promise<PlanAuditEntry[]> {
  await requireRole('ADMIN');
  const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(Math.trunc(limit), 1), 100) : 30;

  try {
    const rows = await prisma.planAuditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: safeLimit,
    });
    return rows.map(mapAuditLog);
  } catch (error: unknown) {
    console.warn(
      '[PLAN_AUDIT_FALLBACK]',
      JSON.stringify({
        action: 'getPlanAuditLogs',
        missingTable: isMissingTableError(error),
        error: error instanceof Error ? error.message : 'Unknown error',
        at: new Date().toISOString(),
      })
    );
    return [];
  }
}

export async function updatePlanConfig(
  input: unknown
): Promise<{ success: boolean; plan?: PublicPlan; error?: string }> {
  const admin = await requireRole('ADMIN');
  const parsed = PlanConfigUpdateSchema.safeParse(input);

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      success: false,
      error: firstIssue ? firstIssue.message : 'Datos del plan inválidos.',
    };
  }

  const data = parsed.data;
  const normalizedData = {
    displayName: data.displayName,
    eyebrow: data.eyebrow ?? null,
    audience: data.audience,
    description: data.description,
    benefits: data.benefits,
    priceCents: data.priceCents,
    currency: data.currency,
    billingPeriod: data.billingPeriod,
    isFreeEnabled: data.isFreeEnabled,
    freeMonths: data.freeMonths,
    promoStartsAt: data.promoStartsAt ? new Date(data.promoStartsAt) : null,
    promoEndsAt: data.promoEndsAt ? new Date(data.promoEndsAt) : null,
    isVisible: data.isVisible,
    isFeatured: data.isFeatured,
    sortOrder: data.sortOrder,
    gatewayPriceId: data.gatewayPriceId ? data.gatewayPriceId : null,
    updatedByUserId: admin.id,
  };

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const previous = await tx.planConfig.findUnique({
        where: { planKey: data.planKey },
      });

      const saved = await tx.planConfig.upsert({
        where: { planKey: data.planKey },
        create: {
          planKey: data.planKey,
          ...normalizedData,
        },
        update: normalizedData,
      });

      await tx.planAuditLog.create({
        data: {
          planKey: data.planKey,
          changedByUserId: admin.id,
          changedByEmail: admin.email,
          previousValue: serializePlanForAudit(previous),
          newValue: serializePlanForAudit(saved),
        },
      });

      return saved;
    });

    revalidatePath('/', 'layout');
    revalidatePath('/terms');
    revalidatePath('/dashboard');
    revalidatePath('/admin');

    console.info(
      '[PLAN_CONFIG_UPDATED]',
      JSON.stringify({
        planKey: updated.planKey,
        adminId: admin.id,
        priceCents: updated.priceCents,
        isFreeEnabled: updated.isFreeEnabled,
        freeMonths: updated.freeMonths,
        at: new Date().toISOString(),
      })
    );

    return { success: true, plan: mapPlanConfig(updated) };
  } catch (error: unknown) {
    console.error(
      '[PLAN_CONFIG_UPDATE_ERROR]',
      JSON.stringify({
        planKey: data.planKey,
        adminId: admin.id,
        missingTable: isMissingTableError(error),
        error: error instanceof Error ? error.message : 'Unknown error',
        at: new Date().toISOString(),
      })
    );
    return {
      success: false,
      error: isMissingTableError(error)
        ? 'Las tablas de configuración de planes aún no existen en la base de datos.'
        : 'No se pudo actualizar la configuración del plan.',
    };
  }
}
