"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  ChevronRight,
  ClipboardCheck,
  Gift,
  Leaf,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { getPosts, getLandingConfig } from "@/actions/db-actions";
import { getPublicPlans } from "@/actions/plan-actions";
import type { Post } from "@/lib/types";
import { DEFAULT_PLAN_SEEDS, isPromoActive, type PublicPlan } from "@/lib/plan-config";
import { BrandLogo } from "@/components/BrandLogo";
import { PlansSection } from "@/components/PlansSection";
import { ProductPreviewSection } from "@/components/landing/ProductPreviewSection";
import { RouteTimelineSection } from "@/components/landing/RouteTimelineSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { RevealOnScroll } from "@/components/landing/LandingMotion";
import { ANALYTICS_CONSENT_KEY, trackEvent } from "@/lib/analytics";
import { appendUtmParams, captureUtmParams } from "@/lib/utm";

interface NutrityLandingProps {
  user?: { id?: string; email?: string } | null;
  onStart: () => void;
  onAuthClick: () => void;
}

interface LandingConfigView {
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  heroDescription?: string | null;
  ctaText?: string | null;
}

function educationalLandingCopy(value: unknown, fallback: string) {
  if (typeof value !== "string" || !value.trim()) return fallback;
  const normalized = value.trim();
  const unsafeClaim =
    /(remisi[oó]n|revertir|curar?|diagn[oó]stic|tratamiento|control(?:ar)? (?:tu |la )?glucosa|estabilizar|prevenir enfermedades|salva vidas|grasa hep[aá]tica|resistencia a la insulina|garantiza|resultados cl[ií]nicos)/i;
  const bareConditionLabel = /^de la diabetes tipo 2$/i;
  if (unsafeClaim.test(normalized) || bareConditionLabel.test(normalized)) return fallback;
  return normalized;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Crea tu ruta",
    description:
      "Responde 4 pasos breves sobre tus horarios, alimentación y movimiento para recibir tu punto de partida educativo.",
    icon: ClipboardCheck,
  },
  {
    step: "02",
    title: "Registra tus hábitos",
    description:
      "Anota tus acciones semanales y mediciones reales (glucosa, peso o energía) en menos de dos minutos al día.",
    icon: Activity,
  },
  {
    step: "03",
    title: "Avanza semana a semana",
    description:
      "Sigue una ruta de 12 semanas por etapas y descarga tus resúmenes en PDF para conversar con tu profesional.",
    icon: CalendarCheck,
  },
];

export function NutrityLanding({ user, onStart, onAuthClick }: NutrityLandingProps) {
  const [recentPosts, setRecentPosts] = useState<Post[]>([]);
  const [postsStatus, setPostsStatus] = useState<"loading" | "ready" | "error">("loading");
  const [landingConfig, setLandingConfig] = useState<LandingConfigView>({});
  const [publicPlans, setPublicPlans] = useState<PublicPlan[]>(
    DEFAULT_PLAN_SEEDS.filter((p) => p.isVisible)
  );
  const [isScrolled, setIsScrolled] = useState(false);
  const [plansInView, setPlansInView] = useState(false);
  const [hasConsentChoice, setHasConsentChoice] = useState(true);

  useEffect(() => {
    captureUtmParams();

    setHasConsentChoice(Boolean(localStorage.getItem(ANALYTICS_CONSENT_KEY)));
    const handleConsent = () => setHasConsentChoice(true);
    window.addEventListener("nutrity:analytics-consent", handleConsent);

    getPosts(undefined, true)
      .then((posts) => {
        setRecentPosts(posts.slice(0, 3));
        setPostsStatus("ready");
      })
      .catch(() => {
        setRecentPosts([]);
        setPostsStatus("error");
      });

    getPublicPlans()
      .then((plans) => {
        if (plans.length > 0) setPublicPlans(plans);
      })
      .catch(() => {
        // Mantiene DEFAULT_PLAN_SEEDS si falla la carga remota
      });

    const urlParams = new URLSearchParams(window.location.search);
    const ref = urlParams.get("ref") || localStorage.getItem("invitation_org_id");

    getLandingConfig(ref || undefined)
      .then((config) => {
        if (config && typeof config === "object") {
          setLandingConfig(config as LandingConfigView);
        }
      })
      .catch(() => {
        // Fallback silencioso a copy educativo por defecto
      });

    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });

    const plansNode = document.getElementById("planes");
    let plansObserver: IntersectionObserver | null = null;
    if (plansNode) {
      plansObserver = new IntersectionObserver(
        (entries) => {
          setPlansInView(Boolean(entries[0]?.isIntersecting));
        },
        { threshold: 0.08 }
      );
      plansObserver.observe(plansNode);
    }

    return () => {
      window.removeEventListener("nutrity:analytics-consent", handleConsent);
      window.removeEventListener("scroll", handleScroll);
      plansObserver?.disconnect();
    };
  }, []);

  const startRoute = (source: "hero" | "sticky_mobile" | "final_cta") => {
    if (source === "sticky_mobile") {
      trackEvent("sticky_cta_click", { source });
    } else {
      trackEvent("primary_cta_click", { source });
    }
    onStart();
  };

  const basicPlan = publicPlans.find((plan) => plan.planKey === "BASIC") || null;
  const promoActive = basicPlan ? isPromoActive(basicPlan) : false;
  const promoMonthsText =
    basicPlan && basicPlan.freeMonths === 1 ? "1 mes" : `${basicPlan?.freeMonths ?? 0} meses`;
  const showStickyMobileCta = hasConsentChoice && !plansInView;

  return (
    <div className="flex flex-col min-h-screen w-full bg-[#fbf8f1] text-[#17324d] overflow-x-hidden selection:bg-[#ffcc00] selection:text-[#17324d] font-sans">
      {/* Mobile-first Sticky Header */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
          isScrolled
            ? "bg-[#fbf8f1]/95 backdrop-blur-md border-b border-[#d7e0e7] py-2.5 shadow-sm"
            : "bg-[#fbf8f1]/85 backdrop-blur-sm py-3"
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2">
          <Link href="/" aria-label="Inicio de Nutrity Global" className="shrink-0 flex items-center">
            <BrandLogo className="h-8 w-auto sm:h-10" priority />
          </Link>

          <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-6">
            <a
              href="#como-funciona"
              className="text-xs font-bold uppercase tracking-widest text-[#3a6447] hover:text-[#2f6fed] transition-colors"
            >
              Cómo funciona
            </a>
            <a
              href="#ruta-12-semanas"
              className="text-xs font-bold uppercase tracking-widest text-[#3a6447] hover:text-[#2f6fed] transition-colors"
            >
              Ruta 12 semanas
            </a>
            <a
              href="#planes"
              className="text-xs font-bold uppercase tracking-widest text-[#17324d] hover:text-[#2f6fed] transition-colors"
            >
              Planes
            </a>
            <Link
              href="/blog"
              className="text-xs font-bold uppercase tracking-widest text-[#3a6447] hover:text-[#2f6fed] transition-colors"
            >
              Blog
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <a
              href="#planes"
              className="lg:hidden inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#17324d]/20 bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-[#17324d] hover:bg-[#fbf8f1] transition-colors"
            >
              Planes
            </a>
            <button
              type="button"
              onClick={onAuthClick}
              aria-label="Acceder a Nutrity Global"
              className="min-h-[44px] rounded-xl bg-[#17324d] px-3.5 sm:px-5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#2f6fed] transition-colors"
            >
              {user ? "Mi panel" : "Acceso"}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 pt-20 sm:pt-24">
        {/* 1. HERO (Above the fold on mobile, featuring Bio) */}
        <section className="relative px-4 sm:px-6 pt-5 pb-12 md:py-16 bg-gradient-to-b from-[#fbf8f1] via-[#f3efe3] to-white border-b border-[#d7e0e7]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 text-center lg:text-left order-2 lg:order-1">
              {promoActive && (
                <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 border border-emerald-300 px-3.5 py-1.5 text-xs font-bold text-[#1e5233] mb-4">
                  <Gift className="w-4 h-4 shrink-0 text-[#2f6b5d]" aria-hidden="true" />
                  <span>Plus gratis por {promoMonthsText} · Sin tarjeta</span>
                </div>
              )}

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold leading-[1.08] tracking-tight text-[#17324d] text-balance">
                {educationalLandingCopy(
                  landingConfig.heroTitle,
                  "Ordena tus hábitos de alimentación, energía y glucosa paso a paso"
                )}
              </h1>

              <p className="mt-4 text-base sm:text-lg text-[#34495b] font-medium leading-relaxed max-w-2xl mx-auto lg:mx-0">
                {educationalLandingCopy(
                  landingConfig.heroDescription,
                  "Para adultos que quieren ordenar sus hábitos metabólicos con acciones semanales claras, sin dietas extremas ni promesas médicas irreales."
                )}
              </p>

              <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => startRoute("hero")}
                  className="min-h-[52px] rounded-xl bg-[#3a6447] px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-[#3a6447]/20 hover:bg-[#2f6b5d] transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>{user ? "Ir a mi panel" : "Empezar gratis"}</span>
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>

                <a
                  href="#planes"
                  className="min-h-[52px] rounded-xl border-2 border-[#17324d]/20 bg-white px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-[#17324d] hover:border-[#17324d] transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>Ver planes</span>
                </a>
              </div>

              <p className="mt-3 text-xs font-semibold text-[#4b5f70]">
                {promoActive
                  ? `Acceso inicial a ${basicPlan?.displayName || "Plus"} sin costo durante ${promoMonthsText}. Sin tarjeta.`
                  : "Comienza con tu Ruta Nutrity en el plan Inicio gratuito. Sin tarjeta."}
              </p>
            </div>

            {/* Bio visual spokesperson */}
            <div className="lg:col-span-5 order-1 lg:order-2 flex justify-center">
              <div className="relative w-full max-w-[240px] sm:max-w-[300px] lg:max-w-[360px] rounded-3xl bg-gradient-to-br from-[#17324d] via-[#1b3b36] to-[#3a6447] p-3 pb-0 shadow-2xl border border-[#17324d]/15 overflow-hidden">
                <div className="flex items-center justify-between px-2 pt-1 pb-2 text-[11px] font-bold text-[#e6d3a8]">
                  <span>@biovital.360</span>
                  <span className="rounded-full bg-[#ffcc00] px-2.5 py-0.5 text-[10px] text-[#17324d]">
                    Tu guía
                  </span>
                </div>
                <Image
                  src="/freddy.png"
                  alt="Bio, vocero de BioVital.360 y Nutrity Global"
                  width={360}
                  height={420}
                  priority
                  sizes="(max-width: 640px) 220px, (max-width: 1024px) 280px, 340px"
                  className="w-full h-auto object-cover object-top rounded-t-2xl"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. CÓMO FUNCIONA EN 3 PASOS */}
        <section id="como-funciona" className="scroll-mt-24 py-16 md:py-24 px-4 sm:px-6 bg-white">
          <div className="max-w-6xl mx-auto">
            <RevealOnScroll className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#3a6447] mb-3">
                Cómo funciona
              </p>
              <h2 className="text-3xl md:text-5xl font-serif font-bold text-[#17324d] tracking-tight mb-4">
                Tres pasos para pasar del video a tu rutina diaria
              </h2>
              <p className="text-sm md:text-base text-[#4b5f70] leading-relaxed">
                Sin hojas sueltas ni listas interminables: todo tu avance en un solo lugar.
              </p>
            </RevealOnScroll>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {HOW_IT_WORKS_STEPS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <RevealOnScroll key={item.step} delayMs={idx * 70}>
                    <article className="h-full rounded-3xl border border-[#d7e0e7] bg-[#fbf8f1] p-6 sm:p-7 flex flex-col">
                      <div className="flex items-center justify-between mb-5">
                        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3a6447] text-white">
                          <Icon className="w-6 h-6" aria-hidden="true" />
                        </span>
                        <span className="text-xs font-bold tracking-widest text-[#3a6447]">
                          PASO {item.step}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-[#17324d] mb-2">{item.title}</h3>
                      <p className="text-sm text-[#4b5f70] leading-relaxed">{item.description}</p>
                    </article>
                  </RevealOnScroll>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. PRUEBA VISUAL DEL PRODUCTO */}
        <ProductPreviewSection />

        {/* 4. RUTA NUTRITY 12 SEMANAS */}
        <RouteTimelineSection />

        {/* 5. PLANES (#planes, dinámico desde PlanConfig) */}
        <PlansSection plans={publicPlans} isAuthenticated={Boolean(user)} />

        {/* 6. PREGUNTAS FRECUENTES */}
        <FaqSection basicPlan={basicPlan} />

        {/* 7. ARTÍCULOS RECIENTES DEL BLOG (con fallback digno, nunca carga infinita) */}
        <section
          id="articulos-recientes"
          className="py-16 md:py-24 px-4 sm:px-6 bg-white border-t border-[#d7e0e7]"
        >
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#3a6447] mb-2">
                  Lecturas de apoyo
                </p>
                <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#17324d]">
                  Artículos recientes
                </h2>
              </div>
              <Link
                href="/blog"
                className="min-h-[44px] inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#3a6447] hover:text-[#2f6fed] transition-colors"
              >
                <span>Ver todo el blog</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            {postsStatus === "loading" ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6" aria-busy="true">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-64 rounded-3xl border border-[#d7e0e7] bg-[#fbf8f1] animate-pulse motion-reduce:animate-none"
                  />
                ))}
              </div>
            ) : recentPosts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {recentPosts.map((post) => (
                  <Link
                    href={`/blog/${post.slug}`}
                    key={post.id}
                    className="group flex flex-col rounded-3xl border border-[#d7e0e7] bg-[#fbf8f1] overflow-hidden hover:border-[#3a6447]/40 transition-colors"
                  >
                    {post.thumbnail ? (
                      <div className="h-44 overflow-hidden bg-[#17324d]/5">
                        <img
                          src={post.thumbnail}
                          alt={educationalLandingCopy(post.title, "Artículo educativo de Nutrity")}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 motion-reduce:transform-none"
                        />
                      </div>
                    ) : (
                      <div className="h-44 bg-emerald-50 flex items-center justify-center">
                        <Leaf className="w-10 h-10 text-[#3a6447]" aria-hidden="true" />
                      </div>
                    )}
                    <div className="p-6 flex flex-col flex-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#3a6447] mb-2">
                        {post.category}
                      </span>
                      <h3 className="font-serif font-bold text-lg text-[#17324d] mb-4 line-clamp-2 leading-snug">
                        {educationalLandingCopy(post.title, "Artículo educativo de Nutrity")}
                      </h3>
                      <div className="mt-auto flex items-center justify-between border-t border-[#d7e0e7] pt-3 text-xs font-semibold text-[#4b5f70]">
                        <span>
                          {new Date(post.createdAt).toLocaleDateString("es-ES", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#3a6447]" aria-hidden="true" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-[#d7e0e7] bg-[#fbf8f1] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-[#17324d]">
                    Explora nuestras guías educativas en el Blog
                  </h3>
                  <p className="text-sm text-[#4b5f70] mt-1">
                    Encuentra lecturas prácticas sobre alimentación, movimiento y descanso sostenible.
                  </p>
                </div>
                <Link
                  href="/blog"
                  className="min-h-[44px] shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#17324d] px-5 py-3 text-xs font-bold uppercase tracking-widest text-white hover:bg-[#2f6fed] transition-colors"
                >
                  <span>Ir al blog</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* 8. CTA FINAL */}
        <section className="py-16 md:py-20 px-4 sm:px-6 bg-[#17324d] text-white">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-serif font-bold mb-4">
              Empieza hoy con un paso realista
            </h2>
            <p className="text-sm sm:text-base text-[#e6d3a8] max-w-2xl mx-auto mb-7 leading-relaxed">
              {promoActive
                ? `Crea tu Ruta Nutrity gratis y aprovecha ${basicPlan?.displayName || "Plus"} sin costo por ${promoMonthsText}, sin tarjeta.`
                : "Crea tu Ruta Nutrity gratis y organiza tus primeros hábitos de la semana sin tarjeta."}
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => startRoute("final_cta")}
                className="min-h-[52px] rounded-xl bg-[#ffcc00] px-7 py-3.5 text-sm font-bold uppercase tracking-wider text-[#17324d] shadow-lg hover:bg-[#f0c000] transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>{user ? "Ir a mi panel" : "Empezar gratis"}</span>
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
              <Link
                href={appendUtmParams("/auth?mode=register")}
                className="min-h-[52px] rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-white hover:bg-white/15 transition-colors inline-flex items-center justify-center"
              >
                Crear cuenta
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer con Privacidad, Términos y Contacto */}
      <footer className="py-12 pb-28 md:pb-12 px-4 sm:px-6 bg-[#fbf8f1] border-t border-[#d7e0e7]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <BrandLogo compact className="h-9 w-9" />
              <div>
                <strong className="block text-sm text-[#17324d]">Nutrity Global</strong>
                <span className="text-[11px] font-bold tracking-widest uppercase text-[#3a6447]">
                  Conectado desde BioVital.360
                </span>
              </div>
            </div>
            <p className="text-xs text-[#4b5f70] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#3a6447] shrink-0" aria-hidden="true" />
              Educación y hábitos diarios. No sustituye atención médica ni diagnósticos clínicos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-bold tracking-wider uppercase text-[#17324d]">
            <a href="#planes" className="hover:text-[#2f6fed] transition-colors">
              Planes
            </a>
            <Link href="/blog" className="hover:text-[#2f6fed] transition-colors">
              Blog
            </Link>
            <Link href="/privacy" className="hover:text-[#2f6fed] transition-colors">
              Privacidad
            </Link>
            <Link href="/terms" className="hover:text-[#2f6fed] transition-colors">
              Términos
            </Link>
            <a
              href="mailto:admin@nutrity.global"
              className="inline-flex items-center gap-1.5 hover:text-[#2f6fed] transition-colors lowercase font-semibold"
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              admin@nutrity.global
            </a>
            <button
              type="button"
              onClick={onAuthClick}
              className="hover:text-[#2f6fed] transition-colors uppercase"
            >
              Acceso
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Thumb-Zone CTA (hidden when #planes or AnalyticsConsent banner is visible) */}
      {showStickyMobileCta && (
        <div
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#d7e0e7] bg-white/95 backdrop-blur-md px-4 pt-2.5 shadow-[0_-8px_24px_rgba(23,50,77,0.12)]"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#17324d] truncate">
                {promoActive ? `Plus gratis ${promoMonthsText}` : "Tu Ruta Nutrity"}
              </p>
              <p className="text-[11px] text-[#4b5f70] truncate">Sin tarjeta · Paso a paso</p>
            </div>
            <button
              type="button"
              onClick={() => startRoute("sticky_mobile")}
              className="min-h-[44px] shrink-0 rounded-xl bg-[#3a6447] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md hover:bg-[#2f6b5d] transition-colors inline-flex items-center gap-1.5"
            >
              <span>{user ? "Mi panel" : "Empezar gratis"}</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
