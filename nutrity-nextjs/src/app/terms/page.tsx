import Link from 'next/link';
import { getPublicPlans } from '@/actions/plan-actions';
import {
  billingPeriodLabel,
  formatPlanPrice,
  isPromoActive,
  type PublicPlan,
} from '@/lib/plan-config';

export const dynamic = 'force-dynamic';

function describePlanTerms(plan: PublicPlan): string {
  const priceLabel = formatPlanPrice(plan.priceCents, plan.currency);
  const periodLabel = billingPeriodLabel(plan.billingPeriod);
  if (plan.billingPeriod === 'FREE' || plan.priceCents === 0) {
    return `${plan.displayName} es gratuito (${periodLabel}) y no requiere tarjeta de crédito.`;
  }
  if (isPromoActive(plan)) {
    const monthsLabel = plan.freeMonths === 1 ? '1 mes' : `${plan.freeMonths} meses`;
    return `${plan.displayName} tiene un precio regular de ${priceLabel} ${periodLabel}, actualmente con una promoción activa de ${monthsLabel} gratis sin tarjeta de crédito.`;
  }
  return `${plan.displayName}: ${priceLabel} ${periodLabel}.`;
}

export default async function TermsPage() {
  const plans = await getPublicPlans();
  const visiblePlans = [...plans]
    .filter((plan) => plan.isVisible)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <main className="min-h-screen bg-[#fbf8f1] px-6 py-12 text-[#17324d]">
      <article className="mx-auto max-w-3xl rounded-3xl bg-white p-8 shadow-sm md:p-12">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9a7740]">Nutrity Global</p>
        <h1 className="mt-3 text-4xl font-bold">Términos de Uso</h1>
        <p className="mt-3 text-sm text-slate-500">Versión vigente sincronizada con la configuración oficial de planes</p>
        <div className="mt-10 space-y-8 leading-7 text-slate-700">
          <section>
            <h2 className="text-xl font-bold text-[#17324d]">Naturaleza del servicio</h2>
            <p className="mt-2">
              Nutrity Global proporciona educación, organización de hábitos y herramientas de seguimiento. No presta atención de urgencia, no diagnostica enfermedades y no reemplaza a profesionales sanitarios.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#17324d]">Uso seguro</h2>
            <p className="mt-2">
              No suspendas, inicies ni modifiques medicamentos basándote en el contenido de la plataforma. Ante síntomas agudos, riesgo de hipoglucemia o hiperglucemia, embarazo u otra situación de riesgo, busca atención profesional.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#17324d]">Cuenta</h2>
            <p className="mt-2">
              Debes proporcionar información correcta, proteger tus credenciales y notificarnos si sospechas un acceso no autorizado. No puedes acceder a cuentas, expedientes u organizaciones ajenas.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#17324d]">Planes y pagos</h2>
            <p className="mt-2">
              Los planes y condiciones vigentes se muestran directamente desde nuestra configuración oficial en USD:
            </p>
            <ul className="mt-3 space-y-2 rounded-2xl bg-[#fbf8f1] p-5 text-sm border border-[#17324d]/10">
              {visiblePlans.map((plan) => (
                <li key={plan.planKey} className="leading-relaxed">
                  <strong className="text-[#17324d]">{plan.displayName}:</strong> {describePlanTerms(plan)}
                </li>
              ))}
            </ul>
            <p className="mt-3">
              Los pagos de planes y guías digitales se procesan de forma segura mediante PayPal en USD; los impuestos aplicables se muestran antes de confirmar. Un pago solo habilita las funciones descritas para el plan o eBook adquirido.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#17324d]">Renovación y cancelación</h2>
            <p className="mt-2">
              Los planes pagados habilitan el acceso durante el periodo indicado. Si cuentas con una suscripción recurrente activa en PayPal, puedes cancelarla desde tu cuenta de PayPal o solicitando asistencia a admin@nutrity.global y conservarás el acceso hasta el final del periodo ya pagado, salvo fraude, abuso o exigencia legal. Las promociones gratuitas sin tarjeta no generan cobros automáticos al finalizar.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#17324d]">Reembolsos y soporte</h2>
            <p className="mt-2">
              Puedes solicitar revisión de un primer cobro dentro de los siete días calendario siguientes escribiendo a admin@nutrity.global. Evaluaremos el uso realizado y aplicaremos además los derechos obligatorios de tu jurisdicción. El soporte se presta por correo con objetivo de respuesta de dos días hábiles; no es un canal de urgencias ni una consulta sanitaria.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#17324d]">Acompañamiento humano</h2>
            <p className="mt-2">
              Los planes de consumo incluyen herramientas educativas y seguimiento dentro de la plataforma. No incluyen consulta clínica individual salvo que se contrate y documente por separado con un profesional habilitado. Nutrity Profesional proporciona herramientas de gestión; no acredita ni supervisa las licencias de cada profesional.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#17324d]">Contenido e inteligencia artificial</h2>
            <p className="mt-2">
              Algunas explicaciones pueden generarse con asistencia de IA y deben entenderse como apoyo educativo. No garantizamos resultados clínicos ni remisión. Conservas la responsabilidad de consultar decisiones clínicas con profesionales habilitados.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#17324d]">Suspensión y terminación</h2>
            <p className="mt-2">
              Podemos limitar cuentas por fraude, abuso, impago o riesgo para otras personas. Puedes solicitar el cierre y eliminación de tu cuenta conforme al Aviso de Privacidad.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#17324d]">Cambios</h2>
            <p className="mt-2">
              Si realizamos cambios materiales, indicaremos la nueva versión y solicitaremos una nueva aceptación cuando corresponda.
            </p>
          </section>
        </div>
        <div className="mt-12 flex gap-5 border-t pt-6 text-sm font-semibold">
          <Link href="/" className="underline">Volver al inicio</Link>
          <Link href="/privacy" className="underline">Aviso de Privacidad</Link>
        </div>
      </article>
    </main>
  );
}
