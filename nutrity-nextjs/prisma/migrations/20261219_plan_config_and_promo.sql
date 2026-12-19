-- Additive migration for configurable plans, audit log, and PLUS free initial promo
-- Safe to run multiple times (idempotent guards where applicable)

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "planSource" TEXT,
  ADD COLUMN IF NOT EXISTS "planStartedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "planExpiresAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "PlanConfig" (
  "id" TEXT NOT NULL,
  "planKey" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "eyebrow" TEXT,
  "audience" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "benefits" JSONB NOT NULL,
  "priceCents" INTEGER NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "billingPeriod" TEXT NOT NULL DEFAULT 'MONTHLY',
  "isFreeEnabled" BOOLEAN NOT NULL DEFAULT false,
  "freeMonths" INTEGER NOT NULL DEFAULT 0,
  "promoStartsAt" TIMESTAMP(3),
  "promoEndsAt" TIMESTAMP(3),
  "isVisible" BOOLEAN NOT NULL DEFAULT true,
  "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "gatewayPriceId" TEXT,
  "updatedByUserId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PlanConfig_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PlanConfig_planKey_key" ON "PlanConfig"("planKey");
CREATE INDEX IF NOT EXISTS "PlanConfig_isVisible_sortOrder_idx" ON "PlanConfig"("isVisible", "sortOrder");

CREATE TABLE IF NOT EXISTS "PlanAuditLog" (
  "id" TEXT NOT NULL,
  "planKey" TEXT NOT NULL,
  "changedByUserId" TEXT NOT NULL,
  "changedByEmail" TEXT NOT NULL,
  "previousValue" JSONB NOT NULL,
  "newValue" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PlanAuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PlanAuditLog_planKey_idx" ON "PlanAuditLog"("planKey");
CREATE INDEX IF NOT EXISTS "PlanAuditLog_createdAt_idx" ON "PlanAuditLog"("createdAt");

-- Initial default seed (only inserts missing plan keys; never overwrites Admin edits)
INSERT INTO "PlanConfig" (
  "id", "planKey", "displayName", "eyebrow", "audience", "description", "benefits",
  "priceCents", "currency", "billingPeriod", "isFreeEnabled", "freeMonths",
  "isVisible", "isFeatured", "sortOrder", "updatedAt"
) VALUES
(
  'plan-free', 'FREE', 'Inicio', 'Punto de partida',
  'Para personas que quieren ordenar sus hábitos básicos sin costo.',
  'Conoce tu Ruta Nutrity y comienza con registros claros desde el primer día.',
  '["Diagnóstico educativo inicial y Ruta Nutrity", "Registro personal de mediciones y agenda", "Hasta 1 reporte educativo parcial en PDF", "Acceso inicial a lecciones gratuitas de la Academia"]'::jsonb,
  0, 'USD', 'FREE', true, 0, true, false, 1, CURRENT_TIMESTAMP
),
(
  'plan-basic', 'BASIC', 'Plus', 'Rutina mensual',
  'Para quienes desean convertir su ruta en acciones semanales con apoyo educativo.',
  'Organiza tus comidas, consulta tu progreso y descarga tus reportes educativos.',
  '["Planificación semanal educativa con IA (sujeta a uso responsable)", "Hasta 4 reportes educativos en PDF por cuenta", "Acceso a los primeros módulos de la Academia", "Registro personal de mediciones y metas"]'::jsonb,
  999, 'USD', 'MONTHLY', true, 3, true, false, 2, CURRENT_TIMESTAMP
),
(
  'plan-advanced', 'ADVANCED', 'Ruta Nutrity 12 semanas', 'Programa principal',
  'Para personas comprometidas con un recorrido completo de 12 semanas en hábitos.',
  'Accede a la experiencia educativa completa, recursos prácticos y revisión de avances.',
  '["Planificación semanal educativa con IA (sujeta a uso responsable)", "Reportes educativos en PDF ilimitados", "Solicitud de ajustes y revisión de avances", "Acceso completo a Cursos y Recetario"]'::jsonb,
  4900, 'USD', 'MONTHLY', false, 0, true, true, 3, CURRENT_TIMESTAMP
),
(
  'plan-elite', 'ELITE', 'Profesional', 'Para coaches y clínicas',
  'Para profesionales autorizados que acompañan a participantes en su organización.',
  'Herramientas de gestión y seguimiento educativo para coaches y equipos.',
  '["Panel administrativo para coach", "Gestión de participantes de tu organización", "Aprobación manual de menús semanales", "Reportes educativos en modo profesional ilimitados"]'::jsonb,
  14900, 'USD', 'MONTHLY', false, 0, true, false, 4, CURRENT_TIMESTAMP
)
ON CONFLICT ("planKey") DO NOTHING;
