"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
    GraduationCap,
    Play,
    BookOpen,
    ArrowLeft,
    ArrowUpRight,
    CheckCircle2,
    Download,
    FileText,
    Lock,
    Users,
    Calendar,
    MessageSquare,
    Clock,
} from "lucide-react";
import * as dbService from "@/actions/db-actions";
import { LessonAssignment } from "../../LessonAssignment";
import { LessonQuiz } from "../../LessonQuiz";
import { trackEvent } from "@/lib/analytics";
import { educationalHealthCopy } from "@/lib/educational-copy";
import { Course, Lesson } from "@/lib/types";
import { getDirectImageUrl } from "@/lib/utils";
import {
    canAccessCourseCard,
    canAccessCourseByPlan,
    requiredPlanLabelForLevel,
    isLessonDripUnlocked,
    getVideoEmbedUrl,
} from "@/lib/academy";
import { AcademyCommunityView } from "../../academy/AcademyCommunityView";
import { AcademyEbooksView } from "../../academy/AcademyEbooksView";
import { AcademyCalendarView } from "../../academy/AcademyCalendarView";
import { AcademyMembersView } from "../../academy/AcademyMembersView";

export type SkoolTabKey = "community" | "courses" | "ebooks" | "calendar" | "members";

export interface AcademyLesson extends Lesson {
    moduleTitle?: string | null;
    dripDays?: number | null;
}

export interface AcademyCourse extends Course {
    sortOrder?: number | null;
    lessons?: AcademyLesson[];
}

export interface AcademyUser {
    id?: string;
    uid?: string;
    createdAt?: string | Date | null;
    role?: string | null;
    profile?: {
        plan?: string | null;
        role?: string | null;
        createdAt?: string | Date | null;
    } | null;
}

export interface AcademySubmission {
    id?: string;
    assignmentId: string;
    [key: string]: unknown;
}

export interface AcademyQuizAttempt {
    id?: string;
    quizId: string;
    [key: string]: unknown;
}

export interface DashboardAcademyTabProps {
    courses: AcademyCourse[];
    lessonProgress: Record<string, boolean>;
    selectedCourse: AcademyCourse | null;
    user: AcademyUser | null;
    setActiveLesson: (lesson: AcademyLesson | null) => void;
    activeLesson: AcademyLesson | null;
    setSelectedCourse: (course: AcademyCourse | null) => void;
    setLessonProgress: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
    userSubmissions: AcademySubmission[];
    userQuizAttempts: AcademyQuizAttempt[];
}

const educationalCopy = educationalHealthCopy;

function inferCourseLevel(course: AcademyCourse): number {
    if (typeof course.sortOrder === "number" && course.sortOrder > 0) {
        return course.sortOrder;
    }
    const t = course.title.toLowerCase();
    if (t.includes("método 50") || t.includes("metodo 50") || t.includes("curso 1")) return 1;
    if (t.includes("código vitalidad") || t.includes("codigo vitalidad") || t.includes("curso 2")) return 2;
    if (t.includes("escudo de fibra") || t.includes("curso 3")) return 3;
    if (t.includes("microbiota") || t.includes("curso 4")) return 4;
    if (t.includes("ayuno") || t.includes("curso 5")) return 5;
    if (t.includes("mantenimiento") || t.includes("curso 6")) return 6;
    if (t.includes("bioquímica") || t.includes("bioquimica") || t.includes("curso 7")) return 7;
    if (t.includes("psico") || t.includes("curso 8")) return 8;
    return 1;
}

function formatUnlockDate(isoDate: string | null): string {
    if (!isoDate) return "próximamente";
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return "próximamente";
    return new Intl.DateTimeFormat("es-BO", { dateStyle: "medium" }).format(d);
}

const NAV_ITEMS: Array<{ key: SkoolTabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: "community", label: "Comunidad", icon: MessageSquare },
    { key: "courses", label: "Cursos", icon: GraduationCap },
    { key: "ebooks", label: "eBooks", icon: BookOpen },
    { key: "calendar", label: "Calendario", icon: Calendar },
    { key: "members", label: "Miembros", icon: Users },
];

export function DashboardAcademyTab({
    courses,
    lessonProgress,
    selectedCourse,
    user,
    setActiveLesson,
    activeLesson,
    setSelectedCourse,
    setLessonProgress,
    userSubmissions,
    userQuizAttempts,
}: DashboardAcademyTabProps) {
    const prefersReducedMotion = useReducedMotion();
    const [activeSubTab, setActiveSubTab] = useState<SkoolTabKey>("courses");
    const [isVideoPlaying, setIsVideoPlaying] = useState(false);
    const [togglingProgress, setTogglingProgress] = useState(false);

    useEffect(() => {
        setIsVideoPlaying(false);
    }, [activeLesson?.id]);

    const userPlan = user?.profile?.plan || "FREE";
    const userRole = user?.role || user?.profile?.role || "USER";
    const userCreatedAt = user?.createdAt || user?.profile?.createdAt || null;
    const userId = user?.id || user?.uid || "";

    const totalLessons = courses.reduce((acc, course) => acc + (course.lessons?.length || 0), 0);
    const completedLessons = Object.values(lessonProgress).filter(Boolean).length;
    const globalProgress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    const sortedCourses = useMemo(() => {
        return [...courses].sort((a, b) => {
            const aOrder = typeof a.sortOrder === "number" ? a.sortOrder : inferCourseLevel(a);
            const bOrder = typeof b.sortOrder === "number" ? b.sortOrder : inferCourseLevel(b);
            return aOrder - bOrder;
        });
    }, [courses]);

    const sortedLessons = useMemo(() => {
        if (!selectedCourse?.lessons) return [];
        return [...selectedCourse.lessons].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }, [selectedCourse]);

    const groupedModules = useMemo(() => {
        const groups: Array<{ title: string; lessons: Array<{ lesson: AcademyLesson; globalIndex: number }> }> = [];
        const map = new Map<string, Array<{ lesson: AcademyLesson; globalIndex: number }>>();

        sortedLessons.forEach((lesson, idx) => {
            const modTitle = lesson.moduleTitle?.trim() || "Módulo principal";
            if (!map.has(modTitle)) {
                const arr: Array<{ lesson: AcademyLesson; globalIndex: number }> = [];
                map.set(modTitle, arr);
                groups.push({ title: modTitle, lessons: arr });
            }
            map.get(modTitle)?.push({ lesson, globalIndex: idx });
        });
        return groups;
    }, [sortedLessons]);

    const videoInfo = getVideoEmbedUrl(activeLesson?.videoUrl);

    const handleToggleComplete = async () => {
        if (!activeLesson || togglingProgress) return;
        const nextCompleted = !Boolean(lessonProgress[activeLesson.id]);
        setTogglingProgress(true);
        try {
            if (userId) {
                await dbService.toggleLessonProgress(userId, activeLesson.id, nextCompleted);
            } else if (nextCompleted) {
                await dbService.markLessonVideoWatched(activeLesson.id);
            }
            setLessonProgress((prev) => ({ ...prev, [activeLesson.id]: nextCompleted }));
            if (nextCompleted) {
                trackEvent("academy_unit_completed", { unitType: "lesson" });
            }
        } finally {
            setTogglingProgress(false);
        }
    };

    return (
        <motion.div
            key="academy"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
        >
            {/* Header Academia */}
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="space-y-1">
                    <h2 className="font-display text-3xl font-bold text-[#17324d]">
                        Academia Nutrity Global
                    </h2>
                    <p className="text-sm text-[#17324d]/70">
                        Comunidad, cursos guiados, eBooks y sesiones en vivo para tus hábitos cotidianos.
                    </p>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-[#17324d]/10 bg-white px-4 py-2.5 shadow-sm">
                    <div className="h-2.5 w-28 overflow-hidden rounded-full bg-[#fbf8f1] sm:w-36">
                        <div
                            className="h-full bg-[#2f6b5d] transition-all duration-700"
                            style={{ width: `${globalProgress}%` }}
                        />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#17324d]">
                        {globalProgress}% Global
                    </span>
                </div>
            </div>

            {/* Navegación tipo Skool */}
            {!selectedCourse ? (
                <nav
                    aria-label="Secciones de la Academia"
                    className="flex gap-2 overflow-x-auto rounded-2xl border border-[#17324d]/10 bg-white p-1.5 shadow-sm"
                >
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeSubTab === item.key;
                        return (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => setActiveSubTab(item.key)}
                                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                                    isActive
                                        ? "bg-[#17324d] text-white shadow-sm"
                                        : "text-[#17324d]/75 hover:bg-[#fbf8f1] hover:text-[#17324d]"
                                }`}
                            >
                                <Icon className="h-4 w-4" />
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </nav>
            ) : (
                <div className="flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => {
                            setSelectedCourse(null);
                            setActiveLesson(null);
                            setIsVideoPlaying(false);
                        }}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#17324d]/15 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#17324d] transition-colors hover:bg-[#fbf8f1]"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Volver a Cursos
                    </button>
                </div>
            )}

            {/* Sub-vistas cuando NO hay curso abierto */}
            {!selectedCourse && activeSubTab === "community" && <AcademyCommunityView />}
            {!selectedCourse && activeSubTab === "ebooks" && <AcademyEbooksView />}
            {!selectedCourse && activeSubTab === "calendar" && <AcademyCalendarView />}
            {!selectedCourse && activeSubTab === "members" && <AcademyMembersView />}

            {/* Classroom: Catálogo de Cursos */}
            {!selectedCourse && activeSubTab === "courses" && (
                <section className="space-y-5">
                    <div>
                        <p className="text-xs font-black uppercase tracking-[0.2em] text-[#3a6447]">
                            Classroom
                        </p>
                        <h3 className="mt-1 text-2xl font-black text-[#17324d]">Cursos disponibles</h3>
                    </div>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {sortedCourses.map((course) => {
                            const courseLevel = inferCourseLevel(course);
                            const hasAccess = canAccessCourseCard(userPlan, userRole, courseLevel);
                            const requiredLabel = requiredPlanLabelForLevel(courseLevel);
                            const courseLessons = course.lessons || [];
                            const completedInCourse = courseLessons.filter(
                                (l) => Boolean(lessonProgress[l.id])
                            ).length;
                            const coursePct =
                                courseLessons.length > 0
                                    ? Math.round((completedInCourse / courseLessons.length) * 100)
                                    : 0;

                            return (
                                <article
                                    key={course.id}
                                    className="flex flex-col overflow-hidden rounded-2xl border border-[#17324d]/10 bg-white shadow-sm transition-all hover:border-[#2f6b5d]/40 hover:shadow-md"
                                >
                                    <div className="relative h-48 w-full overflow-hidden bg-[#fbf8f1]">
                                        <img
                                            src={
                                                course.thumbnail
                                                    ? getDirectImageUrl(course.thumbnail)
                                                    : "/food-placeholder.svg"
                                            }
                                            alt={educationalCopy(course.title)}
                                            loading="lazy"
                                            onError={(e) => {
                                                e.currentTarget.src = "/food-placeholder.svg";
                                            }}
                                            className="h-full w-full object-cover"
                                        />
                                        <div className="absolute right-3 top-3 flex gap-2">
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm ${
                                                    hasAccess
                                                        ? "bg-[#2f6b5d] text-white"
                                                        : "bg-[#17324d]/90 text-[#ffcc00]"
                                                }`}
                                            >
                                                {hasAccess ? (
                                                    <>Incluido en tu plan</>
                                                ) : (
                                                    <>
                                                        <Lock className="h-3 w-3" />
                                                        Bloqueado · Requiere {requiredLabel}
                                                    </>
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-1 flex-col p-6">
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-[#3a6447]">
                                            {course.category || "Ruta educativa"}
                                        </p>
                                        <h4 className="mt-1 text-xl font-bold text-[#17324d]">
                                            {educationalCopy(course.title)}
                                        </h4>
                                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#17324d]/75">
                                            {educationalCopy(course.description)}
                                        </p>

                                        {/* Progreso del curso */}
                                        <div className="mt-4 space-y-1.5">
                                            <div className="flex items-center justify-between text-xs font-semibold text-[#17324d]/70">
                                                <span>
                                                    {courseLessons.length} lecciones
                                                </span>
                                                <span>{coursePct}% completado</span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#fbf8f1]">
                                                <div
                                                    className="h-full bg-[#2f6b5d] transition-all duration-500"
                                                    style={{ width: `${coursePct}%` }}
                                                />
                                            </div>
                                        </div>

                                        <div className="mt-auto pt-5">
                                            {!hasAccess ? (
                                                <button
                                                    type="button"
                                                    disabled
                                                    className="inline-flex min-h-[44px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-[#17324d]/15 bg-[#fbf8f1] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#17324d]/50"
                                                >
                                                    <Lock className="h-3.5 w-3.5" />
                                                    Requiere {requiredLabel}
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        const detailed = (await dbService.getCourseWithLessons(
                                                            course.id
                                                        )) as AcademyCourse | null;
                                                        trackEvent("academy_unit_started", {
                                                            unitType: "guided",
                                                        });
                                                        if (detailed) {
                                                            setSelectedCourse(detailed);
                                                            const ordered = [...(detailed.lessons || [])].sort(
                                                                (a, b) => (a.order ?? 0) - (b.order ?? 0)
                                                            );
                                                            if (ordered.length > 0) {
                                                                setActiveLesson(ordered[0]);
                                                            }
                                                        }
                                                    }}
                                                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#17324d] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-[#2f6b5d]"
                                                >
                                                    <Play className="h-3.5 w-3.5" />
                                                    Abrir curso
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* Vista interna de Curso + Lección */}
            {selectedCourse && (
                <div className="grid gap-8 lg:grid-cols-3">
                    {/* Columna principal de la lección */}
                    <div className="space-y-6 lg:col-span-2">
                        {/* Reproductor diferido */}
                        <div className="relative aspect-video overflow-hidden rounded-3xl bg-[#17324d] shadow-xl">
                            {activeLesson && videoInfo.embedUrl && isVideoPlaying ? (
                                videoInfo.type === "direct" ? (
                                    <video
                                        src={videoInfo.embedUrl}
                                        controls
                                        autoPlay
                                        className="h-full w-full object-contain"
                                    />
                                ) : (
                                    <iframe
                                        src={videoInfo.embedUrl}
                                        title={activeLesson.title || "Video de la lección"}
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                        className="h-full w-full border-0"
                                    />
                                )
                            ) : (
                                <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center text-white">
                                    {selectedCourse.thumbnail && (
                                        <img
                                            src={getDirectImageUrl(selectedCourse.thumbnail)}
                                            alt={educationalCopy(selectedCourse.title)}
                                            loading="lazy"
                                            onError={(e) => {
                                                e.currentTarget.src = "/food-placeholder.svg";
                                            }}
                                            className="absolute inset-0 h-full w-full object-cover opacity-25"
                                        />
                                    )}
                                    <div className="relative z-10 max-w-md space-y-4">
                                        <p className="text-[11px] font-bold uppercase tracking-widest text-[#ffcc00]">
                                            {activeLesson?.moduleTitle?.trim() || "Módulo principal"}
                                        </p>
                                        <h3 className="text-xl font-bold sm:text-2xl">
                                            {activeLesson
                                                ? educationalCopy(activeLesson.title)
                                                : educationalCopy(selectedCourse.title)}
                                        </h3>
                                        {videoInfo.embedUrl ? (
                                            <button
                                                type="button"
                                                onClick={() => setIsVideoPlaying(true)}
                                                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#ffcc00] px-6 py-3 text-xs font-black uppercase tracking-widest text-[#17324d] shadow-lg transition-transform hover:scale-[1.02]"
                                            >
                                                <Play className="h-4 w-4 fill-current" />
                                                Reproducir video
                                            </button>
                                        ) : (
                                            <p className="text-xs text-white/75">
                                                Esta lección se enfoca en lectura práctica y actividades.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Información y botón Marcar como completada */}
                        <div className="space-y-4 rounded-2xl border border-[#17324d]/10 bg-white p-6 shadow-sm">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                <div className="space-y-1">
                                    <h3 className="text-xl font-bold text-[#17324d]">
                                        {activeLesson
                                            ? educationalCopy(activeLesson.title)
                                            : educationalCopy(selectedCourse.title)}
                                    </h3>
                                    <p className="text-sm leading-relaxed text-[#17324d]/75">
                                        {educationalCopy(
                                            activeLesson?.description || selectedCourse.description
                                        )}
                                    </p>
                                </div>

                                {activeLesson && (
                                    <button
                                        type="button"
                                        disabled={togglingProgress}
                                        onClick={handleToggleComplete}
                                        className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                                            lessonProgress[activeLesson.id]
                                                ? "bg-[#3a6447] text-white"
                                                : "bg-[#2f6b5d] text-white hover:bg-[#3a6447]"
                                        } disabled:opacity-50`}
                                    >
                                        <CheckCircle2 className="h-4 w-4" />
                                        {lessonProgress[activeLesson.id]
                                            ? "Completada"
                                            : "Marcar como completada"}
                                    </button>
                                )}
                            </div>

                            {activeLesson?.videoInstructions && (
                                <div className="rounded-xl border border-[#17324d]/10 bg-[#fbf8f1] p-4">
                                    <h4 className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#3a6447]">
                                        <Play className="h-3.5 w-3.5" />
                                        Indicaciones del video
                                    </h4>
                                    <p className="text-sm text-[#17324d]/80">
                                        {educationalCopy(activeLesson.videoInstructions)}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Descargas seguras */}
                        {(activeLesson?.presentationUrl || activeLesson?.pdfUrl) && (
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                {activeLesson.presentationUrl && (
                                    <div className="flex flex-col items-start gap-3 rounded-2xl border border-[#17324d]/10 bg-white p-5 shadow-sm">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2f6fed]/10 text-[#2f6fed]">
                                            <BookOpen className="h-5 w-5" />
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="text-sm font-bold text-[#17324d]">
                                                Presentación de la lección
                                            </h4>
                                            {activeLesson.presentationInstructions && (
                                                <p className="mt-1 text-xs leading-relaxed text-[#17324d]/70">
                                                    {educationalCopy(activeLesson.presentationInstructions)}
                                                </p>
                                            )}
                                        </div>
                                        <a
                                            href={`/api/academic/download?lessonId=${activeLesson.id}&type=presentation`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#2f6fed]/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#2f6fed] transition-colors hover:bg-[#2f6fed]/20"
                                        >
                                            <ArrowUpRight className="h-4 w-4" />
                                            Ver presentación
                                        </a>
                                    </div>
                                )}

                                {activeLesson.pdfUrl && (
                                    <div className="flex flex-col items-start gap-3 rounded-2xl border border-[#17324d]/10 bg-white p-5 shadow-sm">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2f6b5d]/10 text-[#2f6b5d]">
                                            <FileText className="h-5 w-5" />
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="text-sm font-bold text-[#17324d]">
                                                Recurso PDF adicional
                                            </h4>
                                            {activeLesson.pdfInstructions && (
                                                <p className="mt-1 text-xs leading-relaxed text-[#17324d]/70">
                                                    {educationalCopy(activeLesson.pdfInstructions)}
                                                </p>
                                            )}
                                        </div>
                                        <a
                                            href={`/api/academic/download?lessonId=${activeLesson.id}&type=pdf`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#2f6b5d]/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#2f6b5d] transition-colors hover:bg-[#2f6b5d]/20"
                                        >
                                            <Download className="h-4 w-4" />
                                            Descargar PDF
                                        </a>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeLesson?.assignment && (
                            <LessonAssignment
                                lessonId={activeLesson.id}
                                assignment={activeLesson.assignment}
                                userId={userId}
                                existingSubmission={userSubmissions.find(
                                    (s) => s.assignmentId === activeLesson.assignment?.title || s.assignmentId === activeLesson.id
                                ) as never}
                            />
                        )}

                        {activeLesson?.quiz && (
                            <LessonQuiz
                                lessonId={activeLesson.id}
                                quiz={activeLesson.quiz}
                                userId={userId}
                                existingAttempts={userQuizAttempts as never}
                            />
                        )}
                    </div>

                    {/* Columna derecha: Módulos y Lecciones */}
                    <aside className="space-y-5">
                        <h3 className="font-display text-lg font-bold text-[#17324d]">
                            Contenido del curso
                        </h3>

                        <div className="space-y-5">
                            {groupedModules.map((mod) => (
                                <div key={mod.title} className="space-y-2.5">
                                    <h4 className="text-xs font-black uppercase tracking-widest text-[#3a6447]">
                                        {mod.title}
                                    </h4>
                                    <div className="space-y-2.5">
                                        {mod.lessons.map(({ lesson, globalIndex }) => {
                                            const courseLevel = inferCourseLevel(selectedCourse);
                                            const planAllowed = canAccessCourseByPlan(
                                                userPlan,
                                                userRole,
                                                courseLevel,
                                                globalIndex,
                                                lesson.isFree
                                            );
                                            const dripStatus = isLessonDripUnlocked(
                                                lesson.dripDays ?? 0,
                                                userCreatedAt,
                                                userRole
                                            );
                                            const isCompleted = Boolean(lessonProgress[lesson.id]);
                                            const isActive = activeLesson?.id === lesson.id;
                                            const isLocked = !planAllowed || !dripStatus.unlocked;

                                            return (
                                                <button
                                                    key={lesson.id}
                                                    type="button"
                                                    disabled={isLocked}
                                                    onClick={() => {
                                                        if (!isLocked) {
                                                            setActiveLesson(lesson);
                                                        }
                                                    }}
                                                    className={`flex min-h-[44px] w-full items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                                                        isLocked
                                                            ? "cursor-not-allowed border-[#17324d]/10 bg-[#fbf8f1] opacity-65"
                                                            : isActive
                                                              ? "border-[#2f6b5d] bg-white ring-2 ring-[#2f6b5d]/25"
                                                              : isCompleted
                                                                ? "border-[#3a6447]/30 bg-[#3a6447]/5 hover:border-[#3a6447]"
                                                                : "border-[#17324d]/10 bg-white hover:border-[#2f6b5d]/40"
                                                    }`}
                                                >
                                                    <span
                                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                                                            isLocked
                                                                ? "bg-[#17324d]/10 text-[#17324d]/50"
                                                                : isCompleted
                                                                  ? "bg-[#3a6447] text-white"
                                                                  : isActive
                                                                    ? "bg-[#17324d] text-white"
                                                                    : "bg-[#fbf8f1] text-[#17324d]"
                                                        }`}
                                                    >
                                                        {isLocked ? (
                                                            <Lock className="h-4 w-4" />
                                                        ) : isCompleted ? (
                                                            <CheckCircle2 className="h-4 w-4" />
                                                        ) : (
                                                            globalIndex + 1
                                                        )}
                                                    </span>

                                                    <div className="min-w-0 flex-1">
                                                        <p
                                                            className={`text-sm font-bold leading-snug ${
                                                                isCompleted && !isLocked
                                                                    ? "text-[#17324d]/70 line-through"
                                                                    : "text-[#17324d]"
                                                            }`}
                                                        >
                                                            {educationalCopy(lesson.title)}
                                                        </p>
                                                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                                                            <span className="text-[#17324d]/55">
                                                                {lesson.duration || "15 min"}
                                                            </span>
                                                            {!planAllowed && (
                                                                <span className="rounded-md bg-[#ffcc00]/30 px-2 py-0.5 text-[#17324d]">
                                                                    Plan {requiredPlanLabelForLevel(courseLevel)}
                                                                </span>
                                                            )}
                                                            {planAllowed && !dripStatus.unlocked && (
                                                                <span className="inline-flex items-center gap-1 rounded-md bg-[#17324d]/10 px-2 py-0.5 text-[#17324d]">
                                                                    <Clock className="h-3 w-3" />
                                                                    Disponible {formatUnlockDate(dripStatus.unlockDate)}
                                                                </span>
                                                            )}
                                                            {!isLocked && lesson.isFree && (
                                                                <span className="rounded-md bg-[#3a6447]/15 px-2 py-0.5 text-[#3a6447]">
                                                                    Gratis
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </aside>
                </div>
            )}
        </motion.div>
    );
}
