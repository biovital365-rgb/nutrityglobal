"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ChevronRight,
  Gift,
  Leaf,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { getPosts } from "@/actions/db-actions";
import { getPublicPlans } from "@/actions/plan-actions";
import type { Post } from "@/lib/types";
import { DEFAULT_PLAN_SEEDS, isPromoActive, type PublicPlan } from "@/lib/plan-config";
import { BrandLogo } from "@/components/BrandLogo";
import { PlansSection } from "@/components/PlansSection";
import { PainsSection } from "@/components/landing/PainsSection";
import { ProductPreviewSection } from "@/components/landing/ProductPreviewSection";
import { RouteTimelineSection } from "@/components/landing/RouteTimelineSection";
import { AcademyShowcaseSection } from "@/components/landing/AcademyShowcaseSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { RevealOnScroll } from "@/components/landing/LandingMotion";
import { ANALYTICS_CONSENT_KEY, trackEvent } from "@/lib/analytics";
import { appendUtmParams, captureUtmParams } from "@/lib/utm";

interface NutrityLandingProps {
  user?: { id?: string; email?: string } | null;
  onStart: () => void;
  onAuthClick: () => void;
}

const HOW_IT_WORKS_CARDS = [
  {
    step: "01",
    title: "Diagnóstico",
    description: "Cuatro preguntas breves sobre tus horarios, comidas y movimiento para ubicar tu punto de partida.",
    src: "/bio/07-como-funciona-diagnostico.png",
    alt: "Bio con lupa revisando una lista de diagnóstico de hábitos",
  },
  {
    step: "02",
    title: "Ruta semanal",
    description: "Recibe acciones pequeñas y claras cada semana, pensadas para tu ritmo real sin extremos.",
    src: "/bio/08-como-funciona-ruta.png",
    alt: "Bio señalando una ruta semanal paso a paso",
  },
  {
    step: "03",
    title: "Seguimiento",
    description: "Marca tus avances, registra mediciones reales y descarga resúmenes educativos en PDF.",
    src: "/bio/09-como-funciona-seguimiento.png",
    alt: "Bio con anillo de progreso y registro diario",
  },
];

function safeBlogTitle(value: unknown, fallback: string) {
  if (typeof value !== "string" || !value.trim()) return fallback;
  const trimmed = value.trim();
  const unsafeClaim =
    /(remisi[oó]n|revertir|curar?|diagn[oó]stic|tratamiento|control(?:ar)? (?:tu |la )?glucosa|estabilizar|prevenir enfermedades|salva vidas|garantiza)/i;
  return unsafeClaim.test(trimmed) ? fallback : trimmed;
}

export function NutrityLanding({ user, onStart, onAuthClick }: NutrityLandingProps) {
  const [recentPosts, setRecentPosts] = useState<Post[]>([]);
  const [postsStatus, setPostsStatus] = useState<"loading" | "ready" | "error">("loading");
  const [publicPlans, setPublicPlans] = useState<PublicPlan[]>(
    DEFAULT_PLAN_SEEDS.filter((p) => p.isVisible)
  );
  const [heroTheme, setHeroTheme] = useState<"light" | "dark">("light");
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

    const handleScroll = () => setIsScrolled(window.scrollY > 16);
    window.addEventListener("scroll", handleScroll, { passive: true });

    const plansNode = document.getElementById("planes");
    let plansObserver: IntersectionObserver | null = null;
    if (plansNode) {
      plansObserver = new IntersectionObserver(
        (entries) => setPlansInView(Boolean(entries[0]?.isIntersecting)),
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
    if (source === "sticky_mobile") trackEvent("sticky_cta_click", { source });
    else trackEvent("primary_cta_click", { source });
    onStart();
  };

  const basicPlan = publicPlans.find((plan) => plan.planKey === "BASIC") || null;
  const promoActive = basicPlan ? isPromoActive(basicPlan) : false;
  const promoMonthsText =
    basicPlan && basicPlan.freeMonths === 1 ? "1 mes" : `${basicPlan?.freeMonths ?? 0} meses`;
  const showStickyMobileCta = hasConsentChoice && !plansInView;
  const isDarkHero = heroTheme === "dark";

  return (
    <div className="flex flex-col min-h-screen w-full bg-[#f7fbfa] text-[#0c2735] overflow-x-hidden selection:bg-lime-300 selection:text-[#0c2735] font-sans">
      {/* Header Mobile-First + Theme Switch */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
          isDarkHero
            ? isScrolled
              ? "bg-[#0c2735]/95 backdrop-blur-md border-b border-teal-300/15 py-2.5"
              : "bg-[#0c2735]/85 backdrop-blur-sm py-3"
            : isScrolled
              ? "bg-white/95 backdrop-blur-md border-b border-teal-900/10 py-2.5 shadow-sm"
              : "bg-[#f7fbfa]/90 backdrop-blur-sm py-3"
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2">
          <Link href="/" aria-label="Inicio de Nutrity Global" className="shrink-0 flex items-center">
            <BrandLogo inverse={isDarkHero} className="h-8 w-auto sm:h-10" priority />
          </Link>

          <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-6">
            <a
              href="#como-funciona"
              className={`text-xs font-bold uppercase tracking-widest transition-colors ${
                isDarkHero ? "text-teal-100 hover:text-lime-300" : "text-teal-900 hover:text-teal-600"
              }`}
            >
              Cómo funciona
            </a>
            <a
              href="#ruta-12-semanas"
              className={`text-xs font-bold uppercase tracking-widest transition-colors ${
                isDarkHero ? "text-teal-100 hover:text-lime-300" : "text-teal-900 hover:text-teal-600"
              }`}
            >
              Ruta 12 semanas
            </a>
            <a
              href="#planes"
              className={`text-xs font-bold uppercase tracking-widest transition-colors ${
                isDarkHero ? "text-lime-300 hover:text-white" : "text-[#0c2735] hover:text-teal-600"
              }`}
            >
              Planes
            </a>
            <a
              href="#academia"
              className={`text-xs font-bold uppercase tracking-widest transition-colors ${
                isDarkHero ? "text-teal-100 hover:text-lime-300" : "text-teal-900 hover:text-teal-600"
              }`}
            >
              Academia
            </a>
            <Link
              href="/blog"
              className={`text-xs font-bold uppercase tracking-widest transition-colors ${
                isDarkHero ? "text-teal-100 hover:text-lime-300" : "text-teal-900 hover:text-teal-600"
              }`}
            >
              Blog
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setHeroTheme(isDarkHero ? "light" : "dark")}
              aria-label={isDarkHero ? "Ver hero en modo claro" : "Ver hero en modo oscuro"}
              title={isDarkHero ? "Cambiar hero a modo claro" : "Cambiar hero a modo oscuro"}
              className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl border px-3 text-[11px] font-bold transition-colors ${
                isDarkHero
                  ? "border-teal-300/25 bg-[#113446] text-lime-300 hover:bg-[#17435a]"
                  : "border-teal-900/15 bg-white text-teal-800 hover:bg-teal-50"
              }`}
            >
              {isDarkHero ? <Sun className="w-4 h-4 shrink-0" aria-hidden="true" /> : <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span className="hidden sm:inline">{isDarkHero ? "Hero claro" : "Hero oscuro"}</span>
            </button>
            <a
              href="#planes"
              className={`lg:hidden inline-flex min-h-[44px] items-center justify-center rounded-2xl border px-3 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                isDarkHero
                  ? "border-teal-300/30 bg-[#113446] text-white"
                  : "border-teal-900/15 bg-white text-[#0c2735]"
              }`}
            >
              Planes
            </a>
            <button
              type="button"
              onClick={onAuthClick}
              aria-label="Acceder a Nutrity Global"
              className={`min-h-[44px] rounded-2xl px-3.5 sm:px-5 text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-colors ${
                isDarkHero
                  ? "bg-lime-400 text-[#0c2735] hover:bg-lime-300"
                  : "bg-[#0c2735] text-white hover:bg-teal-700"
              }`}
            >
              {user ? "Mi panel" : "Acceso"}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 pt-20 sm:pt-24">
        {/* ACTO 1: HERO (Propuesta 3 fresca mobile-first, imagen 01 clara / 02 oscura) */}
        <section
          className={`relative px-4 sm:px-6 pt-6 pb-14 md:py-16 lg:py-20 overflow-hidden transition-colors duration-300 ${
            isDarkHero
              ? "bg-gradient-to-b from-[#0c2735] via-[#0f3142] to-[#0c2735] text-white"
              : "bg-gradient-to-b from-[#f7fbfa] via-[#edf7f4] to-[#f7fbfa] text-[#0c2735]"
          }`}
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full blur-3xl ${
              isDarkHero ? "bg-teal-400/20" : "bg-lime-300/30"
            }`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full blur-3xl ${
              isDarkHero ? "bg-emerald-400/15" : "bg-teal-300/25"
            }`}
          />

          <div className="max-w-6xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 text-center lg:text-left order-2 lg:order-1">
              {promoActive && (
                <div
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold mb-5 border ${
                    isDarkHero
                      ? "bg-lime-400/15 border-lime-300/35 text-lime-200"
                      : "bg-lime-200/70 border-lime-400/60 text-[#0c2735]"
                  }`}
                >
                  <Gift className="w-4 h-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span>Plus gratis por {promoMonthsText} · Sin tarjeta</span>
                </div>
              )}

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-display font-extrabold leading-[1.06] tracking-tight text-balance">
                Empieza hoy.{" "}
                <span className={isDarkHero ? "text-lime-300" : "text-teal-700"}>
                  Un paso realista a la vez.
                </span>
              </h1>

              <p
                className={`mt-4 text-base sm:text-lg font-medium leading-relaxed max-w-xl mx-auto lg:mx-0 ${
                  isDarkHero ? "text-teal-100/90" : "text-slate-600"
                }`}
              >
                Educación en hábitos, energía y glucosa para adultos que buscan orden y constancia, sin dietas extremas ni promesas irreales.
              </p>

              <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => startRoute("hero")}
                  className={`min-h-[54px] rounded-2xl px-7 py-3.5 text-sm font-extrabold uppercase tracking-wider shadow-lg transition-transform active:scale-[0.98] inline-flex items-center justify-center gap-2 ${
                    isDarkHero
                      ? "bg-lime-400 text-[#0c2735] hover:bg-lime-300 shadow-lime-400/20"
                      : "bg-teal-700 text-white hover:bg-teal-800 shadow-teal-700/20"
                  }`}
                >
                  <span>{user ? "Ir a mi panel" : "Empezar gratis"}</span>
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>

                <a
                  href="#planes"
                  className={`min-h-[54px] rounded-2xl border-2 px-6 py-3.5 text-sm font-bold uppercase tracking-wider transition-colors inline-flex items-center justify-center gap-2 ${
                    isDarkHero
                      ? "border-teal-300/35 bg-[#113446]/80 text-white hover:border-lime-300"
                      : "border-teal-900/15 bg-white text-[#0c2735] hover:border-teal-600"
                  }`}
                >
                  <span>Ver planes</span>
                </a>
              </div>

              {/* Mini beneficios */}
              <div className="mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
                {["Ruta 12 semanas", "Academia", "Comunidad"].map((chip) => (
                  <span
                    key={chip}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border ${
                      isDarkHero
                        ? "bg-white/5 border-teal-300/20 text-teal-100"
                        : "bg-white border-teal-900/10 text-teal-900"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                    {chip}
                  </span>
                ))}
              </div>
            </div>

            {/* Bio Kit Image 01 (claro, recorte focal Bio+teléfono) / 02 (oscuro, 16:9 completo) */}
            <div className="lg:col-span-6 order-1 lg:order-2 flex justify-center">
              <div className="relative w-full max-w-[390px] sm:max-w-[500px] lg:max-w-none">
                <div
                  className={`relative w-full overflow-hidden rounded-[32px] border shadow-2xl ${
                    isDarkHero
                      ? "aspect-video border-teal-300/30 shadow-teal-950/60 bg-[#0a212d]"
                      : "aspect-[5/4] sm:aspect-[4/3] border-teal-900/10 shadow-teal-900/15 bg-[#f7fbfa]"
                  }`}
                >
                  <Image
                    src={isDarkHero ? "/bio/02-hero-bio-oscuro.png" : "/bio/01-hero-bio-telefono.png"}
                    alt={
                      isDarkHero
                        ? "Bio y la app Nutrity sobre fondo oscuro con brillo teal"
                        : "Bio, vocero de Nutrity, junto a un teléfono con la app de hábitos"
                    }
                    width={960}
                    height={720}
                    priority
                    sizes="(max-width: 640px) 94vw, (max-width: 1024px) 520px, 600px"
                    className={`w-full h-full object-cover ${
                      isDarkHero ? "object-center" : "object-[88%_center]"
                    }`}
                  />
                </div>

                {/* Floating Badges over Hero Image */}
                {promoActive && (
                  <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-lime-300 px-3.5 py-1.5 text-xs font-extrabold text-[#0c2735] shadow-lg shadow-lime-500/25 border border-lime-400/70 absolute -top-3 left-4">
                    <Gift className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Plus gratis {promoMonthsText}</span>
                  </div>
                )}
                <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#0c2735] px-3.5 py-1.5 text-xs font-bold text-white shadow-lg shadow-teal-950/30 border border-teal-300/25 absolute -bottom-3 right-4">
                  <Sparkles className="w-3.5 h-3.5 text-lime-300 shrink-0" aria-hidden="true" />
                  <span>Ruta 12 semanas</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ACTO 2: DOLORES Y SOLUCIONES (03-06, oscuro azul petróleo) */}
        <PainsSection />

        {/* ACTO 3: CÓMO FUNCIONA (07-09, claro) */}
        <section id="como-funciona" className="scroll-mt-24 py-16 md:py-24 px-4 sm:px-6 bg-[#f7fbfa] text-[#0c2735]">
          <div className="max-w-6xl mx-auto">
            <RevealOnScroll className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
              <span className="inline-flex rounded-full bg-teal-100 border border-teal-200 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-teal-800 mb-4">
                Acto 3 · Cómo funciona
              </span>
              <h2 className="text-3xl md:text-5xl font-display font-bold text-[#0c2735] tracking-tight mb-4">
                Tres pasos claros para avanzar cada semana
              </h2>
              <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                De la inspiración en un video a una rutina sencilla en tu teléfono.
              </p>
            </RevealOnScroll>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {HOW_IT_WORKS_CARDS.map((card, idx) => (
                <RevealOnScroll key={card.src} delayMs={idx * 70}>
                  <article className="h-full rounded-[28px] bg-white border border-teal-900/10 overflow-hidden shadow-sm hover:shadow-xl hover:shadow-teal-900/8 transition-all flex flex-col">
                    <div className="w-full aspect-[16/10] overflow-hidden bg-[#edf7f4]">
                      <Image
                        src={card.src}
                        alt={card.alt}
                        width={640}
                        height={400}
                        loading="lazy"
                        sizes="(max-width: 768px) 94vw, 380px"
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <div className="p-5 sm:p-6 flex flex-col flex-1">
                      <span className="inline-flex self-start rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[10px] font-extrabold tracking-widest text-teal-800 mb-2">
                        PASO {card.step}
                      </span>
                      <h3 className="text-2xl font-bold text-[#0c2735] mb-1.5">{card.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{card.description}</p>
                    </div>
                  </article>
                </RevealOnScroll>
              ))}
            </div>
          </div>
        </section>

        {/* ACTO 4: PRODUCTO POR DENTRO (10-12, oscuro azul petróleo) */}
        <ProductPreviewSection />

        {/* ACTO 5: RUTA NUTRITY 12 SEMANAS (13, claro) */}
        <RouteTimelineSection />

        {/* ACTO 6: PLANES DESDE ADMIN (14-15 + PlansSection) */}
        <div className="bg-white pt-16 px-4 sm:px-6 border-t border-teal-900/10">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
            <RevealOnScroll>
              <div className="h-full rounded-[28px] bg-[#f4faf8] border border-teal-900/10 overflow-hidden shadow-sm flex flex-col">
                <div className="w-full aspect-video overflow-hidden bg-white">
                  <Image
                    src="/bio/14-planes-escalera.png"
                    alt="Bio junto a una escalera de cuatro niveles de planes"
                    width={768}
                    height={432}
                    loading="lazy"
                    sizes="(max-width: 768px) 94vw, 560px"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="p-6">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-teal-700">
                    Acto 6 · Escala a tu ritmo
                  </span>
                  <h3 className="text-2xl font-bold text-[#0c2735] mt-1">
                    Cuatro niveles transparentes
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    Todos los montos y beneficios se gestionan en vivo desde Admin, sin letras pequeñas.
                  </p>
                </div>
              </div>
            </RevealOnScroll>

            <RevealOnScroll delayMs={70}>
              <div className="h-full rounded-[28px] bg-[#0c2735] text-white border border-lime-400/30 overflow-hidden shadow-xl shadow-teal-950/20 flex flex-col">
                <div className="w-full aspect-video overflow-hidden bg-[#113446]">
                  <Image
                    src="/bio/15-plus-gratis.png"
                    alt="Bio celebrando con un regalo y confeti lima"
                    width={768}
                    height={432}
                    loading="lazy"
                    sizes="(max-width: 768px) 94vw, 560px"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="p-6">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-lime-300">
                    <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                    {promoActive ? "Promoción activa" : "Empieza sin costo"}
                  </span>
                  <h3 className="text-2xl font-bold text-white mt-1">
                    {promoActive
                      ? `Plus gratis por ${promoMonthsText}`
                      : "Plan Inicio gratuito"}
                  </h3>
                  <p className="text-sm text-teal-100/85 mt-1.5 leading-relaxed">
                    {promoActive
                      ? "Crea tu cuenta hoy sin tarjeta. Al finalizar el plazo pasas a Inicio sin cobros automáticos."
                      : "Explora tu Ruta Nutrity sin tarjeta y elige un plan superior solo cuando lo necesites."}
                  </p>
                </div>
              </div>
            </RevealOnScroll>
          </div>
        </div>
        <PlansSection plans={publicPlans} isAuthenticated={Boolean(user)} />

        {/* ACTO 7: ACADEMIA Y COMUNIDAD ESTILO SKOOL (16-18, oscuro azul petróleo) */}
        <AcademyShowcaseSection isAuthenticated={Boolean(user)} />

        {/* ACTO 8A: FAQ (19, claro) */}
        <FaqSection basicPlan={basicPlan} />

        {/* ACTO 8B: BLOG DE APOYO (fallback digno, nunca carga infinita) */}
        <section id="articulos-recientes" className="py-16 md:py-20 px-4 sm:px-6 bg-white border-t border-teal-900/10">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-teal-700 mb-2">
                  Lecturas de apoyo
                </p>
                <h2 className="text-2xl md:text-4xl font-display font-bold text-[#0c2735]">
                  Artículos recientes
                </h2>
              </div>
              <Link
                href="/blog"
                className="min-h-[44px] inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-teal-800 hover:text-teal-600 transition-colors"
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
                    className="h-56 rounded-3xl border border-teal-900/10 bg-[#f4faf8] animate-pulse motion-reduce:animate-none"
                  />
                ))}
              </div>
            ) : recentPosts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {recentPosts.map((post) => (
                  <Link
                    href={`/blog/${post.slug}`}
                    key={post.id}
                    className="group flex flex-col rounded-[28px] border border-teal-900/10 bg-[#f7fbfa] overflow-hidden hover:border-teal-500/40 transition-colors"
                  >
                    {post.thumbnail ? (
                      <div className="h-44 overflow-hidden bg-teal-900/5">
                        <img
                          src={post.thumbnail}
                          alt={safeBlogTitle(post.title, "Artículo educativo de Nutrity")}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 motion-reduce:transform-none"
                        />
                      </div>
                    ) : (
                      <div className="h-44 bg-emerald-50 flex items-center justify-center">
                        <Leaf className="w-10 h-10 text-teal-700" aria-hidden="true" />
                      </div>
                    )}
                    <div className="p-6 flex flex-col flex-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-teal-700 mb-2">
                        {post.category}
                      </span>
                      <h3 className="font-display font-bold text-lg text-[#0c2735] mb-4 line-clamp-2 leading-snug">
                        {safeBlogTitle(post.title, "Artículo educativo de Nutrity")}
                      </h3>
                      <div className="mt-auto flex items-center justify-between border-t border-teal-900/10 pt-3 text-xs font-semibold text-slate-600">
                        <span>
                          {new Date(post.createdAt).toLocaleDateString("es-ES", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                        <ArrowRight className="w-4 h-4 text-teal-700" aria-hidden="true" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-[28px] border border-teal-900/10 bg-[#f7fbfa] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-[#0c2735]">
                    Explora nuestras guías educativas en el Blog
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Lecturas claras sobre alimentación, movimiento y descanso sostenible.
                  </p>
                </div>
                <Link
                  href="/blog"
                  className="min-h-[44px] shrink-0 inline-flex items-center gap-2 rounded-2xl bg-[#0c2735] px-5 py-3 text-xs font-bold uppercase tracking-widest text-white hover:bg-teal-700 transition-colors"
                >
                  <span>Ir al blog</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* ACTO 8C: CTA FINAL (20, oscuro azul petróleo) */}
        <section className="py-16 md:py-24 px-4 sm:px-6 bg-[#0c2735] text-white relative overflow-hidden">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <RevealOnScroll className="lg:col-span-7 text-center lg:text-left">
              <span className="inline-flex rounded-full bg-lime-400/15 border border-lime-300/30 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-lime-300 mb-4">
                Tu siguiente paso
              </span>
              <h2 className="text-3xl sm:text-5xl font-display font-bold leading-tight mb-4">
                Da el primer paso hoy, sin presión
              </h2>
              <p className="text-sm sm:text-base text-teal-100/85 max-w-xl mx-auto lg:mx-0 mb-7 leading-relaxed">
                {promoActive
                  ? `Crea tu cuenta gratis y activa ${basicPlan?.displayName || "Plus"} sin costo por ${promoMonthsText}, sin tarjeta.`
                  : "Crea tu Ruta Nutrity gratis y empieza con acciones sencillas esta semana."}
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => startRoute("final_cta")}
                  className="min-h-[54px] rounded-2xl bg-lime-400 px-7 py-3.5 text-sm font-extrabold uppercase tracking-wider text-[#0c2735] hover:bg-lime-300 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>{user ? "Ir a mi panel" : "Empezar gratis"}</span>
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
                <Link
                  href={appendUtmParams("/auth?mode=register")}
                  className="min-h-[54px] rounded-2xl border border-teal-300/30 bg-[#113446] px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-white hover:border-lime-300 transition-colors inline-flex items-center justify-center"
                >
                  Crear cuenta
                </Link>
              </div>
            </RevealOnScroll>

            <RevealOnScroll delayMs={80} className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-lg rounded-[32px] overflow-hidden bg-[#0a212d] border border-teal-300/25 shadow-2xl shadow-black/40 aspect-[16/9]">
                <Image
                  src="/bio/20-cta-final.png"
                  alt="Bio invitando a dar el primer paso hacia una puerta luminosa"
                  width={768}
                  height={432}
                  loading="lazy"
                  sizes="(max-width: 1024px) 94vw, 480px"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </RevealOnScroll>
          </div>
        </section>
      </main>

      {/* Footer legal */}
      <footer className="py-12 pb-28 md:pb-12 px-4 sm:px-6 bg-[#f7fbfa] border-t border-teal-900/10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <BrandLogo compact className="h-9 w-9" />
              <div>
                <strong className="block text-sm text-[#0c2735]">Nutrity Global</strong>
                <span className="text-[11px] font-bold tracking-widest uppercase text-teal-700">
                  Conectado desde BioVital.360
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-600 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              Educación y hábitos diarios. No sustituye atención médica ni diagnósticos clínicos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-bold tracking-wider uppercase text-[#0c2735]">
            <a href="#planes" className="hover:text-teal-700 transition-colors">
              Planes
            </a>
            <a href="#academia" className="hover:text-teal-700 transition-colors">
              Academia
            </a>
            <Link href="/blog" className="hover:text-teal-700 transition-colors">
              Blog
            </Link>
            <Link href="/privacy" className="hover:text-teal-700 transition-colors">
              Privacidad
            </Link>
            <Link href="/terms" className="hover:text-teal-700 transition-colors">
              Términos
            </Link>
            <a
              href="mailto:admin@nutrity.global"
              className="inline-flex items-center gap-1.5 hover:text-teal-700 transition-colors lowercase font-semibold"
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              admin@nutrity.global
            </a>
            <button
              type="button"
              onClick={onAuthClick}
              className="hover:text-teal-700 transition-colors uppercase"
            >
              Acceso
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky CTA (hidden when #planes or AnalyticsConsent banner is visible) */}
      {showStickyMobileCta && (
        <div
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-teal-900/10 bg-white/95 backdrop-blur-md px-4 pt-2.5 shadow-[0_-8px_24px_rgba(12,39,53,0.12)]"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0c2735] truncate">
                {promoActive ? `Plus gratis ${promoMonthsText}` : "Tu Ruta Nutrity"}
              </p>
              <p className="text-[11px] text-slate-600 truncate">Sin tarjeta · Paso a paso</p>
            </div>
            <button
              type="button"
              onClick={() => startRoute("sticky_mobile")}
              className="min-h-[44px] shrink-0 rounded-2xl bg-teal-700 px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-md hover:bg-teal-800 transition-colors inline-flex items-center gap-1.5"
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
