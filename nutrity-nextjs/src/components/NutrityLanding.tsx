"use client";
import { motion } from "motion/react";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
    Activity,
    Shield,
    ChevronRight,
    Leaf,
    Heart,
    Brain,
    Moon,
    Flame,
    ArrowRight,
    CheckCircle2,
    ArrowDown,
    Droplets,
    Dumbbell,
    Salad,
    Clock,
    Scale,
    Apple,
    Loader2
} from "lucide-react";
import { getPosts, getLandingConfig } from "@/actions/db-actions";
import { getPublicPlans } from "@/actions/plan-actions";
import { DEFAULT_PLAN_SEEDS, isPromoActive, type PublicPlan } from "@/lib/plan-config";
import { PlansSection } from "@/components/PlansSection";
import type { Post } from "@/lib/types";
import { BrandLogo } from "@/components/BrandLogo";
import { trackEvent } from "@/lib/analytics";

interface NutrityLandingProps {
    user?: any;
    onStart: () => void;
    onAuthClick: () => void;
}

function educationalLandingCopy(value: unknown, fallback: string) {
    if (typeof value !== "string" || !value.trim()) return fallback;
    const normalized = value.trim();
    const unsafeClaim = /(remisi[oó]n|revertir|curar?|diagn[oó]stic|tratamiento|control(?:ar)? (?:tu |la )?glucosa|estabilizar|prevenir enfermedades|salva vidas|grasa hep[aá]tica|resistencia a la insulina|garantiza|resultados cl[ií]nicos)/i;
    const bareConditionLabel = /^de la diabetes tipo 2$/i;
    if (unsafeClaim.test(normalized) || bareConditionLabel.test(normalized)) return fallback;
    return normalized;
}

export function NutrityLanding({ user, onStart, onAuthClick }: NutrityLandingProps) {
    const [recentPosts, setRecentPosts] = useState<Post[]>([]);
    const [landingConfig, setLandingConfig] = useState<any>(null);
    const [publicPlans, setPublicPlans] = useState<PublicPlan[]>(DEFAULT_PLAN_SEEDS);
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const loadingFallback = window.setTimeout(() => {
            setLandingConfig((current: unknown) => current ?? {});
        }, 4000);

        getPosts(undefined, true).then(posts => {
            setRecentPosts(posts.slice(0, 3));
        }).catch(err => console.error("Error fetching posts:", err));

        getPublicPlans().then(plans => {
            if (Array.isArray(plans) && plans.length > 0) setPublicPlans(plans);
        }).catch(err => console.error("Error fetching public plans:", err));

        const urlParams = new URLSearchParams(window.location.search);
        let ref = urlParams.get("ref");
        if (!ref && typeof window !== "undefined") {
            ref = localStorage.getItem("invitation_org_id");
        }

        getLandingConfig(ref || undefined).then(config => {
            window.clearTimeout(loadingFallback);
            if (config) setLandingConfig(config);
            else setLandingConfig({}); // Default empty config to stop loading state
        }).catch(err => {
            window.clearTimeout(loadingFallback);
            console.error("Error fetching landing config:", err);
            setLandingConfig({});
        });

        const handleScroll = () => {
            setIsScrolled(window.scrollY > 20);
        };
        window.addEventListener("scroll", handleScroll);
        return () => {
            window.clearTimeout(loadingFallback);
            window.removeEventListener("scroll", handleScroll);
        };
    }, []);

    if (!landingConfig) {
        return (
            <div className="nutrity-loading-state" role="status" aria-live="polite">
                <BrandLogo className="h-14 w-auto" priority />
                <Loader2 className="h-7 w-7 animate-spin text-nutrity-route-blue" aria-hidden="true" />
                <p className="text-sm font-semibold">Preparando tu experiencia Nutrity…</p>
            </div>
        );
    }

    const startRoute = (source: string) => {
        trackEvent("primary_cta_click", { source });
        onStart();
    };

    const dynamicStyles = {
        '--landing-primary': '#17324d',
        '--landing-accent': '#ffcc00',
        '--landing-route-blue': '#2f6fed',
        '--landing-secondary': '#3a6447',
        '--landing-bg': '#fbf8f1'
    } as React.CSSProperties;

    const basicPromoPlan = publicPlans.find((plan) => plan.planKey === 'BASIC' && isPromoActive(plan));

    return (
        <div style={dynamicStyles} className="flex flex-col min-h-screen w-full bg-[var(--landing-bg)] text-[#2d3748] overflow-x-hidden selection:bg-[var(--landing-accent)] selection:text-white font-sans">
            {/* Sticky Navigation */}
            <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "backdrop-blur-xl bg-[var(--landing-bg)]/90 border-b border-[var(--landing-accent)]/20 py-3 shadow-lg" : "bg-transparent py-5"}`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
                    <div className="brand-lockup-surface shrink-0">
                        <BrandLogo className="h-8 w-auto sm:h-10 md:h-11" priority />
                    </div>
                    <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-7 bg-white/88 backdrop-blur-md px-8 py-2.5 rounded-full border border-white/80 shadow-sm">
                        <a href="#doble-ciclo" className="text-xs font-bold uppercase tracking-widest text-[var(--landing-secondary)] hover:text-[var(--landing-route-blue)] transition-colors">Cómo funciona</a>
                        <a href="#alimentacion" className="text-xs font-bold uppercase tracking-widest text-[var(--landing-secondary)] hover:text-[var(--landing-route-blue)] transition-colors">Alimentación</a>
                        <a href="#movimiento" className="text-xs font-bold uppercase tracking-widest text-[var(--landing-secondary)] hover:text-[var(--landing-route-blue)] transition-colors">Movimiento</a>
                        <a href="#estrategias" className="text-xs font-bold uppercase tracking-widest text-[var(--landing-secondary)] hover:text-[var(--landing-route-blue)] transition-colors">Estrategias</a>
                        <a href="#planes" className="text-xs font-bold uppercase tracking-widest text-[var(--landing-secondary)] hover:text-[var(--landing-route-blue)] transition-colors">Planes</a>
                        <Link href="/blog" className="text-xs font-bold uppercase tracking-widest text-[var(--landing-secondary)] hover:text-[var(--landing-route-blue)] transition-colors">Blog</Link>
                    </nav>
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <a
                            href="#planes"
                            className="px-3 sm:px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-widest text-[var(--landing-primary)] bg-white/90 border border-[var(--landing-primary)]/15 hover:bg-white hover:text-[var(--landing-route-blue)] transition-colors shadow-sm"
                        >
                            Planes
                        </a>
                        <button
                            onClick={onAuthClick}
                            aria-label="Acceder a Nutrity Global"
                            className="bg-[var(--landing-primary)] text-white px-4 sm:px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest shadow-lg hover:bg-[var(--landing-route-blue)] transition-all active:scale-95 border border-[var(--landing-primary)]"
                        >
                            Acceso
                        </button>
                    </div>
                </div>
            </header>

            <main>
                {/* Hero Section */}
                <section className="relative min-h-screen pt-32 pb-20 px-6 flex items-center justify-center overflow-hidden text-center">
                    <div className="absolute inset-0 z-0">
                        <img 
                            src={landingConfig.heroImage || "/landing-img-5.jpg"} 
                            alt="Hero Image" 
                            className="w-full h-full object-cover object-top"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[var(--landing-bg)] via-white/48 to-[#17324d]/20"></div>
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.78),rgba(255,255,255,0.08)_68%)]"></div>
                    </div>

                    <div className="max-w-4xl mx-auto w-full relative z-10">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 1 }}
                            className="flex flex-col items-center justify-center rounded-[2rem] border border-white/70 bg-white/[0.78] px-5 py-8 shadow-2xl shadow-[#17324d]/10 backdrop-blur-[3px] sm:px-10 md:py-12"
                        >
                            <div className="inline-flex items-center gap-3 mb-6">
                                <span className="w-8 h-[1px] bg-[var(--landing-accent)]"></span>
                                <span className="text-[10px] md:text-xs font-bold text-[var(--landing-secondary)] uppercase tracking-[0.3em]">Educación y hábitos, paso a paso</span>
                                <span className="w-8 h-[1px] bg-[var(--landing-accent)]"></span>
                            </div>

                            <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold leading-[1.02] tracking-tight mb-4 text-[var(--landing-primary)] whitespace-pre-line text-balance">
                                {educationalLandingCopy(landingConfig?.heroTitle, "Convierte información en hábitos posibles")}
                            </h1>
                            
                            <h2 className="text-sm md:text-lg font-bold tracking-widest text-[var(--landing-secondary)] mb-8 uppercase bg-[var(--landing-secondary)]/5 inline-block px-4 py-2 border-l-4 border-r-4 border-[var(--landing-secondary)]">
                                {educationalLandingCopy(landingConfig?.heroSubtitle, "Tu Ruta Nutrity, paso a paso")}
                            </h2>

                            <p className="text-base md:text-lg text-[#34495b] font-medium leading-relaxed mb-8 max-w-2xl mx-auto text-balance">
                                {educationalLandingCopy(landingConfig?.heroDescription, "Educación, registro y acciones semanales para organizar tu bienestar con claridad.")}
                            </p>

                            {basicPromoPlan && (
                                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-300 bg-emerald-50 px-4 py-1.5 text-xs font-bold text-[#1e5233] shadow-sm">
                                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#3a6447]" aria-hidden="true" />
                                    <span>
                                        {basicPromoPlan.displayName} gratis por {basicPromoPlan.freeMonths === 1 ? '1 mes' : `${basicPromoPlan.freeMonths} meses`} · sin tarjeta
                                    </span>
                                </div>
                            )}

                            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
                                <button
                                    onClick={() => startRoute("hero")}
                                    className="w-full sm:w-auto bg-[var(--landing-accent)] text-[var(--landing-primary)] px-8 py-4 rounded-xl font-bold text-sm uppercase tracking-widest flex items-center justify-center gap-3 shadow-2xl shadow-[var(--landing-accent)]/20 hover:-translate-y-0.5 transition-all border border-[#d5aa00]"
                                >
                                    {educationalLandingCopy(landingConfig?.ctaText, "Crear mi Ruta Nutrity")}
                                    <ChevronRight className="w-5 h-5" />
                                </button>
                                <a
                                    href="#planes"
                                    className="w-full sm:w-auto bg-white text-[var(--landing-primary)] px-7 py-4 rounded-xl font-bold text-sm uppercase tracking-widest flex items-center justify-center gap-2 border border-[var(--landing-primary)]/20 hover:border-[var(--landing-route-blue)] hover:text-[var(--landing-route-blue)] transition-all shadow-sm"
                                >
                                    Ver planes
                                </a>
                            </div>
                        </motion.div>
                    </div>
                </section>

                {/* Doble Ciclo Infographic */}
                <section id="doble-ciclo" className="py-24 bg-[var(--landing-primary)] text-[var(--landing-bg)] relative border-t border-[var(--landing-accent)]/20 overflow-hidden">
                    <div className="max-w-5xl mx-auto px-6 relative z-10">
                        <div className="text-center mb-12">
                            <h2 className="text-[10px] md:text-xs font-bold text-[var(--landing-accent)] uppercase tracking-[0.3em] mb-4">Comprende tus hábitos</h2>
                            <h3 className="text-3xl md:text-5xl font-serif font-bold mb-6">Alimentación, actividad y energía</h3>
                            <p className="text-[#e6d3a8] text-sm md:text-base font-serif italic max-w-2xl mx-auto">
                                Una introducción educativa para preparar mejores preguntas y decisiones con tu profesional.
                            </p>
                        </div>
                        
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            className="flex justify-center"
                        >
                            <img 
                                src={landingConfig?.scienceImage || "/landing-img-1.jpg"}
                                alt="Educación sobre hábitos y energía"
                                className="w-full max-w-3xl rounded-3xl shadow-2xl border-4 border-[var(--landing-secondary)]"
                            />
                        </motion.div>
                    </div>
                </section>

                {/* Pilares de Alimentación */}
                <section id="alimentacion" className="py-24 bg-white relative">
                    <div className="max-w-5xl mx-auto px-6 text-center">
                        <div className="inline-flex items-center gap-3 mb-6 justify-center">
                            <span className="text-3xl font-serif text-[var(--landing-accent)]">01</span>
                            <div className="h-10 w-[2px] bg-[var(--landing-accent)]"></div>
                            <span className="text-[10px] md:text-xs font-bold text-[var(--landing-secondary)] uppercase tracking-[0.3em]">Alimentación cotidiana</span>
                        </div>
                        
                        <h2 className="text-3xl md:text-5xl font-serif font-bold text-[var(--landing-primary)] mb-6 leading-tight">
                            Comer <span className="italic text-[var(--landing-secondary)]">mejor</span>, no menos.
                        </h2>
                        <p className="text-sm md:text-base text-[#2d3748] mb-12 max-w-2xl mx-auto">
                            Aprende a combinar alimentos de una manera práctica, flexible y compatible con tu contexto.
                        </p>

                        <motion.div 
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            className="flex justify-center mb-12"
                        >
                            <img 
                                src={landingConfig?.missionImage || "/landing-img-2.jpg"}
                                alt="Alimentación cotidiana"
                                className="w-full max-w-2xl rounded-3xl shadow-xl"
                            />
                        </motion.div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                            {[
                                { title: "Proteínas", desc: "Saciedad", icon: Flame },
                                { title: "Grasas", desc: "Energía", icon: Droplets },
                                { title: "Fibra", desc: "Control", icon: Leaf },
                                { title: "Carbos", desc: "Calidad", icon: Apple }
                            ].map((item, i) => (
                                <div key={i} className="p-4 md:p-6 rounded-2xl border border-[var(--landing-accent)]/20 bg-[var(--landing-bg)] hover:shadow-md transition-shadow text-center">
                                    <item.icon className="w-6 h-6 md:w-8 md:h-8 text-[var(--landing-accent)] mx-auto mb-3" />
                                    <h4 className="font-serif font-bold text-[var(--landing-primary)] text-sm md:text-lg mb-1">{item.title}</h4>
                                    <p className="text-xs text-[#2d3748]">{item.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Movimiento cotidiano */}
                <section id="movimiento" className="py-24 bg-[var(--landing-bg)] relative border-t border-[var(--landing-accent)]/20">
                    <div className="max-w-5xl mx-auto px-6">
                        <div className="text-center mb-12">
                            <div className="inline-flex items-center gap-3 mb-6 justify-center">
                                <span className="text-3xl font-serif text-[var(--landing-accent)]">02</span>
                                <div className="h-10 w-[2px] bg-[var(--landing-accent)]"></div>
                                <span className="text-[10px] md:text-xs font-bold text-[var(--landing-secondary)] uppercase tracking-[0.3em]">El Cuerpo en Acción</span>
                            </div>
                            <h2 className="text-3xl md:text-5xl font-serif font-bold text-[var(--landing-primary)] mb-4">Movimiento que cabe en tu vida</h2>
                            <p className="text-sm md:text-base text-[#2d3748] max-w-2xl mx-auto">
                                Incorpora actividad gradual y segura de acuerdo con tu capacidad y las indicaciones de tu profesional.
                            </p>
                        </div>

                        <div className="grid lg:grid-cols-2 gap-12 items-center">
                            <motion.div 
                                initial={{ opacity: 0, x: -30 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                            >
                                <img 
                                    src={landingConfig?.habitsImage || "/landing-img-3.jpg"}
                                    alt="Persona incorporando movimiento a su rutina"
                                    className="w-full rounded-3xl shadow-xl"
                                />
                            </motion.div>
                            <div className="space-y-6">
                                {[
                                    { title: "Caminar", desc: "Empieza con recorridos breves que puedas repetir.", icon: Activity },
                                    { title: "Fuerza", desc: "Adapta ejercicios básicos a tu capacidad actual.", icon: Dumbbell },
                                    { title: "Actividad aeróbica", desc: "Elige una opción segura que disfrutes y puedas sostener.", icon: Heart }
                                ].map((item, i) => (
                                    <div key={i} className="flex items-center gap-4 bg-white p-5 rounded-2xl border border-[var(--landing-accent)]/10 shadow-sm">
                                        <div className="w-12 h-12 bg-[var(--landing-accent)]/10 rounded-full flex items-center justify-center shrink-0">
                                            <item.icon className="w-6 h-6 text-[var(--landing-accent)]" />
                                        </div>
                                        <div>
                                            <h4 className="font-serif font-bold text-lg text-[var(--landing-primary)]">{item.title}</h4>
                                            <p className="text-xs text-[#2d3748]">{item.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Estrategias */}
                <section id="estrategias" className="py-24 bg-white relative border-t border-[var(--landing-accent)]/20">
                    <div className="max-w-5xl mx-auto px-6 text-center">
                        <div className="mb-12">
                            <h2 className="text-3xl md:text-5xl font-serif font-bold text-[var(--landing-primary)] mb-4">Estrategias educativas para tu rutina</h2>
                            <p className="text-[#2d3748] text-sm md:text-base max-w-2xl mx-auto">
                                Aprende a comparar opciones de alimentación y hábitos para conversar decisiones relevantes con un profesional habilitado.
                            </p>
                        </div>

                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            className="flex justify-center mb-12"
                        >
                            <img 
                                src={landingConfig?.strategiesImage || "/landing-img-4.jpg"}
                                alt="Recursos educativos para organizar hábitos"
                                className="w-full max-w-3xl rounded-3xl shadow-xl border-4 border-white ring-1 ring-[var(--landing-accent)]/20"
                            />
                        </motion.div>

                        <button
                            onClick={onStart}
                            className="bg-[var(--landing-secondary)] text-[var(--landing-bg)] px-10 py-4 rounded-xl font-bold text-xs uppercase tracking-widest shadow-xl shadow-[var(--landing-secondary)]/20 hover:scale-105 transition-all inline-flex items-center gap-3"
                        >
                            Ingresar a la Academia <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </section>

                <PlansSection plans={publicPlans} isAuthenticated={Boolean(user)} />

                {/* Recent Blog Content */}
                <section className="py-24 bg-[var(--landing-primary)] text-[var(--landing-bg)] relative border-t-4 border-[var(--landing-accent)]">
                    <div className="max-w-7xl mx-auto px-6">
                        <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-6">
                            <div>
                                <h2 className="text-3xl md:text-5xl font-serif font-bold mb-4 text-white">Artículos recientes</h2>
                                <p className="text-white/80 font-medium">Ideas educativas para convertir información en acciones cotidianas.</p>
                            </div>
                            <Link href="/blog" className="text-[var(--landing-accent)] text-xs font-bold uppercase tracking-widest hover:text-white transition-colors flex items-center gap-2">
                                Ver todo el blog <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>

                        <div className="grid md:grid-cols-3 gap-8">
                            {recentPosts.length > 0 ? recentPosts.map((post) => (
                                <Link href={`/blog/${post.slug}`} key={post.id} className="group flex flex-col bg-[var(--landing-bg)] rounded-[2rem] overflow-hidden hover:scale-[1.02] transition-transform duration-300">
                                    {post.thumbnail ? (
                                        <div className="h-48 overflow-hidden relative">
                                            <img
                                                src={post.thumbnail}
                                                alt={educationalLandingCopy(post.title, "Imagen de artículo educativo de Nutrity")}
                                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                                            />
                                        </div>
                                    ) : (
                                        <div className="h-48 bg-[var(--landing-accent)]/20 flex items-center justify-center">
                                            <Leaf className="w-12 h-12 text-[var(--landing-accent)]" />
                                        </div>
                                    )}
                                    <div className="p-8 flex flex-col flex-1">
                                        <span className="text-[9px] font-bold uppercase tracking-widest text-[var(--landing-secondary)] mb-3">{post.category}</span>
                                        <h3 className="font-serif font-bold text-xl text-[var(--landing-primary)] mb-4 line-clamp-2 leading-tight">{educationalLandingCopy(post.title, "Artículo educativo de Nutrity")}</h3>
                                        <div className="mt-auto flex items-center justify-between border-t border-[var(--landing-accent)]/20 pt-4">
                                            <span className="text-[10px] font-bold text-[#2d3748] uppercase tracking-widest">
                                                {new Date(post.createdAt).toLocaleDateString("es-ES", { month: "short", day: "numeric" })}
                                            </span>
                                            <ArrowRight className="w-4 h-4 text-[var(--landing-accent)] group-hover:translate-x-1 transition-transform" />
                                        </div>
                                    </div>
                                </Link>
                            )) : (
                                <div className="col-span-full text-center py-12 text-white/50 italic font-serif">
                                    Cargando artículos recientes...
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            </main>

            <footer className="py-16 pb-28 px-6 bg-[var(--landing-bg)] border-t border-[var(--landing-accent)]/20">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="flex items-center gap-4">
                        <BrandLogo compact className="h-9 w-9" />
                        <div><strong className="block text-sm text-[var(--landing-primary)]">Nutrity Global</strong><span className="text-[10px] font-bold tracking-widest uppercase text-[var(--landing-secondary)]">Conectado desde BioVital.360</span></div>
                    </div>
                    <div className="flex flex-wrap justify-center gap-6 text-[10px] font-bold tracking-widest uppercase text-[#2d3748]">
                        <a href="#doble-ciclo" className="hover:text-[var(--landing-route-blue)] transition-colors">Cómo funciona</a>
                        <a href="#alimentacion" className="hover:text-[var(--landing-route-blue)] transition-colors">Alimentación</a>
                        <a href="#planes" className="hover:text-[var(--landing-route-blue)] transition-colors">Planes</a>
                        <Link href="/blog" className="hover:text-[var(--landing-route-blue)] transition-colors">Blog</Link>
                        <Link href="/privacy" className="hover:text-[var(--landing-route-blue)] transition-colors">Privacidad</Link>
                        <Link href="/terms" className="hover:text-[var(--landing-route-blue)] transition-colors">Términos</Link>
                        <button
                            onClick={onAuthClick}
                            className="hover:text-[var(--landing-route-blue)] transition-colors"
                        >
                            Acceso
                        </button>
                    </div>
                </div>
            </footer>
        </div>
    );
}
