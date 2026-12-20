"use client";
import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "motion/react";

const DashboardTabSkeleton = () => (
    <div role="status" aria-live="polite" className="animate-pulse bg-slate-50/50 h-[600px] w-full rounded-[32px] border border-slate-100 p-8 flex flex-col gap-3 items-center justify-center">
        <div className="h-8 w-8 rounded-full border-4 border-nutrity-border border-t-nutrity-route-blue animate-spin" aria-hidden="true" />
        <span className="text-nutrity-gray-text font-bold">Cargando sección…</span>
    </div>
);

const DashboardMenuTab = dynamic(() => import("./dashboard/tabs/DashboardMenuTab").then(mod => mod.DashboardMenuTab), { loading: () => <DashboardTabSkeleton /> });
const DashboardAcademyTab = dynamic(() => import("./dashboard/tabs/DashboardAcademyTab").then(mod => mod.DashboardAcademyTab), { loading: () => <DashboardTabSkeleton /> });
const DashboardProfileTab = dynamic(() => import("./dashboard/tabs/DashboardProfileTab").then(mod => mod.DashboardProfileTab), { loading: () => <DashboardTabSkeleton /> });
const DashboardCoachTab = dynamic(() => import("./dashboard/tabs/DashboardCoachTab").then(mod => mod.DashboardCoachTab), { loading: () => <DashboardTabSkeleton /> });
const DashboardClinicalTab = dynamic(() => import("./dashboard/tabs/DashboardClinicalTab").then(mod => mod.DashboardClinicalTab), { loading: () => <DashboardTabSkeleton /> });
const DashboardCatalogTab = dynamic(() => import("./dashboard/tabs/DashboardCatalogTab").then(mod => mod.DashboardCatalogTab), { loading: () => <DashboardTabSkeleton /> });
const DashboardMicronutrientsTab = dynamic(() => import("./dashboard/tabs/DashboardMicronutrientsTab").then(mod => mod.DashboardMicronutrientsTab), { loading: () => <DashboardTabSkeleton /> });
const DashboardGoalsTab = dynamic(() => import("./dashboard/tabs/DashboardGoalsTab").then(mod => mod.DashboardGoalsTab), { loading: () => <DashboardTabSkeleton /> });
const DashboardAgendaTab = dynamic(() => import("./dashboard/tabs/DashboardAgendaTab").then(mod => mod.DashboardAgendaTab), { loading: () => <DashboardTabSkeleton /> });

function publicPlanName(plan: unknown) {
    const key = typeof plan === "string" ? plan.toUpperCase() : "FREE";
    return ({ FREE: "Inicio", BASIC: "Plus", ADVANCED: "Ruta Nutrity 12 semanas", ELITE: "Profesional" } as Record<string, string>)[key] || "Inicio";
}

function measurementUnit(type: string) {
    return ({ Glucosa: "mg/dL", Peso: "kg", A1c: "%" } as Record<string, string>)[type] || "";
}

import { z } from "zod";
import { WeeklyMenuSchema } from "../lib/schemas";
import * as aiService from "@/actions/ai-actions";
import {
    Activity,
    Calendar,
    CheckCircle2,
    ChevronRight,
    TrendingDown,
    Zap,
    Heart,
    Brain,
    Download,
    Share2,
    Clock,
    Droplets,
    Send,
    ArrowUpRight,
    PlusCircle,
    X,
    Search,
    Info,
    ChefHat,
    ArrowLeft,
    Shield,
    ShieldAlert,
    Target,
    Leaf,
    LayoutDashboard,
    Utensils,
    ClipboardCheck,
    Stethoscope,
    FlaskConical,
    Users,
    Sparkles,
    BookOpen,
    GraduationCap,
    CreditCard,
    ArrowRight,
    Play,
    Coffee,
    Apple,
    LogOut,
    User,
    Trash2,
    Pencil,
    AlertTriangle,
    MessageCircle,
    Bookmark,
    Music,
    Crown,
    Lock,
    FileText,
    Home
} from "lucide-react";
import { PricingTable } from './PricingTable';
import { getPromoDaysRemaining } from '@/lib/plan-config';
import { BrandLogo } from './BrandLogo';
import { trackEventOnce } from '@/lib/analytics';
import { Course, Micronutrient } from "../lib/types";
import { FoodItem } from "../lib/types";
import { weeklyMenuData } from "../lib/menu-data";
import { useNutrityData } from '../hooks/useNutrityData';
import * as dbService from "@/actions/db-actions";
import { useDropzone } from "react-dropzone";
import { AdminPanel } from "./AdminPanel";
import { SuperadminPanel } from "./SuperadminPanel";
import { ThemeInjector } from "./ThemeInjector";
import { getDirectImageUrl } from '../lib/utils';
import { BioPlanSection } from './BioPlanSection';
import { LessonAssignment } from './LessonAssignment';
import { LessonQuiz } from './LessonQuiz';

interface NutrityDashboardProps {
    results: any; // This is the MetabolicPlan
    user: any;
    onViewDetail: (pillar: string) => void;
    onGeneratePDF: () => void;
    onRequireAuth: () => void;
    onLogout: () => void;
    isGeneratingPDF?: boolean;
    onMenuUpdate?: (menu: any) => void;
    userSubmissions?: any[];
    userQuizAttempts?: any[];
}

function hasCompleteProfile(profile: {
    name?: unknown;
    email?: unknown;
    phone?: unknown;
    address?: unknown;
    age?: unknown;
    occupation?: unknown;
    maritalStatus?: unknown;
}) {
    const text = (value: unknown) => typeof value === "string" ? value.trim() : String(value ?? "").trim();
    const age = Number(profile.age);
    return Boolean(
        text(profile.name) &&
        text(profile.email) &&
        /^\+?[0-9\s()-]{7,20}$/.test(text(profile.phone)) &&
        Number.isFinite(age) && age >= 1 && age <= 120 &&
        text(profile.address) &&
        text(profile.occupation) &&
        text(profile.maritalStatus)
    );
}

export function NutrityDashboard({ results, user, userSubmissions = [], userQuizAttempts = [], onViewDetail, onGeneratePDF, onRequireAuth, onLogout, isGeneratingPDF, onMenuUpdate }: NutrityDashboardProps) {
    const isCoachOrAdminInit = user?.profile?.role === 'ADMIN' || user?.profile?.role === 'COACH' || user?.profile?.plan === 'ELITE';
    const [activeTab, setActiveTab] = useState(() => {
        if (typeof window !== 'undefined') {
            const tabParam = new URLSearchParams(window.location.search).get('tab');
            if (tabParam === 'subscription') return 'subscription';
        }
        return isCoachOrAdminInit ? "organization" : "main";
    });
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const tabParam = new URLSearchParams(window.location.search).get('tab');
            if (tabParam === 'subscription') {
                setActiveTab('subscription');
            }
        }
    }, []);

    useEffect(() => {
        if (activeTab === "subscription") trackEventOnce("plan_viewed", { source: "dashboard" });
    }, [activeTab]);
    // Priority: diagnostic name → DB profile name → email prefix (never hardcode "Freddy")
    const firstName = (
        results?.name ||
        user?.profile?.name ||
        user?.user_metadata?.full_name ||
        (user?.email ? user.email.split('@')[0] : '')
    ).split(' ')[0] || 'Amig@';

    // Contexto Multi-tenant
    const organizationId = user?.profile?.organizationId;
    
    // Centralized Data Hook (SaaS Isolation)
    const { 
        measurements, 
        appointments, 
        isDataLoading, 
        saveMeasurement, 
        saveAppointment,
        updateAppointment,
        deleteAppointment 
    } = useNutrityData((user?.id || user?.uid), organizationId);

    const [chatMessages, setChatMessages] = useState<any[]>([]);
    const [inputMessage, setInputMessage] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (activeTab === "coach") {
            scrollToBottom();
        }
    }, [chatMessages, activeTab]);

    const [showApptModal, setShowApptModal] = useState(false);
    const [showMeasureModal, setShowMeasureModal] = useState(false);
    const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
    const [selectedMicro, setSelectedMicro] = useState<Micronutrient | null>(null);
    const [foodSearch, setFoodSearch] = useState("");
    const [microSearch, setMicroSearch] = useState("");
    const [selectedDay, setSelectedDay] = useState("lunes");


    // Form States
    const [newAppt, setNewAppt] = useState({ title: "", date: "", time: "", type: "Virtual" });
    const [newMeasure, setNewMeasure] = useState({
        type: "Glucosa",
        value: "",
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
    });
    const [editingApptId, setEditingApptId] = useState<string | null>(null);
    const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

    // Profile States
    const [profileForm, setProfileForm] = useState({
        name: user?.profile?.name || results?.name || "",
        email: user?.profile?.email || user?.email || "",
        phone: user?.profile?.phone || "",
        address: user?.profile?.address || "",
        age: user?.profile?.age || results?.age || "",
        occupation: user?.profile?.occupation || "",
        maritalStatus: user?.profile?.maritalStatus || "",
        socialMedia: user?.profile?.socialMedia || ""
    });

    // Sincronizar el formulario cuando el perfil del usuario cambia (al cargar de Supabase)
    useEffect(() => {
        if (user?.profile) {
            setProfileForm({
                name: user.profile.name || "",
                email: user.profile.email || user?.email || "",
                phone: user.profile.phone || "",
                address: user.profile.address || "",
                age: user.profile.age || "",
                occupation: user.profile.occupation || "",
                maritalStatus: user.profile.maritalStatus || "",
                socialMedia: user.profile.socialMedia || ""
            });
        }
    }, [user?.profile, user?.email]);
    const [isSavingProfile, setIsSavingProfile] = useState(false);
    const isPrivilegedProfile = user?.profile?.role === 'ADMIN' || user?.profile?.role === 'COACH';
    const isProfileComplete = isPrivilegedProfile || hasCompleteProfile(profileForm);

    useEffect(() => {
        if ((user?.id || user?.uid) && user?.profile && !isProfileComplete && activeTab !== 'profile' && !isPrivilegedProfile) {
            setActiveTab('profile');
        }
    }, [isProfileComplete, activeTab, user?.id, user?.uid, user?.profile, isPrivilegedProfile]);

    const [useSpecialDiet, setUseSpecialDiet] = useState(false);
    const [dynamicMenu, setDynamicMenu] = useState<any>(null);
    // ─── Menú Aprobado por Coach ─────────────────────────────────────────
    const [approvedMenuDays, setApprovedMenuDays] = useState<any[]>([]);
    const [menuStatus, setMenuStatus] = useState<'NONE' | 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED'>('NONE');
    const [isLoadingApprovedMenu, setIsLoadingApprovedMenu] = useState(false);
    
    // ─── Feedback Loop ─────────────────────────────────────────────────────────
    const [isRequestingChanges, setIsRequestingChanges] = useState(false);
    const [showChangeRequestModal, setShowChangeRequestModal] = useState(false);
    const [changeRequestNotes, setChangeRequestNotes] = useState("");

    const handleRequestChanges = async () => {
        if (!changeRequestNotes?.trim() || !(user?.id || user?.uid) || (approvedMenuDays?.length || 0) === 0) return;
        setIsRequestingChanges(true);
        try {
            // Utilizamos el weekStart del primer día aprobado (asumiendo que están agrupados por semana)
            const weekStart = approvedMenuDays[0]?.weekStart;
            if (!weekStart) throw new Error("No se pudo identificar la semana del menú");
            
            await dbService.requestMenuChanges(user?.id || user?.uid, weekStart, changeRequestNotes);
            setMenuStatus('CHANGES_REQUESTED');
            setShowChangeRequestModal(false);
            setChangeRequestNotes("");
            alert("Solicitud enviada con éxito. Tu Coach revisará los cambios pronto.");
        } catch (err) {
            console.error("Error solicitando cambios:", err);
            alert("Hubo un problema al solicitar los cambios. Intenta nuevamente.");
        } finally {
            setIsRequestingChanges(false);
        }
    };

    // --- EFECTOS DE SINCRONIZACIÓN ---
    useEffect(() => {
        if (dynamicMenu) {
            onMenuUpdate?.(dynamicMenu);
        }
    }, [dynamicMenu, onMenuUpdate]);
    const [isGeneratingMenu, setIsGeneratingMenu] = useState(false);

    const generateDynamicMenu = async () => {
        if (isGeneratingMenu) return;
        setIsGeneratingMenu(true);
        try {
            const validatedMenu = await aiService.generateAIWeeklyMenu(results, results.name || "Freddy");
            setDynamicMenu(validatedMenu);

            // Persistencia determinística
            if ((user?.id || user?.uid)) {
                const today = new Date().toISOString().split('T')[0];
                await dbService.saveDailyMenu({
                    userId: user?.id,
                    date: today,
                    menuData: validatedMenu
                });
            }
        } catch (err) {
            console.error("Dynamic menu generation failed:", err);
            setDynamicMenu(weeklyMenuData);
        } finally {
            setIsGeneratingMenu(false);
        }
    };

    const handleRegenerateMeal = async (day: string, slot: string) => {
        if (!dynamicMenu || !(user?.id || user?.uid) || isGeneratingMenu) return;
        
        const currentMeal = dynamicMenu[day][slot];
        // We set a temporary loading text
        const tempMenu = { ...dynamicMenu, [day]: { ...dynamicMenu[day], [slot]: "Preparando una nueva opción educativa..." } };
        setDynamicMenu(tempMenu);
        
        try {
            const newMeal = await aiService.regenerateMeal(results, day, slot, currentMeal);
            
            const updatedMenu = {
                ...dynamicMenu,
                [day]: {
                    ...dynamicMenu[day],
                    [slot]: newMeal
                }
            };
            
            setDynamicMenu(updatedMenu);
            
            // Persistencia
            const today = new Date().toISOString().split('T')[0];
            await dbService.saveDailyMenu({
                userId: user?.id,
                date: today,
                menuData: updatedMenu
            });
        } catch (err) {
            console.error("Meal regeneration failed:", err);
            setDynamicMenu(dynamicMenu); // Rollback
        }
    };

    // ─── Carga del Menú Personalizado (Aprobado por Coach) ─────────────────────
    useEffect(() => {
        const loadApprovedMenu = async () => {
            if (activeTab !== "menu" || !(user?.id || user?.uid) || isLoadingApprovedMenu) return;
            setIsLoadingApprovedMenu(true);
            try {
                // 1. Intentar obtener menú aprobado
                const approved = await dbService.getApprovedMenu(user?.id);
                if (approved.length > 0) {
                    const sortedApproved = [...approved].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
                    setApprovedMenuDays(sortedApproved);
                    setMenuStatus('APPROVED');
                    
                    const formattedMenu: any = {};
                    const dayNames = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
                    sortedApproved.forEach((record, index) => {
                        const dayName = dayNames[index] || dayNames[0];
                        formattedMenu[dayName] = {
                            breakfast: (record.menuData as any)?.breakfast || '',
                            lunch: (record.menuData as any)?.lunch || '',
                            dinner: (record.menuData as any)?.dinner || '',
                            snack: (record.menuData as any)?.snack || '',
                            metabolicGoal: record.metabolicGoal || ''
                        };
                    });
                    onMenuUpdate?.(formattedMenu);
                    
                    setIsLoadingApprovedMenu(false);
                    return;
                }
                // 2. Si no hay aprobado, verificar si hay pendiente
                const pending = await dbService.getPendingMenu(user?.id);
                if (pending.length > 0) {
                    // Podemos verificar si el status es CHANGES_REQUESTED
                    const firstPending = pending[0];
                    if (firstPending.status === 'CHANGES_REQUESTED') {
                        setMenuStatus('CHANGES_REQUESTED');
                    } else {
                        setMenuStatus('PENDING');
                    }
                } else {
                    setMenuStatus('NONE');
                }
            } catch (err) {
                console.error("Error loading approved menu:", err);
                setMenuStatus('NONE');
            } finally {
                setIsLoadingApprovedMenu(false);
            }
        };
        loadApprovedMenu();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab, (user?.id || user?.uid)]);

    useEffect(() => {
        // Redirigir a perfil SOLO si:
        // 1. No es ADMIN (los admins tienen libertad total)
        // 2. El perfil ya cargó pero está incompleto
        const isAdmin = user?.profile?.role === 'ADMIN';
        
        if ((user?.id || user?.uid) && user?.profile && !isProfileComplete && activeTab !== "profile" && !isAdmin) {
            setActiveTab("profile");
        }
    }, [isProfileComplete, activeTab, (user?.id || user?.uid), user?.profile]);

    const handleAutoControl = async () => {
        if (!(user?.id || user?.uid)) { onRequireAuth(); return; }
        
        const nextDate = new Date();
        nextDate.setDate(nextDate.getDate() + 15);
        const dateStr = nextDate.toISOString().split('T')[0];
        
        const appt = {
            title: "Control Metabólico Automático",
            date: dateStr,
            time: "09:00",
            type: "Virtual",
            status: "PROGRAMADA"
        };

        try {
            await saveAppointment(appt);
            
            // Mensaje de WhatsApp de seguimiento
            const message = `Hola Nutrity Global, he programado mi próximo control metabólico para el día ${dateStr} a las 09:00 AM. Quedo atento a la confirmación.`;
            const phone = "51900000000"; // Placeholder - En producción esto debería venir del admin de la org
            window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank");
            
            alert(`✅ Próximo control programado para el ${dateStr}.\n\nSe ha enviado un mensaje de seguimiento por WhatsApp. Si necesitas cambiar la fecha, puedes hacerlo desde la pestaña de Agenda.`);
        } catch (err) {
            console.error("Error al programar cita automática:", err);
            alert("No se pudo programar el control automáticamente.");
        }
    };

    const handlePlanNutricional = () => {
        setUseSpecialDiet(true);
        setActiveTab("menu");
    };

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        // Allow save even if profile.id is not yet set (new users synced on load)
        const uid = user?.id || user?.uid;
        if (!uid) return;
        setIsSavingProfile(true);
        try {
            const updated = await dbService.updateUserProfile(uid, profileForm);
            // Reflect the saved profile back into local user state
            if (!updated) throw new Error("Profile update returned no data");
            setNotification({ type: 'success', message: '¡Perfil actualizado correctamente!' });
            setTimeout(() => setNotification(null), 3500);
            if (activeTab === "profile") setActiveTab("main");
        } catch (err) {
            console.error("Error saving profile", err);
            setNotification({ type: 'error', message: 'Error al guardar el perfil. Verifica tu conexión.' });
            setTimeout(() => setNotification(null), 4000);
        } finally {
            setIsSavingProfile(false);
        }
    };

    // Supabase States
    const [foods, setFoods] = useState<FoodItem[]>([]);
    const [micros, setMicros] = useState<Micronutrient[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [activeLesson, setActiveLesson] = useState<any>(null);
    const [lessonProgress, setLessonProgress] = useState<Record<string, boolean>>({});
    const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
    const [isLoadingData, setIsLoadingData] = useState(true);
    const [landingConfig, setLandingConfig] = useState<any>(null);

    useEffect(() => {
        const loadSupabaseData = async () => {
            try {
                // Inyectamos organizationId para filtrado multi-tenant y cargamos la config de la landing
                const [foodData, microData, courseData, landingData] = await Promise.all([
                    dbService.getFoods(),
                    dbService.getMicronutrients(),
                    dbService.getCourses(organizationId),
                    dbService.getLandingConfig(organizationId)
                ]);
                setFoods(foodData);
                setMicros(microData);
                setCourses(courseData);
                setLandingConfig(landingData);

                if ((user?.id || user?.uid)) {
                    const progressMap = await dbService.getLessonsProgress(user?.id);
                    setLessonProgress(progressMap);
                }
            } catch (err) {
                console.error("Error loading Supabase data:", err);
                setFoods([]);
                setMicros([]);
            } finally {
                setIsLoadingData(false);
            }
        };
        loadSupabaseData();
    }, [user?.id, organizationId]);

    // Refetch catalog data when returning to foods or micronutrients tabs
    // This ensures any changes made in the Admin Panel are reflected immediately
    useEffect(() => {
        if (activeTab === "foods" || activeTab === "micronutrients") {
            const refreshCatalog = async () => {
                try {
                    const [foodData, microData] = await Promise.all([
                        dbService.getFoods(),
                        dbService.getMicronutrients()
                    ]);
                    if (foodData.length > 0) setFoods(foodData);
                    if (microData.length > 0) setMicros(microData);
                } catch (err) {
                    console.error("Error refreshing catalog data:", err);
                }
            };
            refreshCatalog();
        }
    }, [activeTab, organizationId]);

    useEffect(() => {
        setChatMessages([
            {
                role: 'ai',
                text: `¡Hola ${firstName}! Soy el acompañante educativo de Nutrity. \n\nPuedo ayudarte a comprender tu ruta de **${results?.phase || 'hábitos'}** y a elegir una acción pequeña para hoy. La información que registras no constituye un diagnóstico. ¿Quieres revisar tu siguiente acción o preparar una pregunta para tu profesional?`
            }
        ]);
    }, [results?.name, results?.phase]);

    // Las mediciones y citas ahora se cargan automáticamente vía useNutrityData

    const handleAddAppointment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!(user?.id || user?.uid)) { setShowApptModal(false); onRequireAuth(); return; }

        if (!newAppt.title || !newAppt.date || !newAppt.time) {
            alert("Por favor completa todos los campos.");
            return;
        }

        // Optimistic close
        setShowApptModal(false);

        try {
            if (editingApptId) {
                await updateAppointment(editingApptId, {
                    title: newAppt.title,
                    date: newAppt.date,
                    time: newAppt.time,
                    type: newAppt.type
                });
                alert("✅ Cita actualizada.");
            } else {
                await saveAppointment({
                    title: newAppt.title,
                    date: newAppt.date,
                    time: newAppt.time,
                    type: newAppt.type
                });
            }
            setNewAppt({ title: "", date: "", time: "", type: "Virtual" });
            setEditingApptId(null);
        } catch (err) {
            console.error("Error saving appointment:", err);
            alert("Error al procesar la cita.");
        }
    };

    const handleDeleteAppointment = async (id: string) => {
        if (!confirm("¿Estás seguro de que deseas eliminar esta cita?")) return;
        try {
            await deleteAppointment(id);
        } catch (err) {
            console.error("Error deleting appointment:", err);
            alert("No se pudo eliminar la cita.");
        }
    };

    const startEditAppointment = (appt: any) => {
        setNewAppt({
            title: appt.title,
            date: appt.date,
            time: appt.time || "",
            type: appt.type || "Virtual"
        });
        setEditingApptId(appt.id);
        setShowApptModal(true);
    };

    const handleAddMeasurement = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!(user?.id || user?.uid)) { setShowMeasureModal(false); onRequireAuth(); return; }

        if (!newMeasure.value || !newMeasure.date || !newMeasure.time) {
            alert("Por favor completa todos los campos de medición.");
            return;
        }

        // Optimistic close
        setShowMeasureModal(false);

        try {
            await saveMeasurement({
                label: newMeasure.type,
                value: `${newMeasure.value} ${measurementUnit(newMeasure.type)}`.trim(),
                date: newMeasure.date,
                time: newMeasure.time,
                status: "Registrado"
            });
            setNewMeasure({ ...newMeasure, value: "" });
        } catch (err) {
            console.error("Error adding measurement:", err);
            alert("Error al guardar el registro.");
        }
    };

    const handleSendMessage = async () => {
        if (!inputMessage.trim() || isTyping) return;

        const msgText = inputMessage;
        const userMsg = { role: 'user', text: msgText };
        setChatMessages(prev => [...prev, userMsg]);
        setInputMessage("");
        setIsTyping(true);

        try {
            const responseText = await aiService.getAICoachResponse([...chatMessages, userMsg], {
                name: firstName,
                phase: results.phase,
                meta: results.meta
            });

            setChatMessages(prev => [...prev, { role: 'ai', text: responseText }]);
        } catch (err) {
            console.error("Gemini Error:", err);
            setChatMessages(prev => [...prev, { role: 'ai', text: "Lo siento, hubo un problema de sincronía con la IA. Verificando red metabólica..." }]);
        } finally {
            setIsTyping(false);
        }
    };

    const isCoachOrAdmin = user?.profile?.role === 'ADMIN' || user?.profile?.role === 'COACH' || user?.profile?.plan === 'ELITE';

    const navItems = isCoachOrAdmin ? [
        { id: "organization", icon: Users, label: user?.profile?.role === 'ADMIN' ? "Superadmin Global" : "Mi Organización" },
        ...(user?.profile?.role === 'ADMIN' ? [{ id: "admin_catalog", icon: ClipboardCheck, label: "Panel Administración" }] : []),
        { id: "subscription", icon: CreditCard, label: "Mi Plan", disabled: !isProfileComplete },
        { id: "profile", icon: User, label: "Perfil" }
    ] : [
        { id: "main", icon: LayoutDashboard, label: "Panel", disabled: !isProfileComplete },
        { id: "agenda", icon: Calendar, label: "Agenda", disabled: !isProfileComplete },
        { id: "coach", icon: Brain, label: "IA Coach", disabled: !isProfileComplete },
        { id: "measurements", icon: Activity, label: "Mediciones", disabled: !isProfileComplete },
        { id: "catalog", icon: Utensils, label: "Alimentos", disabled: !isProfileComplete },
        { id: "micronutrients", icon: Zap, label: "Micronutrientes", disabled: !isProfileComplete },
        { id: "academy", icon: BookOpen, label: "Academia", disabled: !isProfileComplete },
        { id: "menu", icon: ClipboardCheck, label: "Menú", disabled: !isProfileComplete },
        { id: "goals", icon: Target, label: "Metas", disabled: !isProfileComplete },
        { id: "profile", icon: User, label: "Perfil" },
        { id: "subscription", icon: CreditCard, label: "Mi Plan", disabled: !isProfileComplete }
    ];

    const filteredFoods = (foods || []).filter(f =>
        f?.name?.toLowerCase().includes(foodSearch.toLowerCase()) ||
        f?.category?.toLowerCase().includes(foodSearch.toLowerCase())
    );

    const filteredMicros = (micros || []).filter(m =>
        m?.name?.toLowerCase().includes(microSearch.toLowerCase()) ||
        m?.category?.toLowerCase().includes(microSearch.toLowerCase())
    );

    const upcomingAppointments = (appointments || [])
        .filter(a => new Date(a.date) >= new Date(new Date().setHours(0,0,0,0)))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const nextAppt = upcomingAppointments[0];

    if (user?.profile?.status === 'BLOCKED') {
        return (
            <div className="min-h-screen bg-nutrity-bg flex items-center justify-center p-6">
                <div className="nutrity-card p-12 max-w-lg text-center space-y-6 animate-in fade-in zoom-in duration-500">
                    <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Shield className="w-10 h-10" />
                    </div>
                    <h2 className="text-3xl font-display font-bold text-nutrity-primary">Acceso Restringido</h2>
                    <p className="text-nutrity-gray-text font-medium leading-relaxed">
                        Tu cuenta ha sido bloqueada temporalmente por infracciones a los términos de servicio, falta de pago o por estar en estado de observación administrativa.
                    </p>
                    <div className="pt-4 space-y-4">
                        <p className="text-sm text-nutrity-gray-text opacity-70">Por favor, contacta con tu asesor o soporte para regularizar tu situación.</p>
                        <button
                            onClick={onLogout}
                            className="bg-nutrity-primary text-white px-10 py-4 rounded-xl font-bold uppercase tracking-widest transition-all hover:bg-nutrity-accent shadow-lg shadow-nutrity-primary/20 active:scale-95"
                        >
                            Cerrar Sesión
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div id="dashboard-container" className="flex h-screen bg-nutrity-bg text-nutrity-primary overflow-hidden font-body pb-[90px] md:pb-0">
            <ThemeInjector plan={user?.profile?.plan} role={user?.profile?.role} organizationId={user?.profile?.organizationId} />
            <AnimatePresence>
                {isSidebarOpen && (
                    <motion.div
                        className="fixed inset-0 z-[120] flex lg:hidden"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        <button
                            className="absolute inset-0 bg-nutrity-primary/65 backdrop-blur-sm"
                            aria-label="Cerrar navegación"
                            onClick={() => setIsSidebarOpen(false)}
                        />
                        <motion.aside
                            role="dialog"
                            aria-modal="true"
                            aria-label="Navegación del panel"
                            initial={{ x: -320 }}
                            animate={{ x: 0 }}
                            exit={{ x: -320 }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className="relative h-full w-[min(86vw,320px)] overflow-y-auto bg-nutrity-primary p-6 text-white shadow-2xl"
                        >
                            <div className="mb-7 flex items-start justify-between gap-4">
                                <div className="brand-lockup-surface-dark">
                                    <BrandLogo inverse className="h-12 w-auto" />
                                </div>
                                <button className="rounded-xl border border-white/15 p-2.5 text-white" aria-label="Cerrar navegación" onClick={() => setIsSidebarOpen(false)}>
                                    <X className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </div>
                            <nav className="space-y-1">
                                {navItems.map((item) => (
                                    <button
                                        key={item.id}
                                        onClick={() => { setActiveTab(item.id); setIsSidebarOpen(false); }}
                                        aria-current={activeTab === item.id ? "page" : undefined}
                                        className={`flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-sm font-bold transition-all ${activeTab === item.id ? "bg-white/12 text-white" : "text-white/65 hover:bg-white/5 hover:text-white"}`}
                                    >
                                        <item.icon className={`h-5 w-5 ${activeTab === item.id ? "text-nutrity-highlight" : ""}`} aria-hidden="true" />
                                        {item.label}
                                    </button>
                                ))}
                            </nav>
                        </motion.aside>
                    </motion.div>
                )}
            </AnimatePresence>
            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex flex-col w-72 bg-nutrity-primary text-white border-r border-white/5 overflow-y-auto hide-scroll-indicator">
                <div className="p-7 min-h-max">
                    <div className="brand-lockup-surface-dark mb-9 w-full justify-center">
                        <BrandLogo inverse className="h-14 w-auto" />
                    </div>
                    <nav aria-label="Navegación del panel" className="space-y-1">
                        {navItems.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => setActiveTab(item.id)}
                                aria-current={activeTab === item.id ? "page" : undefined}
                                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-bold transition-all ${activeTab === item.id ? 'bg-white/10 text-white shadow-lg' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
                            >
                                <item.icon aria-hidden="true" className={`w-5 h-5 ${activeTab === item.id ? 'text-nutrity-highlight' : ''}`} />
                                {item.label}
                            </button>
                        ))}
                    </nav>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col overflow-hidden relative">
                <header className="h-20 bg-white border-b border-nutrity-border flex items-center justify-between px-8 z-20">
                    <div className="flex items-center gap-4">
                        <button aria-label="Abrir navegación" className="brand-icon-button lg:hidden" onClick={() => setIsSidebarOpen(true)}><LayoutDashboard aria-hidden="true" /></button>
                        <div>
                            <h1 className="text-sm md:text-xl font-display font-bold text-nutrity-primary tracking-tight truncate max-w-[190px] md:max-w-none">Nutrity Global</h1>
                            <p className="hidden text-[10px] font-bold uppercase tracking-[0.18em] text-nutrity-gray-text sm:block">Ruta de hábitos</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-6">
                        <div className="hidden md:flex flex-col text-right">
                            <span className="text-[10px] font-bold text-nutrity-accent uppercase tracking-widest">{user?.email}</span>
                            <span className={`text-sm font-bold ${
                                user?.profile?.plan === 'ELITE' || user?.profile?.role === 'COACH' ? 'text-amber-500' :
                                user?.profile?.plan === 'PREMIUM' || user?.profile?.plan === 'AVANZADO' ? 'text-slate-400' :
                                user?.profile?.plan === 'BASIC' || user?.profile?.plan === 'BÁSICO' ? 'text-blue-500' :
                                'text-green-500'
                            }`}>{publicPlanName(user?.profile?.plan)}</span>
                        </div>
                        <button onClick={onGeneratePDF} disabled={isGeneratingPDF} className="bg-nutrity-primary text-white px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-3 shadow-lg shadow-nutrity-primary/10 hover:scale-105 transition-all">
                            {isGeneratingPDF ? (
                                <span className="animate-pulse">Cargando PDF...</span>
                            ) : (
                                <><Download className="w-4 h-4" aria-hidden="true" /> Exportar reporte</>
                            )}
                        </button>
                        <button
                            onClick={() => window.location.href = '/'}
                            title="Volver a Inicio"
                            aria-label="Volver al inicio"
                            className="p-2.5 rounded-xl border border-nutrity-border text-nutrity-gray-text hover:bg-slate-50 transition-all lg:hidden"
                        >
                            <Home className="w-4 h-4" />
                        </button>
                        <button
                            onClick={onLogout}
                            title="Cerrar sesión"
                            aria-label="Cerrar sesión"
                            className="p-2.5 rounded-xl border border-red-100 text-red-500 bg-red-50/30 hover:bg-red-50 hover:text-red-600 transition-all"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-8 scrollbar-hide">
                    {user?.profile?.planSource === 'PROMO' && user?.profile?.planExpiresAt && (
                        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#17324d]">
                            <div className="flex items-start sm:items-center gap-2.5">
                                <Sparkles className="w-4 h-4 text-[#3a6447] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
                                <p className="leading-relaxed">
                                    Tu acceso promocional a <strong>{publicPlanName(user?.profile?.plan)}</strong> vence el{' '}
                                    <strong>
                                        {new Date(user.profile.planExpiresAt).toLocaleDateString('es-ES', {
                                            day: 'numeric',
                                            month: 'long',
                                            year: 'numeric',
                                        })}
                                    </strong>
                                    {(() => {
                                        const days = getPromoDaysRemaining(user.profile.planExpiresAt);
                                        if (days === null) return null;
                                        return ` (${days} ${days === 1 ? 'día restante' : 'días restantes'})`;
                                    })()}
                                    . Sin cargos automáticos.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveTab('subscription')}
                                className="shrink-0 self-start sm:self-auto px-4 py-2 rounded-xl bg-[#17324d] text-white font-bold uppercase tracking-wider text-[10px] hover:bg-[#3a6447] transition-colors"
                            >
                                Ver opciones de plan
                            </button>
                        </div>
                    )}
                    <AnimatePresence mode="wait">
                        {activeTab === "organization" && (
                            <motion.div key="organization" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="h-full">
                                {user?.profile?.role === "ADMIN" ? (
                                    <SuperadminPanel user={user} onLogout={onLogout} />
                                ) : (
                                    <AdminPanel user={user} onLogout={onLogout} />
                                )}
                            </motion.div>
                        )}
                        {activeTab === "admin_catalog" && user?.profile?.role === "ADMIN" && (
                            <motion.div key="admin_catalog" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="h-full">
                                <AdminPanel user={user} onLogout={onLogout} />
                            </motion.div>
                        )}
                        {activeTab === "main" && results?.routeVersion === '2.0' && (
                            <motion.div key="main-route" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                                <BioPlanSection plan={results} userName={firstName} userId={user?.profile?.id || user?.id || user?.uid} />
                            </motion.div>
                        )}
                        {activeTab === "main" && results?.routeVersion !== '2.0' && (
                            <div className="nutrity-card p-10 text-center">
                                <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
                                <h2 className="mt-4 text-2xl font-black">Actualiza tu recorrido</h2>
                                <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">La evaluación anterior fue retirada. Completa la nueva Ruta Nutrity para recibir acciones educativas de 12 semanas sin diagnósticos ni predicciones.</p>
                                <button onClick={() => window.location.assign('/onboarding')} className="mt-6 rounded-xl bg-nutrity-primary px-6 py-3 font-bold text-white">Crear mi Ruta Nutrity</button>
                            </div>
                        )}
                        {false && activeTab === "main" && results?.routeVersion !== '2.0' && (
                            <motion.div key="main" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
                                {/* Hero Card - Removing 'nutrity-card' to avoid baseline white override */}
                                <div className="bg-nutrity-primary p-6 md:p-12 text-white rounded-[32px] md:rounded-[40px] relative overflow-hidden group shadow-2xl ring-1 ring-white/10">
                                    <div className="relative z-10 grid lg:grid-cols-2 gap-10 items-center">
                                        <div className="space-y-6">
                                            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10">
                                                <Zap className="w-4 h-4 text-nutrity-accent" />
                                                <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Recorrido de hábitos</span>
                                            </div>
                                            <h2 className="text-3xl md:text-5xl font-display font-bold leading-[1.1] uppercase tracking-tighter">RUTA NUTRITY: {results.phase}</h2>
                                            <p className="text-base md:text-xl text-white/60 font-medium max-w-md">Organizamos acciones educativas a partir de la información que compartiste.</p>
                                        </div>
                                        <div className="grid md:grid-cols-2 gap-8">
                                            {/* Results Grid - Dynamic from 'results' */}
                                            <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 flex flex-col justify-center items-center text-center">
                                                <p className="text-[10px] font-bold text-white/50 uppercase tracking-widest mb-1">Indicador histórico retirado</p>
                                                <div className="flex items-baseline gap-1">
                                                    <h4 className="text-4xl md:text-5xl font-black">{results.remissionScore}</h4>
                                                    <span className="text-lg md:text-xl font-bold opacity-40">%</span>
                                                </div>
                                            </div>
                                            <div className="bg-nutrity-accent/20 backdrop-blur-xl border border-nutrity-accent/30 rounded-3xl p-6 flex flex-col justify-center">
                                                <p className="text-[10px] font-bold text-nutrity-accent uppercase tracking-widest mb-2 flex items-center gap-2">
                                                    <Target className="w-3 h-3" /> Meta Principal
                                                </p>
                                                <h4 className="text-lg font-bold leading-tight uppercase tracking-tight">{results.meta}</h4>
                                            </div>
                                            <div className="lg:col-span-2 bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 relative overflow-hidden">
                                                <div className="flex items-start gap-4 relative z-10">
                                                    <div className="w-10 h-10 rounded-xl bg-nutrity-accent/20 flex items-center justify-center text-nutrity-accent shrink-0">
                                                        <Brain className="w-5 h-5" />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <p className="text-[10px] font-bold text-white/50 uppercase tracking-widest">Orientación educativa</p>
                                                        <p className="text-sm font-medium leading-relaxed italic">"{results.insight}"</p>
                                                    </div>
                                                </div>
                                                <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-nutrity-accent/10 rounded-full blur-2xl"></div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="absolute top-0 right-0 w-96 h-96 bg-nutrity-accent/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                                </div>

                                {/* Compatibilidad visual con evaluaciones históricas; el usuario debe actualizar su Ruta Nutrity. */}
                                {results?.nmgDiagnosis && (
                                    <div className="relative">
                                        <motion.div
                                            initial={{ opacity: 0, y: 16 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: 0.2 }}
                                            className={`nutrity-card p-6 md:p-8 border-l-4 border-nutrity-accent space-y-6 ${user?.profile?.plan === 'FREE' ? 'filter blur-md select-none pointer-events-none opacity-60' : ''}`}
                                        >
                                            {/* Header */}
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-2xl bg-nutrity-accent/10 flex items-center justify-center text-nutrity-accent">
                                                        <Stethoscope className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-nutrity-accent">Contenido anterior retirado</p>
                                                        <h3 className="font-display font-bold text-lg leading-none">Actualiza tu Ruta Nutrity</h3>
                                                    </div>
                                                </div>
                                                <span className={`text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border ${
                                                    results.nmgDiagnosis.phase === 'Estrés'
                                                        ? 'border-amber-300 text-amber-600 bg-amber-50'
                                                        : results.nmgDiagnosis.phase === 'Reparación'
                                                        ? 'border-blue-300 text-blue-600 bg-blue-50'
                                                        : 'border-nutrity-success text-nutrity-success bg-green-50'
                                                }`}>
                                                    Fase: {results.nmgDiagnosis.phase}
                                                </span>
                                            </div>

                                            {/* Datos históricos retirados del producto vigente. */}
                                            <div className="grid sm:grid-cols-2 gap-4">
                                                <div className="p-4 bg-nutrity-bg rounded-2xl space-y-1">
                                                    <p className="text-[9px] font-bold uppercase tracking-widest text-nutrity-gray-text/60">Contenido histórico retirado</p>
                                                    <p className="text-sm font-bold text-nutrity-primary">{results.nmgDiagnosis.conflict}</p>
                                                </div>
                                                <div className="p-4 bg-nutrity-bg rounded-2xl space-y-1">
                                                    <p className="text-[9px] font-bold uppercase tracking-widest text-nutrity-gray-text/60">Registro anterior</p>
                                                    <p className="text-sm font-bold text-nutrity-primary">{results.nmgDiagnosis.organ}</p>
                                                </div>
                                            </div>

                                            {/* Contenido histórico mostrado solo para dirigir a la nueva ruta. */}
                                            {results.nmgDiagnosis.holisticApproach?.length > 0 && (
                                                <div className="space-y-3">
                                                    <p className="text-[9px] font-bold uppercase tracking-widest text-nutrity-gray-text/60">Recomendaciones anteriores retiradas</p>
                                                    <div className="grid sm:grid-cols-2 gap-3">
                                                        {(results.nmgDiagnosis.holisticApproach || []).map((item: { discipline: string; recommendation: string }, idx: number) => (
                                                            <div key={idx} className="flex gap-3 p-3 bg-nutrity-accent/5 border border-nutrity-accent/10 rounded-xl">
                                                                <div className="w-6 h-6 rounded-lg bg-nutrity-accent/20 flex items-center justify-center shrink-0 mt-0.5">
                                                                    <Sparkles className="w-3 h-3 text-nutrity-accent" />
                                                                </div>
                                                                <div>
                                                                    <p className="text-[8px] font-bold uppercase tracking-widest text-nutrity-accent">{item.discipline}</p>
                                                                    <p className="text-xs font-medium text-nutrity-primary leading-snug mt-0.5">{item.recommendation}</p>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            <div className="flex items-center gap-2 pt-2 border-t border-nutrity-border">
                                                <Brain className="w-3.5 h-3.5 text-nutrity-accent" />
                                                <p className="text-[9px] text-nutrity-gray-text">Este contenido ya no forma parte de Nutrity. Completa el nuevo onboarding educativo.</p>
                                            </div>
                                        </motion.div>
                                        
                                        {user?.profile?.plan === 'FREE' && (
                                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/30 backdrop-blur-sm rounded-3xl z-10 p-6 text-center">
                                                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-xl mb-4">
                                                    <Crown className="w-8 h-8 text-nutrity-accent" />
                                                </div>
                                                <h4 className="text-2xl font-display font-bold text-slate-800 mb-2">Crea tu Ruta Nutrity</h4>
                                                <p className="text-slate-600 max-w-sm mb-6">Organiza hábitos semanales y registra tu progreso.</p>
                                                <button 
                                                    onClick={() => setActiveTab('subscription')}
                                                    className="bg-slate-800 text-white px-8 py-3 rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-slate-900 transition-colors shadow-xl"
                                                >
                                                    Ver Planes Premium
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* COACH CALL TO ACTION */}
                                {results?.coachCallToAction && (
                                    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-gradient-to-r from-nutrity-primary to-nutrity-accent/80 p-6 md:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
                                        <div className="relative z-10 grid md:grid-cols-3 gap-6 items-center">
                                            <div className="md:col-span-2 space-y-4">
                                                <div className="inline-flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
                                                    <Brain className="w-3 h-3" /> Acompañante educativo
                                                </div>
                                                <p className="text-sm md:text-base font-medium leading-relaxed">{results.coachCallToAction}</p>
                                            </div>
                                            <div className="flex flex-col gap-3">
                                                <a href="https://calendly.com/biovital" target="_blank" rel="noopener noreferrer" className="bg-white text-nutrity-primary px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-nutrity-accent hover:text-white transition-all shadow-lg">
                                                    <Calendar className="w-4 h-4" /> Agendar Cita
                                                </a>
                                                <button onClick={() => setActiveTab("academy")} className="bg-white/10 text-white border border-white/20 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-white/20 transition-all">
                                                    <GraduationCap className="w-4 h-4" /> Ver Material
                                                </button>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                {/* TIKTOK PÍLDORAS DE VALOR */}
                                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-black flex items-center justify-center text-white shadow-md">
                                                <Play className="w-5 h-5 ml-0.5 text-white" />
                                            </div>
                                            <div>
                                                <h3 className="font-display font-bold text-xl leading-none">Píldoras de Valor</h3>
                                                <p className="text-xs text-nutrity-gray-text mt-1">Conecta con BioVital.360</p>
                                            </div>
                                        </div>
                                        <a href="https://www.tiktok.com/@biovital.360" target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold uppercase tracking-widest text-nutrity-accent hover:underline">Ir a TikTok</a>
                                    </div>
                                    {(() => {
                                        const videos = landingConfig?.tiktokVideos || [];
                                        if (videos.length === 0) return null;
                                        const metrics = [
                                            { likes: "12.4K", comments: "284", bookmarks: "1.5K", shares: "142" },
                                            { likes: "9.8K", comments: "193", bookmarks: "942", shares: "88" },
                                            { likes: "15.2K", comments: "310", bookmarks: "2.1K", shares: "215" },
                                            { likes: "8.5K", comments: "154", bookmarks: "784", shares: "65" }
                                        ];
                                        return (
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                                {videos.map((video: any, idx: number) => {
                                                    const m = metrics[idx] || metrics[0];
                                                    return (
                                                        <a key={video.id} href={video.link} target="_blank" rel="noopener noreferrer" className="group block relative aspect-[9/16] rounded-2xl overflow-hidden bg-nutrity-bg border border-nutrity-border shadow-md hover:border-nutrity-accent hover:shadow-[0_0_15px_rgba(26,140,79,0.25)] transition-all duration-300">
                                                            <img src={video.img} className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500" alt={video.title} />
                                                            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent" />
                                                            
                                                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                                                <div className="w-12 h-12 rounded-full bg-black/45 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white scale-90 opacity-0 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300">
                                                                    <Play className="w-5 h-5 ml-1 text-white fill-white" />
                                                                </div>
                                                            </div>

                                                            {/* Sidebar widgets on right side */}
                                                            <div className="absolute right-2.5 bottom-16 flex flex-col items-center gap-3.5 z-10">
                                                                <div className="relative">
                                                                    <div className="w-8 h-8 rounded-full border border-white bg-nutrity-primary flex items-center justify-center overflow-hidden font-bold text-white text-[9px] shadow-md">
                                                                        B360
                                                                    </div>
                                                                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-nutrity-accent border border-white flex items-center justify-center text-white text-[8px] font-black leading-none shadow-sm">
                                                                        +
                                                                    </div>
                                                                </div>
                                                                
                                                                <div className="flex flex-col items-center">
                                                                    <div className="w-7 h-7 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-white hover:text-red-500 transition-colors">
                                                                        <Heart className="w-4 h-4 text-white fill-white/10 group-hover:text-red-500 group-hover:fill-red-500 transition-colors" />
                                                                    </div>
                                                                    <span className="text-[9px] text-white/90 font-bold mt-0.5 shadow-sm">{m.likes}</span>
                                                                </div>

                                                                <div className="flex flex-col items-center">
                                                                    <div className="w-7 h-7 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-white">
                                                                        <MessageCircle className="w-4 h-4 text-white fill-white/10" />
                                                                    </div>
                                                                    <span className="text-[9px] text-white/90 font-bold mt-0.5 shadow-sm">{m.comments}</span>
                                                                </div>

                                                                <div className="flex flex-col items-center">
                                                                    <div className="w-7 h-7 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-white">
                                                                        <Bookmark className="w-4 h-4 text-white fill-white/10" />
                                                                    </div>
                                                                    <span className="text-[9px] text-white/90 font-bold mt-0.5 shadow-sm">{m.bookmarks}</span>
                                                                </div>

                                                                <div className="flex flex-col items-center">
                                                                    <div className="w-7 h-7 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-white">
                                                                        <Share2 className="w-4 h-4 text-white fill-white/10" />
                                                                    </div>
                                                                    <span className="text-[9px] text-white/90 font-bold mt-0.5 shadow-sm">{m.shares}</span>
                                                                </div>
                                                            </div>

                                                            {/* Text details at bottom */}
                                                            <div className="absolute left-3 right-11 bottom-3 flex flex-col gap-1 text-left z-10">
                                                                <div className="flex items-center gap-1">
                                                                    <p className="text-white text-xs font-bold truncate">@biovital.360</p>
                                                                    <svg className="w-3 h-3 text-sky-400 fill-sky-400" viewBox="0 0 24 24">
                                                                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                                                                    </svg>
                                                                </div>
                                                                <p className="text-white/95 text-[11px] font-medium leading-snug line-clamp-2 pr-1">{video.title}</p>
                                                                
                                                                <div className="flex items-center gap-1 text-[9px] text-white/70">
                                                                    <Music className="w-3.5 h-3.5 shrink-0" />
                                                                    <div className="overflow-hidden relative w-full h-3">
                                                                        <p className="whitespace-nowrap absolute animate-scroll-text">sonido original - BioVital 360</p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </a>
                                                    );
                                                })}
                                            </div>
                                        );
                                    })()}
                                </motion.div>

                                {/* Quick Actions Row */}
                                <div className="grid md:grid-cols-3 gap-6">
                                    <div className="nutrity-card p-6 flex items-center gap-6 cursor-pointer hover:border-nutrity-accent transition-all group" onClick={handleAutoControl}>
                                        <div className="w-14 h-14 rounded-2xl bg-nutrity-accent/10 flex items-center justify-center text-nutrity-accent shrink-0 group-hover:bg-nutrity-accent group-hover:text-white transition-all">
                                            <Calendar className="w-7 h-7" />
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-[10px] font-bold text-nutrity-gray-text uppercase tracking-widest">Próximo Control</p>
                                            <h4 className="font-bold text-sm mt-0.5">{nextAppt?.date || "Programar ahora"}</h4>
                                            <p className="text-[10px] font-bold text-nutrity-accent mt-1 bg-nutrity-accent/10 inline-block px-2 py-0.5 rounded-full">{nextAppt?.time ? `A las ${nextAppt.time}` : "Auto-Programación"}</p>
                                        </div>
                                    </div>
                                    <div className="nutrity-card p-6 flex items-center gap-6 cursor-pointer hover:border-nutrity-success transition-all group" onClick={handlePlanNutricional}>
                                        <div className="w-14 h-14 rounded-2xl bg-nutrity-success/10 flex items-center justify-center text-nutrity-success shrink-0 group-hover:bg-nutrity-success group-hover:text-white transition-all">
                                            <Utensils className="w-7 h-7" />
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-[10px] font-bold text-nutrity-gray-text uppercase tracking-widest">Plan Nutricional</p>
                                            <h4 className="font-bold text-sm mt-0.5">Planificación semanal</h4>
                                            <p className="text-[10px] font-bold text-nutrity-success mt-1 opacity-50">Orientación educativa</p>
                                        </div>
                                    </div>
                                    <div className="nutrity-card p-6 flex items-center gap-6 cursor-pointer hover:border-nutrity-accent transition-all group" onClick={() => setShowMeasureModal(true)}>
                                        <div className="w-14 h-14 rounded-2xl bg-nutrity-primary/5 flex items-center justify-center text-nutrity-primary shrink-0 group-hover:bg-nutrity-accent group-hover:text-white transition-all">
                                            <PlusCircle className="w-7 h-7" />
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-[10px] font-bold text-nutrity-gray-text uppercase tracking-widest">Registrar Datos</p>
                                            <h4 className="font-bold text-sm mt-0.5">Sincronizar ahora</h4>
                                            <p className="text-[10px] font-bold text-nutrity-gray-text mt-1 opacity-50">Sube tu última medición</p>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {activeTab === "coach" && (
                            <DashboardCoachTab
                                chatMessages={chatMessages}
                                setChatMessages={setChatMessages}
                                isTyping={isTyping}
                                chatEndRef={chatEndRef}
                                inputMessage={inputMessage}
                                setInputMessage={setInputMessage}
                                handleSendMessage={handleSendMessage}
                            />
                        )}

                        {activeTab === "micronutrients" && (
                            <DashboardMicronutrientsTab
                                microSearch={microSearch}
                                setMicroSearch={setMicroSearch}
                                filteredMicros={filteredMicros}
                                setSelectedMicro={setSelectedMicro}
                            />
                        )}

                        {activeTab === "academy" && (
                            <DashboardAcademyTab
                                courses={courses}
                                lessonProgress={lessonProgress}
                                selectedCourse={selectedCourse}
                                user={user}
                                setActiveLesson={setActiveLesson}
                                activeLesson={activeLesson}
                                setSelectedCourse={setSelectedCourse}
                                setLessonProgress={setLessonProgress}
                                userSubmissions={userSubmissions}
                                userQuizAttempts={userQuizAttempts}
                            />
                        )}


                        {activeTab === "measurements" && (
                            <DashboardClinicalTab
                                measurements={measurements}
                                setShowMeasureModal={setShowMeasureModal}
                            />
                        )}


                        {activeTab === "catalog" && (
                            <DashboardCatalogTab
                                results={results}
                                foodSearch={foodSearch}
                                setFoodSearch={setFoodSearch}
                                filteredFoods={filteredFoods}
                                setSelectedFood={setSelectedFood}
                            />
                        )}

                        {activeTab === "menu" && (
                            <DashboardMenuTab
                                menuStatus={menuStatus as any}
                                isLoadingApprovedMenu={isLoadingApprovedMenu}
                                approvedMenuDays={approvedMenuDays}
                                setShowChangeRequestModal={setShowChangeRequestModal}
                                setActiveTab={setActiveTab}
                            />
                        )}

                        {activeTab === "goals" && (
                            <DashboardGoalsTab results={results} />
                        )}



                        {/* Fallback for other tabs */}
                        {activeTab === "subscription" && (
                            <motion.div key="subscription" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
                                <PricingTable currentPlan={user?.profile?.plan || "FREE"} userId={user?.profile?.id || user?.id || user?.uid} />
                            </motion.div>
                        )}

                        {activeTab === "agenda" && (
                            <DashboardAgendaTab
                                appointments={appointments}
                                setShowApptModal={setShowApptModal}
                                startEditAppointment={startEditAppointment}
                                handleDeleteAppointment={handleDeleteAppointment}
                            />
                        )}

                        {activeTab === "profile" && (
                            <DashboardProfileTab
                                isProfileComplete={isProfileComplete}
                                handleSaveProfile={handleSaveProfile}
                                isSavingProfile={isSavingProfile}
                                profileForm={profileForm}
                                setProfileForm={setProfileForm}
                            />
                        )}

                        {!["main", "coach", "micronutrients", "measurements", "academy", "subscription", "organization", "catalog", "admin_catalog", "menu", "goals", "agenda", "profile"].includes(activeTab) && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center p-20 text-center space-y-6">
                                <div className="w-20 h-20 bg-nutrity-bg rounded-3xl flex items-center justify-center text-nutrity-accent/20">
                                    <FlaskConical className="w-10 h-10" />
                                </div>
                                <div className="space-y-2">
                                    <h3 className="text-2xl font-display font-bold">Sección en actualización</h3>
                                    <p className="text-nutrity-gray-text max-w-sm">Estamos preparando esta experiencia para que mantenga la claridad y seguridad de Ruta Nutrity.</p>
                                </div>
                                <button onClick={() => setActiveTab("main")} className="text-nutrity-accent font-bold text-sm uppercase tracking-widest hover:underline px-6 py-2 border border-nutrity-accent/20 rounded-xl">Regresar al Panel</button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Dashboard Footer with Admin Access */}
                <footer className="px-4 md:px-8 py-4 md:py-6 border-t border-nutrity-border bg-white/50 backdrop-blur-sm flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
                    <div className="flex items-center gap-2 text-nutrity-gray-text opacity-40">
                        <Activity className="w-4 h-4" aria-hidden="true" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">&copy; 2026 Nutrity Global · Educación y hábitos</span>
                    </div>

                    <div className="flex items-center gap-4">
                        {user?.profile?.role === 'ADMIN' && (
                            <button
                                onClick={() => setActiveTab("organization")}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-nutrity-primary/5 hover:bg-nutrity-primary/10 text-nutrity-primary transition-all group"
                                title="Abrir administración global"
                            >
                                <Shield className="w-4 h-4 text-nutrity-route-blue group-hover:scale-110 transition-transform" aria-hidden="true" />
                                <span className="text-[10px] font-bold uppercase tracking-widest">Panel Nutrity Global</span>
                            </button>
                        )}
                    </div>
                </footer>
            </main>

            {/* Combined Modal System */}
            <AnimatePresence mode="wait">
                {/* Appointment Modal */}
                {showApptModal && (
                    <motion.div
                        key="appt-modal"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[200] bg-nutrity-primary/60 backdrop-blur-md flex items-center justify-center p-6"
                    >
                        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white w-full max-w-md rounded-2xl p-10 shadow-2xl relative border border-white/20">
                            <button onClick={() => { setShowApptModal(false); setEditingApptId(null); }} className="absolute top-8 right-8 p-2 rounded-full hover:bg-nutrity-bg text-nutrity-gray-text opacity-50"><X className="w-5 h-5" /></button>
                            <h3 className="text-2xl font-display font-bold mb-1">{editingApptId ? "Editar Cita" : "Agendar Nueva Cita"}</h3>
                            <p className="text-sm text-nutrity-gray-text mb-8 font-medium">Organiza tus próximos pasos y recordatorios</p>
                            <form onSubmit={handleAddAppointment} className="space-y-6">
                                <div className="space-y-1.5 font-medium">
                                    <label className="text-[10px] font-bold text-nutrity-gray-text uppercase tracking-widest ml-1">Asunto de la Cita</label>
                                    <input type="text" placeholder="Ej: Control Metabólico" className="w-full bg-nutrity-bg border border-nutrity-border rounded-xl px-4 py-4 focus:ring-2 focus:ring-nutrity-accent/10 focus:border-nutrity-accent outline-none font-bold placeholder:opacity-30" value={newAppt.title} onChange={(e) => setNewAppt({ ...newAppt, title: e.target.value })} />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-nutrity-gray-text uppercase tracking-widest ml-1">Fecha (Manual)</label>
                                        <input type="date" className="w-full bg-nutrity-bg border border-nutrity-border rounded-xl px-4 py-4 focus:ring-2 focus:ring-nutrity-accent/10 outline-none font-bold" value={newAppt.date} onChange={(e) => setNewAppt({ ...newAppt, date: e.target.value })} />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-nutrity-gray-text uppercase tracking-widest ml-1">Hora (Manual)</label>
                                        <input type="time" className="w-full bg-nutrity-bg border border-nutrity-border rounded-xl px-4 py-4 focus:ring-2 focus:ring-nutrity-accent/10 outline-none font-bold" value={newAppt.time} onChange={(e) => setNewAppt({ ...newAppt, time: e.target.value })} />
                                    </div>
                                </div>
                                <button type="submit" className="w-full bg-nutrity-primary text-white py-5 rounded-xl font-bold shadow-lg shadow-nutrity-accent/20 active:scale-95 transition-all text-sm uppercase tracking-widest mt-2">
                                    {editingApptId ? "Guardar Cambios" : "Confirmar Cita"}
                                </button>
                            </form>
                        </motion.div>
                    </motion.div>
                )}

                {/* Measurement Modal */}
                {showMeasureModal && (
                    <motion.div
                        key="measure-modal"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[200] bg-nutrity-primary/60 backdrop-blur-md flex items-center justify-center p-6"
                    >
                        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white w-full max-w-md rounded-2xl p-10 shadow-2xl relative">
                            <button type="button" aria-label="Cerrar registro de medición" onClick={() => setShowMeasureModal(false)} className="absolute top-8 right-8 p-2 rounded-full hover:bg-nutrity-bg text-nutrity-gray-text opacity-50"><X className="w-5 h-5" /></button>
                            <h3 className="text-2xl font-display font-bold mb-1">Registrar una medición</h3>
                            <p className="text-sm text-nutrity-gray-text mb-8 font-medium">Guarda un dato medido por ti. Nutrity no lo interpreta como diagnóstico.</p>
                            <form onSubmit={handleAddMeasurement} className="space-y-6" aria-label="Nueva medición">
                                <div className="space-y-1.5 font-medium">
                                    <label htmlFor="measurement-type" className="text-[10px] font-bold text-nutrity-gray-text uppercase tracking-widest ml-1">Tipo de medición</label>
                                    <select id="measurement-type" name="measurementType" className="w-full bg-nutrity-bg border border-nutrity-border rounded-xl px-4 py-4 focus:ring-2 focus:ring-nutrity-accent/10 outline-none font-bold text-sm shadow-sm" value={newMeasure.type} onChange={(e) => setNewMeasure({ ...newMeasure, type: e.target.value })}>
                                        <option>Glucosa</option>
                                        <option>Peso</option>
                                        <option>A1c</option>
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label htmlFor="measurement-value" className="text-[10px] font-bold text-nutrity-gray-text uppercase tracking-widest ml-1">Valor ({measurementUnit(newMeasure.type)})</label>
                                    <input id="measurement-value" name="measurementValue" inputMode="decimal" type="number" min="0" step="0.1" required placeholder={newMeasure.type === "Glucosa" ? "95" : newMeasure.type === "Peso" ? "75" : "6.5"} className="w-full bg-nutrity-bg border border-nutrity-border rounded-xl px-4 py-4 focus:ring-2 focus:ring-nutrity-accent/10 outline-none font-bold text-2xl text-nutrity-accent" value={newMeasure.value} onChange={(e) => setNewMeasure({ ...newMeasure, value: e.target.value })} />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label htmlFor="measurement-date" className="text-[10px] font-bold text-nutrity-gray-text uppercase tracking-widest ml-1">Fecha</label>
                                        <input id="measurement-date" name="measurementDate" type="date" required className="w-full bg-nutrity-bg border border-nutrity-border rounded-xl px-4 py-4 font-bold text-xs" value={newMeasure.date} onChange={(e) => setNewMeasure({ ...newMeasure, date: e.target.value })} />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label htmlFor="measurement-time" className="text-[10px] font-bold text-nutrity-gray-text uppercase tracking-widest ml-1">Hora</label>
                                        <input id="measurement-time" name="measurementTime" type="time" required className="w-full bg-nutrity-bg border border-nutrity-border rounded-xl px-4 py-4 font-bold text-xs" value={newMeasure.time} onChange={(e) => setNewMeasure({ ...newMeasure, time: e.target.value })} />
                                    </div>
                                </div>
                                <button type="submit" className="w-full bg-nutrity-primary text-white py-5 rounded-xl font-bold shadow-lg shadow-nutrity-accent/20 active:scale-95 transition-all text-sm uppercase tracking-widest mt-2">Guardar Medición</button>
                            </form>
                        </motion.div>
                    </motion.div>
                )}

                {selectedFood && (
                    <motion.div
                        key="food-modal"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="fixed inset-0 z-[200] bg-nutrity-primary/80 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="bg-white w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl relative flex flex-col"
                        >
                            <button onClick={() => setSelectedFood(null)} className="absolute top-6 right-6 p-2 rounded-full bg-white/50 backdrop-blur-md text-nutrity-primary hover:bg-white z-10 transition-all shadow-sm"><X className="w-5 h-5" /></button>

                            <div className="h-64 md:h-80 relative shrink-0">
                                <img src={getDirectImageUrl(selectedFood.image)} alt={selectedFood.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.src = '/food-placeholder.svg'; }} />
                                <div className="absolute inset-0 bg-gradient-to-t from-nutrity-primary/90 via-nutrity-primary/40 to-transparent flex flex-col justify-end p-8">
                                    <span className="px-3 py-1 bg-nutrity-accent text-white rounded-lg text-[10px] font-bold uppercase tracking-widest self-start mb-3">{selectedFood.category}</span>
                                    <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-1">{selectedFood.name}</h2>
                                    <p className="text-white/70 italic text-sm">{selectedFood.scientificName}</p>
                                </div>
                            </div>

                            <div className="p-8 space-y-8 flex-1 bg-slate-50">
                                <section>
                                    <h3 className="text-sm font-bold text-nutrity-gray-text uppercase tracking-widest mb-3 flex items-center gap-2">
                                        <Info className="w-4 h-4 text-nutrity-accent" /> Descripción educativa
                                    </h3>
                                    <p className="text-nutrity-primary font-medium leading-relaxed text-sm md:text-base">{selectedFood.description}</p>
                                </section>

                                <section>
                                    <h3 className="text-sm font-bold text-nutrity-gray-text uppercase tracking-widest mb-4 flex items-center gap-2">
                                        <Zap className="w-4 h-4 text-nutrity-accent" /> Beneficios Metabólicos
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {(selectedFood.metabolicBenefits || []).map((benefit: string, i: number) => (
                                            <span key={i} className="px-3 py-1.5 bg-nutrity-success/10 text-nutrity-success text-xs font-bold rounded-lg border border-nutrity-success/20">
                                                {benefit}
                                            </span>
                                        ))}
                                    </div>
                                </section>

                                <section>
                                    <h3 className="text-sm font-bold text-nutrity-gray-text uppercase tracking-widest mb-4 flex items-center gap-2">
                                        <Activity className="w-4 h-4 text-nutrity-accent" /> Perfil Nutricional (Por 100g)
                                    </h3>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="bg-white p-4 rounded-xl border border-nutrity-border text-center shadow-sm">
                                            <p className="text-lg md:text-xl font-bold text-indigo-500 mb-1">{selectedFood.nutrients.protein}</p>
                                            <p className="text-[9px] font-bold text-nutrity-gray-text uppercase tracking-widest">Proteína</p>
                                        </div>
                                        <div className="bg-white p-4 rounded-xl border border-nutrity-border text-center shadow-sm">
                                            <p className="text-lg md:text-xl font-bold text-nutrity-success mb-1">{selectedFood.nutrients.fiber}</p>
                                            <p className="text-[9px] font-bold text-nutrity-gray-text uppercase tracking-widest">Fibra</p>
                                        </div>
                                        <div className="bg-white p-4 rounded-xl border border-nutrity-border text-center shadow-sm">
                                            <p className="text-lg md:text-xl font-bold text-amber-500 mb-1">{selectedFood.nutrients.sugar}</p>
                                            <p className="text-[9px] font-bold text-nutrity-gray-text uppercase tracking-widest">Azúcar</p>
                                        </div>
                                    </div>
                                </section>

                                {selectedFood?.recipes && selectedFood.recipes?.length > 0 && (
                                    <section>
                                        <h3 className="text-sm font-bold text-nutrity-gray-text uppercase tracking-widest mb-4 flex items-center gap-2">
                                            <ChefHat className="w-4 h-4 text-nutrity-accent" /> Recetas Recomendadas ({selectedFood.recipes?.length || 0})
                                        </h3>
                                        <div className="space-y-4">
                                            {selectedFood.recipes.map((recipe, idx) => (
                                                <div key={idx} className="bg-white rounded-2xl border border-nutrity-border shadow-sm overflow-hidden flex flex-col md:flex-row">
                                                    {(recipe.image || (recipe as any).imageUrl) && (
                                                        <div className="w-full md:w-48 h-48 md:h-auto shrink-0 relative">
                                                            <img src={getDirectImageUrl(recipe.image || (recipe as any).imageUrl)} alt={recipe.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.src = '/food-placeholder.svg'; }} />
                                                        </div>
                                                    )}
                                                    <div className="p-5 flex-1">
                                                        <h4 className="font-bold text-nutrity-primary mb-4 flex items-center gap-2">
                                                            <span className="w-6 h-6 rounded-full bg-nutrity-accent/20 text-nutrity-accent flex items-center justify-center text-[10px]">{idx + 1}</span>
                                                            {recipe.title}
                                                        </h4>
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                            <div>
                                                                <h5 className="text-[10px] font-bold text-nutrity-gray-text uppercase tracking-widest mb-2 border-b border-nutrity-border pb-1">Ingredientes</h5>
                                                                <ul className="space-y-1">
                                                                    {(Array.isArray(recipe.ingredients) ? recipe.ingredients : typeof recipe.ingredients === 'string' ? (recipe as any).ingredients.split('\n') : []).filter((i: string) => i.trim() !== '').map((ing: any, i: number) => (
                                                                        <li key={i} className="text-sm text-nutrity-gray-text font-medium flex gap-2">
                                                                            <span className="text-nutrity-accent/50 font-bold mt-0.5">•</span>
                                                                            <span>{ing}</span>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            </div>
                                                            <div>
                                                                <h5 className="text-[10px] font-bold text-nutrity-gray-text uppercase tracking-widest mb-2 border-b border-nutrity-border pb-1">Preparación</h5>
                                                                <ol className="space-y-1">
                                                                    {(Array.isArray(recipe.preparation) ? recipe.preparation : typeof recipe.preparation === 'string' ? (recipe as any).preparation.split('\n') : []).filter((i: string) => i.trim() !== '').map((inst: any, i: number) => (
                                                                        <li key={i} className="text-sm text-nutrity-gray-text font-medium flex gap-2">
                                                                            <span className="text-nutrity-accent/50 font-bold mt-0.5">{i + 1}.</span>
                                                                            <span>{inst}</span>
                                                                        </li>
                                                                    ))}
                                                                </ol>
                                                            </div>
                                                        </div>
                                                        {(recipe as any).tip && typeof (recipe as any).tip === 'string' && (recipe as any).tip.trim() !== '' && (
                                                            <div className="mt-6 p-4 rounded-xl bg-indigo-50 border border-indigo-100">
                                                                <div className="flex gap-2 items-start">
                                                                    <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                                                                    <p className="text-sm font-medium text-indigo-900 leading-relaxed">
                                                                        {(recipe as any).tip}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        )}
                                                        {(recipe as any).additionalNotes && typeof (recipe as any).additionalNotes === 'string' && (recipe as any).additionalNotes.trim() !== '' && (
                                                            <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-100">
                                                                <div className="flex gap-2 items-start">
                                                                    <Zap className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                                                                    <p className="text-sm font-medium text-amber-900 leading-relaxed">
                                                                        {(recipe as any).additionalNotes}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </section>
                                )}

                                <div className="pb-8"></div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}

                {selectedMicro && (
                    <motion.div
                        key="micro-modal"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="fixed inset-0 z-[200] bg-nutrity-primary/80 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="bg-white w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl relative flex flex-col"
                        >
                            <button onClick={() => setSelectedMicro(null)} className="absolute top-6 right-6 p-2 rounded-full bg-white/50 backdrop-blur-md text-nutrity-primary hover:bg-white z-10 transition-all shadow-sm"><X className="w-5 h-5" /></button>

                            <div className="h-64 md:h-80 relative shrink-0 bg-nutrity-bg flex items-center justify-center">
                                {selectedMicro.image ? (
                                    <img src={getDirectImageUrl(selectedMicro.image)} alt={selectedMicro.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.src = '/food-placeholder.svg'; }} />
                                ) : (
                                    <Zap className="w-32 h-32 text-nutrity-accent opacity-20" />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-nutrity-primary/90 via-nutrity-primary/40 to-transparent flex flex-col justify-end p-8">
                                    <span className="px-3 py-1 bg-nutrity-accent text-white rounded-lg text-[10px] font-bold uppercase tracking-widest self-start mb-3">{selectedMicro.category}</span>
                                    <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-1">{selectedMicro.name} ({selectedMicro.symbol})</h2>
                                </div>
                            </div>

                            <div className="p-8 space-y-8 flex-1 bg-slate-50">
                                <section>
                                    <h3 className="text-sm font-bold text-nutrity-gray-text uppercase tracking-widest mb-3 flex items-center gap-2">
                                        <Info className="w-4 h-4 text-nutrity-accent" /> Función Biológica
                                    </h3>
                                    <p className="text-nutrity-primary font-medium leading-relaxed text-sm md:text-base">{selectedMicro.function}</p>
                                </section>

                                <section>
                                    <h3 className="text-sm font-bold text-nutrity-gray-text uppercase tracking-widest mb-4 flex items-center gap-2">
                                        <Zap className="w-4 h-4 text-nutrity-accent" /> Impacto Metabólico
                                    </h3>
                                    <p className="text-nutrity-primary font-medium leading-relaxed text-sm md:text-base">{selectedMicro.metabolicImpact}</p>
                                </section>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <section>
                                        <h3 className="text-sm font-bold text-nutrity-gray-text uppercase tracking-widest mb-4 flex items-center gap-2">
                                            <Leaf className="w-4 h-4 text-nutrity-success" /> Fuentes Bioavales
                                        </h3>
                                        <ul className="space-y-2">
                                            {(selectedMicro.sources || []).map((source: string, i: number) => (
                                                <li key={i} className="flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-nutrity-success/50" />
                                                    <span className="text-sm font-bold text-nutrity-primary">{source}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </section>

                                    <section>
                                        <h3 className="text-sm font-bold text-nutrity-gray-text uppercase tracking-widest mb-4 flex items-center gap-2">
                                            <AlertTriangle className="w-4 h-4 text-rose-500" /> Señales de Deficiencia
                                        </h3>
                                        <ul className="space-y-2">
                                            {(selectedMicro.deficiencySigns || []).map((sign: string, i: number) => (
                                                <li key={i} className="flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-rose-500/50" />
                                                    <span className="text-sm font-bold text-nutrity-primary">{sign}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </section>
                                </div>
                                
                                <div className="pb-8"></div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}

                {/* Change Request Modal */}
                {showChangeRequestModal && (
                    <motion.div
                        key="change-request-modal"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[200] bg-nutrity-primary/60 backdrop-blur-md flex items-center justify-center p-6"
                    >
                        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white w-full max-w-lg rounded-2xl p-10 shadow-2xl relative border border-white/20">
                            <button onClick={() => setShowChangeRequestModal(false)} className="absolute top-8 right-8 p-2 rounded-full hover:bg-nutrity-bg text-nutrity-gray-text opacity-50"><X className="w-5 h-5" /></button>
                            
                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                                    <MessageCircle className="w-6 h-6 text-blue-500" />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-display font-bold mb-1">Solicitar Cambios</h3>
                                    <p className="text-xs font-bold text-nutrity-gray-text uppercase tracking-widest">Ajustes a tu Plan Nutricional</p>
                                </div>
                            </div>
                            
                            <p className="text-sm text-nutrity-gray-text mb-8 font-medium">Describe qué cambios necesitas en tu menú (ej. alimentos que no te gustan, intolerancias nuevas, dificultad para encontrar ingredientes, etc.)</p>
                            
                            <div className="space-y-6">
                                <textarea 
                                    className="w-full bg-nutrity-bg border border-nutrity-border rounded-xl px-4 py-4 focus:ring-2 focus:ring-nutrity-accent/10 focus:border-nutrity-accent outline-none font-medium min-h-[120px] resize-none"
                                    placeholder="Quisiera cambiar..."
                                    value={changeRequestNotes}
                                    onChange={(e) => setChangeRequestNotes(e.target.value)}
                                ></textarea>
                                
                                <button 
                                    onClick={handleRequestChanges}
                                    disabled={isRequestingChanges || !changeRequestNotes.trim()}
                                    className="w-full bg-nutrity-primary text-white py-5 rounded-xl font-bold shadow-lg shadow-nutrity-primary/20 active:scale-95 transition-all text-sm uppercase tracking-widest disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isRequestingChanges ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            Enviando...
                                        </>
                                    ) : "Enviar a mi Coach"}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Notification Toast */}
            <AnimatePresence>
                {notification && (
                    <motion.div
                        initial={{ opacity: 0, y: 50, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        className={`fixed bottom-8 right-8 z-[1000] px-6 py-4 rounded-2xl shadow-2xl text-sm font-bold flex items-center gap-3 ${notification.type === "success"
                            ? "bg-emerald-500 text-white shadow-emerald-500/30"
                            : "bg-rose-500 text-white shadow-rose-500/30"
                            }`}
                    >
                        <Activity className="w-4 h-4" />
                        {notification.message}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Mobile Bottom Navigation */}
            <nav aria-label="Navegación móvil del panel" className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-nutrity-border z-40 pb-safe box-border shadow-[0_-10px_40px_rgba(0,0,0,0.05)] rounded-t-3xl overflow-hidden">
                <p className="sr-only">Desliza horizontalmente para consultar todas las secciones.</p>
                <div className="flex items-center gap-2 px-4 py-4 pr-10 overflow-x-auto scrollbar-hide snap-x snap-mandatory hide-scroll-indicator">
                    {(isCoachOrAdmin ? [
                        { id: 'organization', icon: Users, label: user?.profile?.role === 'ADMIN' ? 'Global' : 'Mi Org' },
                        ...(user?.profile?.role === 'ADMIN' ? [{ id: 'admin_catalog', icon: ClipboardCheck, label: 'Catálogo' }] : []),
                        { id: 'subscription', icon: CreditCard, label: 'Planes' },
                        { id: 'profile', icon: User, label: 'Perfil' },
                        { id: 'logout', icon: LogOut, label: 'Salir', color: 'text-red-500' },
                    ] : [
                        { id: 'main', icon: LayoutDashboard, label: 'Panel' },
                        { id: 'agenda', icon: Calendar, label: 'Agenda' },
                        { id: 'coach', icon: Brain, label: 'IA Coach' },
                        { id: 'measurements', icon: Activity, label: 'Mediciones' },
                        { id: 'catalog', icon: Utensils, label: 'Alimentos' },
                        { id: 'micronutrients', icon: Zap, label: 'Micro' },
                        { id: 'academy', icon: BookOpen, label: 'Academia' },
                        { id: 'menu', icon: ClipboardCheck, label: 'Menú' },
                        { id: 'goals', icon: Target, label: 'Metas' },
                        { id: 'subscription', icon: CreditCard, label: 'Planes' },
                        { id: 'profile', icon: User, label: 'Perfil' },
                        { id: 'logout', icon: LogOut, label: 'Salir', color: 'text-red-500' },
                    ]).map((item: any) => {
                        const isActive = activeTab === item.id;
                        const isLogout = item.id === 'logout';
                        const isDisabled = !isProfileComplete && item.id !== 'profile' && !isLogout;
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.id}
                                aria-label={item.label}
                                aria-current={isActive ? "page" : undefined}
                                onClick={() => {
                                    if (isLogout) {
                                        onLogout();
                                    } else if (!isDisabled) {
                                        setActiveTab(item.id);
                                    }
                                }}
                                disabled={isDisabled}
                                className={`flex flex-col items-center gap-1.5 transition-all outline-none shrink-0 snap-center w-16 ${isActive ? 'text-nutrity-primary' : (item.color || 'text-nutrity-gray-text opacity-60')} ${isDisabled ? "opacity-30 cursor-not-allowed" : ""}`}
                            >
                                <div className={`p-2 rounded-xl transition-colors ${isActive ? 'bg-nutrity-accent/20 text-nutrity-accent' : (isLogout ? 'bg-red-50' : '')}`}>
                                    <Icon className={`w-6 h-6 ${isLogout ? 'text-red-500' : ''}`} />
                                </div>
                                <span className={`text-[9px] font-bold uppercase tracking-wide truncate max-w-full text-center ${isLogout ? 'text-red-500' : ''}`}>{item.label}</span>
                            </button>
                        );
                    })}
                </div>
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent" />
                {/* CSS to hide scrollbar explicitly for older browsers if needed */}
                <style dangerouslySetInnerHTML={{
                    __html: `
                    .hide-scroll-indicator::-webkit-scrollbar { display: none; }
                    .hide-scroll-indicator { -ms-overflow-style: none; scrollbar-width: none; }
                `}} />
            </nav>
        </div>
    );
}
