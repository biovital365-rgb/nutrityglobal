"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
    Loader2,
    Pencil,
    Trash2,
    Save,
    X,
    Plus,
    Upload,
    BookOpen,
    Calendar,
    MessageSquare,
    GraduationCap,
    EyeOff,
    Eye,
} from "lucide-react";
import { Course, Lesson } from "@/lib/types";
import { getDirectImageUrl } from "@/lib/utils";
import { FieldInput } from "./shared";
import {
    getAdminEbooks,
    saveEbook,
    deleteEbook,
    getAdminAcademyEvents,
    saveAcademyEvent,
    deleteAcademyEvent,
    getAcademyMembersOverview,
    updateAcademySettings,
    uploadAcademyAsset,
} from "@/actions/skool-actions";
import { formatEbookPrice, DEFAULT_COMMUNITY_RULES } from "@/lib/academy";
import { AcademyCommunityView } from "../academy/AcademyCommunityView";

type AdminAcademySubTab = "courses" | "ebooks" | "calendar" | "community";

type AdminLesson = Lesson & {
    moduleTitle?: string | null;
    dripDays?: number | null;
};

type AdminCourse = Course & {
    sortOrder?: number | null;
    lessons?: AdminLesson[];
    deletedAt?: string | Date | null;
};

interface AdminEbook {
    id?: string;
    title: string;
    description: string;
    coverUrl: string;
    fileUrl: string;
    priceCents: number;
    currency: string;
    isPublished: boolean;
}

interface AdminEvent {
    id?: string;
    title: string;
    description: string;
    startsAt: string;
    sprintDay: string;
    meetingUrl: string;
    isPublished: boolean;
}

interface AdminCoursesTabProps {
    courses: AdminCourse[];
    isSaving: boolean;
    showCourseModal: boolean;
    editingCourse: Partial<AdminCourse>;
    onEdit: (course: AdminCourse) => void;
    onDelete: (id: string, name: string) => void;
    onRestore: (id: string) => void;
    onCloseModal: () => void;
    onSave: (e: React.FormEvent) => Promise<void>;
    setEditingCourse: React.Dispatch<React.SetStateAction<Partial<AdminCourse>>>;
}

function toDatetimeLocalValue(input: string | Date | undefined): string {
    if (!input) return "";
    const d = new Date(input);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminCoursesTab({
    courses,
    isSaving,
    showCourseModal,
    editingCourse,
    onEdit,
    onDelete,
    onRestore,
    onCloseModal,
    onSave,
    setEditingCourse,
}: AdminCoursesTabProps) {
    const prefersReducedMotion = useReducedMotion();
    const [subTab, setSubTab] = useState<AdminAcademySubTab>("courses");
    const [uploadingKey, setUploadingKey] = useState<string | null>(null);
    const [statusBanner, setStatusBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

    // ─── eBooks State ────────────────────────────────────────────────────────
    const [ebooks, setEbooks] = useState<AdminEbook[]>([]);
    const [loadingEbooks, setLoadingEbooks] = useState(false);
    const [editingEbook, setEditingEbook] = useState<AdminEbook | null>(null);
    const [savingEbook, setSavingEbook] = useState(false);

    // ─── Calendar State ──────────────────────────────────────────────────────
    const [events, setEvents] = useState<Array<AdminEvent & { id: string }>>([]);
    const [loadingEvents, setLoadingEvents] = useState(false);
    const [editingEvent, setEditingEvent] = useState<AdminEvent | null>(null);
    const [savingEvent, setSavingEvent] = useState(false);

    // ─── Community & Leaderboard Settings ────────────────────────────────────
    const [leaderboardEnabled, setLeaderboardEnabled] = useState(false);
    const [communityRules, setCommunityRules] = useState(DEFAULT_COMMUNITY_RULES);
    const [loadingSettings, setLoadingSettings] = useState(false);
    const [savingSettings, setSavingSettings] = useState(false);

    const handleAssetUpload = async (
        file: File,
        key: string,
        onUploaded: (url: string) => void
    ) => {
        setUploadingKey(key);
        setStatusBanner(null);
        try {
            const fd = new FormData();
            fd.append("file", file);
            const res = await uploadAcademyAsset(fd);
            if (res?.error) {
                setStatusBanner({ type: "err", text: res.error });
                return;
            }
            if (res?.url) {
                onUploaded(res.url);
                setStatusBanner({ type: "ok", text: "Archivo subido correctamente." });
            }
        } catch (err) {
            setStatusBanner({
                type: "err",
                text: err instanceof Error ? err.message : "Error al subir el archivo.",
            });
        } finally {
            setUploadingKey(null);
        }
    };

    const loadEbooks = useCallback(async () => {
        setLoadingEbooks(true);
        try {
            const list = await getAdminEbooks();
            setEbooks(
                (list || []).map((eb) => ({
                    id: eb.id,
                    title: eb.title,
                    description: eb.description,
                    coverUrl: eb.coverUrl,
                    fileUrl: eb.fileUrl,
                    priceCents: eb.priceCents,
                    currency: eb.currency,
                    isPublished: eb.isVisible,
                }))
            );
        } catch (err) {
            setStatusBanner({
                type: "err",
                text: err instanceof Error ? err.message : "No se pudieron cargar los eBooks.",
            });
        } finally {
            setLoadingEbooks(false);
        }
    }, []);

    const loadEvents = useCallback(async () => {
        setLoadingEvents(true);
        try {
            const list = await getAdminAcademyEvents();
            const mapped = ((list || []) as Array<{
                id: string;
                title: string;
                description?: string | null;
                startsAt: string | Date;
                sprintDay?: number | null;
                meetingUrl?: string | null;
                isPublished?: boolean;
            }>).map((ev) => ({
                id: ev.id,
                title: ev.title,
                description: ev.description || "",
                startsAt: toDatetimeLocalValue(ev.startsAt),
                sprintDay: typeof ev.sprintDay === "number" ? String(ev.sprintDay) : "",
                meetingUrl: ev.meetingUrl || "",
                isPublished: ev.isPublished ?? true,
            }));
            setEvents(mapped);
        } catch (err) {
            setStatusBanner({
                type: "err",
                text: err instanceof Error ? err.message : "No se pudieron cargar los eventos.",
            });
        } finally {
            setLoadingEvents(false);
        }
    }, []);

    const loadSettings = useCallback(async () => {
        setLoadingSettings(true);
        try {
            const overview = await getAcademyMembersOverview();
            setLeaderboardEnabled(Boolean(overview?.leaderboardEnabled));
            setCommunityRules(overview?.communityRules || DEFAULT_COMMUNITY_RULES);
        } catch (err) {
            setStatusBanner({
                type: "err",
                text: err instanceof Error ? err.message : "No se pudo cargar la configuración.",
            });
        } finally {
            setLoadingSettings(false);
        }
    }, []);

    useEffect(() => {
        if (subTab === "ebooks") void loadEbooks();
        if (subTab === "calendar") void loadEvents();
        if (subTab === "community") void loadSettings();
    }, [subTab, loadEbooks, loadEvents, loadSettings]);

    const handleSaveEbook = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingEbook) return;
        setSavingEbook(true);
        setStatusBanner(null);
        try {
            await saveEbook({
                id: editingEbook.id,
                title: editingEbook.title,
                description: editingEbook.description,
                coverUrl: editingEbook.coverUrl,
                fileUrl: editingEbook.fileUrl,
                priceCents: editingEbook.priceCents,
                currency: editingEbook.currency,
                isVisible: editingEbook.isPublished,
            });
            setEditingEbook(null);
            setStatusBanner({ type: "ok", text: "eBook guardado correctamente." });
            await loadEbooks();
        } catch (err) {
            setStatusBanner({
                type: "err",
                text: err instanceof Error ? err.message : "No se pudo guardar el eBook.",
            });
        } finally {
            setSavingEbook(false);
        }
    };

    const handleToggleEbookVisibility = async (ebook: AdminEbook) => {
        setStatusBanner(null);
        try {
            await saveEbook({
                id: ebook.id,
                title: ebook.title,
                description: ebook.description,
                coverUrl: ebook.coverUrl,
                fileUrl: ebook.fileUrl,
                priceCents: ebook.priceCents,
                currency: ebook.currency,
                isVisible: !ebook.isPublished,
            });
            await loadEbooks();
        } catch (err) {
            setStatusBanner({
                type: "err",
                text: err instanceof Error ? err.message : "No se pudo actualizar la visibilidad.",
            });
        }
    };

    const handleDeleteEbook = async (id: string) => {
        setStatusBanner(null);
        try {
            await deleteEbook(id);
            await loadEbooks();
        } catch (err) {
            setStatusBanner({
                type: "err",
                text: err instanceof Error ? err.message : "No se pudo ocultar/eliminar el eBook.",
            });
        }
    };

    const handleSaveEvent = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingEvent) return;
        setSavingEvent(true);
        setStatusBanner(null);
        try {
            await saveAcademyEvent({
                id: editingEvent.id,
                title: editingEvent.title,
                description: editingEvent.description,
                startsAt: new Date(editingEvent.startsAt).toISOString(),
                sprintDay: editingEvent.sprintDay ? parseInt(editingEvent.sprintDay, 10) : null,
                meetingUrl: editingEvent.meetingUrl,
                isPublished: editingEvent.isPublished,
            });
            setEditingEvent(null);
            setStatusBanner({ type: "ok", text: "Evento guardado correctamente." });
            await loadEvents();
        } catch (err) {
            setStatusBanner({
                type: "err",
                text: err instanceof Error ? err.message : "No se pudo guardar el evento.",
            });
        } finally {
            setSavingEvent(false);
        }
    };

    const handleDeleteEvent = async (id: string) => {
        setStatusBanner(null);
        try {
            await deleteAcademyEvent(id);
            await loadEvents();
        } catch (err) {
            setStatusBanner({
                type: "err",
                text: err instanceof Error ? err.message : "No se pudo eliminar el evento.",
            });
        }
    };

    const handleSaveCommunitySettings = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingSettings(true);
        setStatusBanner(null);
        try {
            await updateAcademySettings({
                leaderboardEnabled,
                communityRules,
            });
            setStatusBanner({ type: "ok", text: "Configuración de comunidad guardada." });
        } catch (err) {
            setStatusBanner({
                type: "err",
                text: err instanceof Error ? err.message : "No se pudo guardar la configuración.",
            });
        } finally {
            setSavingSettings(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Sub-pestañas de Gestión de Academia */}
            <div className="flex gap-2 overflow-x-auto rounded-2xl border border-[#17324d]/10 bg-white p-1.5 shadow-sm">
                {[
                    { key: "courses" as const, label: "Cursos", icon: GraduationCap },
                    { key: "ebooks" as const, label: "eBooks", icon: BookOpen },
                    { key: "calendar" as const, label: "Calendario", icon: Calendar },
                    { key: "community" as const, label: "Comunidad & Líderes", icon: MessageSquare },
                ].map((tab) => {
                    const Icon = tab.icon;
                    const active = subTab === tab.key;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setSubTab(tab.key)}
                            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                                active
                                    ? "bg-[#17324d] text-white shadow-sm"
                                    : "text-[#17324d]/75 hover:bg-[#fbf8f1]"
                            }`}
                        >
                            <Icon className="h-4 w-4" />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {statusBanner && (
                <div
                    className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                        statusBanner.type === "ok"
                            ? "border-[#3a6447]/30 bg-[#3a6447]/10 text-[#3a6447]"
                            : "border-red-200 bg-red-50 text-red-700"
                    }`}
                >
                    {statusBanner.text}
                </div>
            )}

            {/* ─── SUB-TAB: CURSOS ───────────────────────────────────────────── */}
            {subTab === "courses" && (
                <motion.div
                    key="courses-table"
                    initial={prefersReducedMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                >
                    <div className="nutrity-card overflow-hidden bg-white shadow-xl shadow-slate-200/50">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="bg-slate-50/50 text-[10px] font-bold uppercase tracking-widest text-[#17324d]/60">
                                        <th className="px-6 py-4">Orden</th>
                                        <th className="px-6 py-4">Imagen</th>
                                        <th className="px-6 py-4">Título</th>
                                        <th className="px-6 py-4">Categoría</th>
                                        <th className="px-6 py-4">Precio</th>
                                        <th className="px-6 py-4 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-nutrity-border">
                                    {courses.map((course) => (
                                        <tr
                                            key={course.id}
                                            className={`group transition-colors hover:bg-[#fbf8f1] ${
                                                course.deletedAt ? "opacity-50" : ""
                                            }`}
                                        >
                                            <td className="px-6 py-4 text-xs font-bold text-[#17324d]/70">
                                                #{course.sortOrder ?? 1}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="h-10 w-16 overflow-hidden rounded-xl bg-[#fbf8f1]">
                                                    <img
                                                        src={getDirectImageUrl(course.thumbnail)}
                                                        loading="lazy"
                                                        className="h-full w-full object-cover"
                                                        alt={course.title}
                                                        onError={(e) => {
                                                            e.currentTarget.src = "/food-placeholder.svg";
                                                        }}
                                                    />
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm font-bold text-[#17324d]">
                                                {course.title}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="rounded-lg bg-[#2f6b5d]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#2f6b5d]">
                                                    {course.category}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm font-bold text-[#17324d]">
                                                ${course.price} USD
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex justify-end gap-2">
                                                    {course.deletedAt ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => onRestore(course.id)}
                                                            className="min-h-[44px] rounded-lg bg-[#3a6447]/10 px-3 py-1.5 text-xs font-bold text-[#3a6447] transition-all hover:bg-[#3a6447] hover:text-white"
                                                        >
                                                            Restaurar
                                                        </button>
                                                    ) : (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => onEdit(course)}
                                                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-[#2f6b5d]/10 text-[#2f6b5d] transition-all hover:bg-[#2f6b5d] hover:text-white"
                                                                aria-label={`Editar ${course.title}`}
                                                            >
                                                                <Pencil className="h-4 w-4" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => onDelete(course.id, course.title)}
                                                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-red-50 text-red-500 transition-all hover:bg-red-500 hover:text-white"
                                                                aria-label={`Eliminar ${course.title}`}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* ─── SUB-TAB: EBOOKS ───────────────────────────────────────────── */}
            {subTab === "ebooks" && (
                <div className="space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="text-lg font-bold text-[#17324d]">Gestión de eBooks</h3>
                            <p className="text-xs text-[#17324d]/65">
                                Crea, edita u oculta eBooks sin afectar las compras ya realizadas.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() =>
                                setEditingEbook({
                                    title: "",
                                    description: "",
                                    coverUrl: "",
                                    fileUrl: "",
                                    priceCents: 0,
                                    currency: "USD",
                                    isPublished: true,
                                })
                            }
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#17324d] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#2f6b5d]"
                        >
                            <Plus className="h-4 w-4" />
                            Nuevo eBook
                        </button>
                    </div>

                    {loadingEbooks ? (
                        <div className="flex items-center justify-center py-10 text-[#17324d]/60">
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Cargando eBooks...
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {ebooks.map((ebook) => (
                                <article
                                    key={ebook.id}
                                    className={`flex flex-col rounded-2xl border bg-white p-4 shadow-sm ${
                                        ebook.isPublished ? "border-[#17324d]/10" : "border-amber-300 opacity-75"
                                    }`}
                                >
                                    <div className="mb-3 h-36 overflow-hidden rounded-xl bg-[#fbf8f1]">
                                        <img
                                            src={ebook.coverUrl || "/food-placeholder.svg"}
                                            alt={ebook.title}
                                            loading="lazy"
                                            onError={(e) => {
                                                e.currentTarget.src = "/food-placeholder.svg";
                                            }}
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="rounded-md bg-[#fbf8f1] px-2 py-0.5 text-xs font-bold text-[#2f6b5d]">
                                            {formatEbookPrice(ebook.priceCents, ebook.currency)}
                                        </span>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#17324d]/60">
                                            {ebook.isPublished ? "Publicado" : "Oculto"}
                                        </span>
                                    </div>
                                    <h4 className="mt-2 font-bold text-[#17324d]">{ebook.title}</h4>
                                    <p className="mt-1 line-clamp-2 text-xs text-[#17324d]/70">
                                        {ebook.description}
                                    </p>
                                    <div className="mt-auto flex gap-2 pt-4">
                                        <button
                                            type="button"
                                            onClick={() => setEditingEbook(ebook)}
                                            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2f6b5d]/10 px-3 text-xs font-bold text-[#2f6b5d] hover:bg-[#2f6b5d] hover:text-white"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                            Editar
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleToggleEbookVisibility(ebook)}
                                            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#17324d]/15 px-3 text-xs font-bold text-[#17324d] hover:bg-[#fbf8f1]"
                                            title={ebook.isPublished ? "Ocultar" : "Publicar"}
                                        >
                                            {ebook.isPublished ? (
                                                <EyeOff className="h-4 w-4" />
                                            ) : (
                                                <Eye className="h-4 w-4" />
                                            )}
                                        </button>
                                        {ebook.id && (
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteEbook(ebook.id!)}
                                                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-red-50 px-3 text-red-500 hover:bg-red-500 hover:text-white"
                                                title="Eliminar/Ocultar"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ─── SUB-TAB: CALENDARIO ───────────────────────────────────────── */}
            {subTab === "calendar" && (
                <div className="space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="text-lg font-bold text-[#17324d]">
                                Sesiones en Vivo y Sprint
                            </h3>
                            <p className="text-xs text-[#17324d]/65">
                                Programa sesiones con enlace de reunión y día del sprint.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() =>
                                setEditingEvent({
                                    title: "",
                                    description: "",
                                    startsAt: "",
                                    sprintDay: "",
                                    meetingUrl: "",
                                    isPublished: true,
                                })
                            }
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#17324d] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#2f6b5d]"
                        >
                            <Plus className="h-4 w-4" />
                            Nuevo evento
                        </button>
                    </div>

                    {loadingEvents ? (
                        <div className="flex items-center justify-center py-10 text-[#17324d]/60">
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Cargando eventos...
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {events.map((ev) => (
                                <div
                                    key={ev.id}
                                    className="flex flex-col justify-between gap-3 rounded-2xl border border-[#17324d]/10 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
                                >
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {ev.sprintDay && (
                                                <span className="rounded-md bg-[#ffcc00] px-2 py-0.5 text-[10px] font-black uppercase text-[#17324d]">
                                                    Día {ev.sprintDay}
                                                </span>
                                            )}
                                            <span className="text-xs font-semibold text-[#3a6447]">
                                                {ev.startsAt.replace("T", " ")}
                                            </span>
                                            <span className="text-[10px] font-bold uppercase text-[#17324d]/50">
                                                {ev.isPublished ? "Publicado" : "Borrador"}
                                            </span>
                                        </div>
                                        <h4 className="mt-1 font-bold text-[#17324d]">{ev.title}</h4>
                                        {ev.meetingUrl && (
                                            <p className="text-xs text-[#2f6fed]">{ev.meetingUrl}</p>
                                        )}
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setEditingEvent(ev)}
                                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#2f6b5d]/10 px-3 text-xs font-bold text-[#2f6b5d] hover:bg-[#2f6b5d] hover:text-white"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                            Editar
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteEvent(ev.id)}
                                            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-red-50 px-3 text-red-500 hover:bg-red-500 hover:text-white"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ─── SUB-TAB: COMUNIDAD & LÍDERES ──────────────────────────────── */}
            {subTab === "community" && (
                <div className="space-y-6">
                    <form
                        onSubmit={handleSaveCommunitySettings}
                        className="space-y-4 rounded-2xl border border-[#17324d]/10 bg-white p-6 shadow-sm"
                    >
                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <h3 className="text-lg font-bold text-[#17324d]">
                                    Configuración de Comunidad y Líderes
                                </h3>
                                <p className="text-xs text-[#17324d]/65">
                                    Controla la visibilidad de la tabla de constancia y las normas educativas.
                                </p>
                            </div>
                            {loadingSettings && <Loader2 className="h-4 w-4 animate-spin text-[#17324d]" />}
                        </div>

                        <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#17324d]/15 bg-[#fbf8f1] px-4 py-3">
                            <span className="text-sm font-bold text-[#17324d]">
                                Mostrar tabla de líderes (Reconocimiento a la Constancia)
                            </span>
                            <input
                                type="checkbox"
                                checked={leaderboardEnabled}
                                onChange={(e) => setLeaderboardEnabled(e.target.checked)}
                                className="h-5 w-5 accent-[#2f6b5d]"
                            />
                        </label>

                        <div>
                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#17324d]/70">
                                Reglas de la comunidad
                            </label>
                            <textarea
                                rows={3}
                                value={communityRules}
                                onChange={(e) => setCommunityRules(e.target.value)}
                                className="w-full rounded-xl border border-[#17324d]/15 bg-[#fbf8f1] p-3.5 text-sm text-[#17324d] focus:border-[#2f6b5d] focus:outline-none"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={savingSettings}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#17324d] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#2f6b5d] disabled:opacity-50"
                        >
                            {savingSettings ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Save className="h-4 w-4" />
                            )}
                            Guardar configuración
                        </button>
                    </form>

                    <div className="space-y-2">
                        <h4 className="text-sm font-bold uppercase tracking-wider text-[#3a6447]">
                            Moderación rápida de publicaciones
                        </h4>
                        <AcademyCommunityView />
                    </div>
                </div>
            )}

            {/* ─── MODAL CURSO (con sortOrder, moduleTitle, dripDays y subida segura) ─── */}
            <AnimatePresence>
                {showCourseModal && (
                    <motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                        className="fixed inset-0 z-[200] flex items-center justify-center bg-[#17324d]/60 p-4 backdrop-blur-md"
                    >
                        <motion.div
                            initial={prefersReducedMotion ? false : { scale: 0.95 }}
                            animate={{ scale: 1 }}
                            exit={prefersReducedMotion ? undefined : { scale: 0.95 }}
                            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                        >
                            <div className="flex shrink-0 items-center justify-between border-b border-nutrity-border p-6">
                                <div>
                                    <h3 className="font-display text-xl font-bold text-[#17324d]">
                                        {editingCourse.id ? "Editar Curso" : "Nuevo Curso"}
                                    </h3>
                                    <p className="text-xs font-medium text-[#17324d]/65">
                                        Academia Nutrity Global
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={onCloseModal}
                                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-[#fbf8f1]"
                                >
                                    <X className="h-5 w-5 text-[#17324d]/70" />
                                </button>
                            </div>

                            <form onSubmit={onSave} className="flex-1 space-y-5 overflow-y-auto p-6">
                                <FieldInput
                                    label="Título del Curso"
                                    value={editingCourse.title || ""}
                                    onChange={(v) => setEditingCourse((p) => ({ ...p, title: v }))}
                                    required
                                    placeholder="Hábitos para la salud metabólica"
                                />
                                <FieldInput
                                    label="Descripción"
                                    value={editingCourse.description || ""}
                                    onChange={(v) => setEditingCourse((p) => ({ ...p, description: v }))}
                                    multiline
                                    placeholder="Descripción del curso..."
                                />

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <FieldInput
                                        label="Categoría"
                                        value={editingCourse.category || ""}
                                        onChange={(v) => setEditingCourse((p) => ({ ...p, category: v }))}
                                        placeholder="Bienestar"
                                    />
                                    <FieldInput
                                        label="Precio (USD)"
                                        value={String(editingCourse.price || 0)}
                                        onChange={(v) =>
                                            setEditingCourse((p) => ({ ...p, price: parseFloat(v) || 0 }))
                                        }
                                        type="number"
                                        placeholder="0"
                                    />
                                    <FieldInput
                                        label="Orden (sortOrder)"
                                        value={String(editingCourse.sortOrder ?? 1)}
                                        onChange={(v) =>
                                            setEditingCourse((p) => ({
                                                ...p,
                                                sortOrder: parseInt(v, 10) || 1,
                                            }))
                                        }
                                        type="number"
                                        placeholder="1"
                                    />
                                </div>

                                {/* Thumbnail URL + Subida segura */}
                                <div className="space-y-2">
                                    <FieldInput
                                        label="Thumbnail URL"
                                        value={editingCourse.thumbnail || ""}
                                        onChange={(v) => setEditingCourse((p) => ({ ...p, thumbnail: v }))}
                                        placeholder="https://..."
                                    />
                                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#17324d]/15 bg-[#fbf8f1] px-4 py-2 text-xs font-bold text-[#17324d] hover:bg-[#2f6b5d]/10">
                                        {uploadingKey === "course-thumb" ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Upload className="h-4 w-4" />
                                        )}
                                        Subir portada segura
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                                const f = e.target.files?.[0];
                                                if (f) {
                                                    void handleAssetUpload(f, "course-thumb", (url) =>
                                                        setEditingCourse((p) => ({ ...p, thumbnail: url }))
                                                    );
                                                }
                                            }}
                                        />
                                    </label>
                                </div>

                                <FieldInput
                                    label="Enlace de Pago PayPal (NCP)"
                                    value={editingCourse.paypalUrl || ""}
                                    onChange={(v) => setEditingCourse((p) => ({ ...p, paypalUrl: v }))}
                                    placeholder="https://www.paypal.com/ncp/payment/..."
                                />

                                {/* ─── Lecciones ─── */}
                                <div className="border-t border-nutrity-border pt-6">
                                    <div className="mb-4 flex items-center justify-between">
                                        <div>
                                            <h4 className="text-sm font-bold uppercase tracking-widest text-[#17324d]">
                                                Lecciones del Curso
                                            </h4>
                                            <p className="mt-1 text-xs text-[#17324d]/65">
                                                Incluye módulo, días de liberación (drip) y recursos.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const currentLessons = editingCourse.lessons || [];
                                                if (currentLessons.length >= 12) return;
                                                setEditingCourse((p) => ({
                                                    ...p,
                                                    lessons: [
                                                        ...currentLessons,
                                                        {
                                                            id: crypto.randomUUID(),
                                                            courseId: p.id || "",
                                                            title: `Lección ${currentLessons.length + 1}`,
                                                            description: "",
                                                            videoUrl: "",
                                                            duration: "10 min",
                                                            order: currentLessons.length,
                                                            isFree: false,
                                                            moduleTitle: "Módulo principal",
                                                            dripDays: 0,
                                                        },
                                                    ],
                                                }));
                                            }}
                                            disabled={(editingCourse.lessons?.length || 0) >= 12}
                                            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#2f6b5d]/10 px-3 py-2 text-xs font-bold text-[#2f6b5d] hover:bg-[#2f6b5d] hover:text-white disabled:opacity-50"
                                        >
                                            <Plus className="h-4 w-4" />
                                            Añadir Lección
                                        </button>
                                    </div>

                                    <div className="space-y-4">
                                        {(editingCourse.lessons || []).map((lesson, idx) => (
                                            <div
                                                key={lesson.id}
                                                className="relative space-y-3 rounded-xl border border-[#17324d]/15 bg-[#fbf8f1] p-4"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const newLessons = [...(editingCourse.lessons || [])];
                                                        newLessons.splice(idx, 1);
                                                        setEditingCourse((p) => ({ ...p, lessons: newLessons }));
                                                    }}
                                                    className="absolute right-3 top-3 rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                                                    aria-label="Eliminar lección"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>

                                                <div className="grid grid-cols-1 gap-3 pr-8 sm:grid-cols-2">
                                                    <div>
                                                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-[#17324d]/70">
                                                            Título de la Lección
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={lesson.title || ""}
                                                            onChange={(e) => {
                                                                const newLessons = [...(editingCourse.lessons || [])];
                                                                newLessons[idx] = { ...lesson, title: e.target.value };
                                                                setEditingCourse((p) => ({ ...p, lessons: newLessons }));
                                                            }}
                                                            className="min-h-[44px] w-full rounded-xl border border-[#17324d]/15 bg-white px-3 text-sm"
                                                            required
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-[#17324d]/70">
                                                            Módulo (moduleTitle)
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={lesson.moduleTitle || ""}
                                                            onChange={(e) => {
                                                                const newLessons = [...(editingCourse.lessons || [])];
                                                                newLessons[idx] = {
                                                                    ...lesson,
                                                                    moduleTitle: e.target.value,
                                                                };
                                                                setEditingCourse((p) => ({ ...p, lessons: newLessons }));
                                                            }}
                                                            placeholder="Módulo principal"
                                                            className="min-h-[44px] w-full rounded-xl border border-[#17324d]/15 bg-white px-3 text-sm"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                                    <div>
                                                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-[#17324d]/70">
                                                            Duración
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={lesson.duration || ""}
                                                            onChange={(e) => {
                                                                const newLessons = [...(editingCourse.lessons || [])];
                                                                newLessons[idx] = {
                                                                    ...lesson,
                                                                    duration: e.target.value,
                                                                };
                                                                setEditingCourse((p) => ({ ...p, lessons: newLessons }));
                                                            }}
                                                            className="min-h-[44px] w-full rounded-xl border border-[#17324d]/15 bg-white px-3 text-sm"
                                                            placeholder="10 min"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-[#17324d]/70">
                                                            Drip (días)
                                                        </label>
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            value={lesson.dripDays ?? 0}
                                                            onChange={(e) => {
                                                                const newLessons = [...(editingCourse.lessons || [])];
                                                                newLessons[idx] = {
                                                                    ...lesson,
                                                                    dripDays: parseInt(e.target.value, 10) || 0,
                                                                };
                                                                setEditingCourse((p) => ({ ...p, lessons: newLessons }));
                                                            }}
                                                            className="min-h-[44px] w-full rounded-xl border border-[#17324d]/15 bg-white px-3 text-sm"
                                                        />
                                                    </div>
                                                    <div className="flex items-end">
                                                        <label className="flex min-h-[44px] w-full cursor-pointer items-center gap-2 rounded-xl border border-[#17324d]/15 bg-white px-3 text-xs font-bold text-[#17324d]">
                                                            <input
                                                                type="checkbox"
                                                                checked={Boolean(lesson.isFree)}
                                                                onChange={(e) => {
                                                                    const newLessons = [...(editingCourse.lessons || [])];
                                                                    newLessons[idx] = {
                                                                        ...lesson,
                                                                        isFree: e.target.checked,
                                                                    };
                                                                    setEditingCourse((p) => ({
                                                                        ...p,
                                                                        lessons: newLessons,
                                                                    }));
                                                                }}
                                                                className="h-4 w-4 accent-[#2f6b5d]"
                                                            />
                                                            Gratuita
                                                        </label>
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-[#17324d]/70">
                                                        URL del Video
                                                    </label>
                                                    <input
                                                        type="url"
                                                        value={lesson.videoUrl || ""}
                                                        onChange={(e) => {
                                                            const newLessons = [...(editingCourse.lessons || [])];
                                                            newLessons[idx] = { ...lesson, videoUrl: e.target.value };
                                                            setEditingCourse((p) => ({ ...p, lessons: newLessons }));
                                                        }}
                                                        className="min-h-[44px] w-full rounded-xl border border-[#17324d]/15 bg-white px-3 text-sm"
                                                        placeholder="https://youtube.com/..."
                                                    />
                                                </div>

                                                <div className="space-y-2">
                                                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-[#17324d]/70">
                                                        URL del PDF / Subida segura
                                                    </label>
                                                    <div className="flex flex-col gap-2 sm:flex-row">
                                                        <input
                                                            type="url"
                                                            value={lesson.pdfUrl || ""}
                                                            onChange={(e) => {
                                                                const newLessons = [...(editingCourse.lessons || [])];
                                                                newLessons[idx] = { ...lesson, pdfUrl: e.target.value };
                                                                setEditingCourse((p) => ({
                                                                    ...p,
                                                                    lessons: newLessons,
                                                                }));
                                                            }}
                                                            className="min-h-[44px] flex-1 rounded-xl border border-[#17324d]/15 bg-white px-3 text-sm"
                                                            placeholder="https://..."
                                                        />
                                                        <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#17324d]/15 bg-white px-3 text-xs font-bold text-[#17324d] hover:bg-[#2f6b5d]/10">
                                                            {uploadingKey === `lesson-pdf-${idx}` ? (
                                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                            ) : (
                                                                <Upload className="h-4 w-4" />
                                                            )}
                                                            Subir PDF
                                                            <input
                                                                type="file"
                                                                accept="application/pdf"
                                                                className="hidden"
                                                                onChange={(e) => {
                                                                    const f = e.target.files?.[0];
                                                                    if (f) {
                                                                        void handleAssetUpload(
                                                                            f,
                                                                            `lesson-pdf-${idx}`,
                                                                            (url) => {
                                                                                const newLessons = [
                                                                                    ...(editingCourse.lessons || []),
                                                                                ];
                                                                                newLessons[idx] = {
                                                                                    ...lesson,
                                                                                    pdfUrl: url,
                                                                                };
                                                                                setEditingCourse((p) => ({
                                                                                    ...p,
                                                                                    lessons: newLessons,
                                                                                }));
                                                                            }
                                                                        );
                                                                    }
                                                                }}
                                                            />
                                                        </label>
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-[#17324d]/70">
                                                        Descripción breve
                                                    </label>
                                                    <textarea
                                                        rows={2}
                                                        value={lesson.description || ""}
                                                        onChange={(e) => {
                                                            const newLessons = [...(editingCourse.lessons || [])];
                                                            newLessons[idx] = {
                                                                ...lesson,
                                                                description: e.target.value,
                                                            };
                                                            setEditingCourse((p) => ({ ...p, lessons: newLessons }));
                                                        }}
                                                        className="w-full rounded-xl border border-[#17324d]/15 bg-white p-3 text-sm"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="flex min-h-[44px] w-full items-center justify-center gap-3 rounded-xl bg-[#17324d] py-3.5 text-sm font-bold uppercase tracking-widest text-white shadow-lg transition-all hover:bg-[#2f6b5d] disabled:opacity-50"
                                >
                                    {isSaving ? (
                                        <Loader2 className="h-5 w-5 animate-spin" />
                                    ) : (
                                        <Save className="h-5 w-5" />
                                    )}
                                    {isSaving ? "Guardando..." : "Guardar Curso"}
                                </button>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ─── MODAL EBOOK ───────────────────────────────────────────────── */}
            <AnimatePresence>
                {editingEbook && (
                    <motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                        className="fixed inset-0 z-[200] flex items-center justify-center bg-[#17324d]/60 p-4 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={prefersReducedMotion ? false : { scale: 0.96 }}
                            animate={{ scale: 1 }}
                            exit={prefersReducedMotion ? undefined : { scale: 0.96 }}
                            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
                        >
                            <div className="mb-4 flex items-center justify-between">
                                <h3 className="text-lg font-bold text-[#17324d]">
                                    {editingEbook.id ? "Editar eBook" : "Nuevo eBook"}
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => setEditingEbook(null)}
                                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:bg-[#fbf8f1]"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                            <form onSubmit={handleSaveEbook} className="space-y-4">
                                <FieldInput
                                    label="Título"
                                    required
                                    value={editingEbook.title}
                                    onChange={(v) => setEditingEbook((p) => (p ? { ...p, title: v } : p))}
                                />
                                <FieldInput
                                    label="Descripción"
                                    multiline
                                    value={editingEbook.description}
                                    onChange={(v) => setEditingEbook((p) => (p ? { ...p, description: v } : p))}
                                />
                                <div className="grid grid-cols-2 gap-3">
                                    <FieldInput
                                        label="Precio (USD)"
                                        type="number"
                                        value={String((editingEbook.priceCents || 0) / 100)}
                                        onChange={(v) =>
                                            setEditingEbook((p) =>
                                                p ? { ...p, priceCents: Math.round((parseFloat(v) || 0) * 100) } : p
                                            )
                                        }
                                    />
                                    <FieldInput
                                        label="Moneda"
                                        value={editingEbook.currency || "USD"}
                                        onChange={(v) => setEditingEbook((p) => (p ? { ...p, currency: v } : p))}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <FieldInput
                                        label="URL Portada"
                                        value={editingEbook.coverUrl}
                                        onChange={(v) => setEditingEbook((p) => (p ? { ...p, coverUrl: v } : p))}
                                    />
                                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#17324d]/15 bg-[#fbf8f1] px-4 py-2 text-xs font-bold text-[#17324d]">
                                        <Upload className="h-4 w-4" />
                                        Subir portada
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                                const f = e.target.files?.[0];
                                                if (f) {
                                                    void handleAssetUpload(f, "ebook-cover", (url) =>
                                                        setEditingEbook((p) => (p ? { ...p, coverUrl: url } : p))
                                                    );
                                                }
                                            }}
                                        />
                                    </label>
                                </div>

                                <div className="space-y-2">
                                    <FieldInput
                                        label="URL Archivo PDF"
                                        required
                                        value={editingEbook.fileUrl}
                                        onChange={(v) => setEditingEbook((p) => (p ? { ...p, fileUrl: v } : p))}
                                    />
                                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#17324d]/15 bg-[#fbf8f1] px-4 py-2 text-xs font-bold text-[#17324d]">
                                        <Upload className="h-4 w-4" />
                                        Subir PDF del eBook
                                        <input
                                            type="file"
                                            accept="application/pdf"
                                            className="hidden"
                                            onChange={(e) => {
                                                const f = e.target.files?.[0];
                                                if (f) {
                                                    void handleAssetUpload(f, "ebook-pdf", (url) =>
                                                        setEditingEbook((p) => (p ? { ...p, fileUrl: url } : p))
                                                    );
                                                }
                                            }}
                                        />
                                    </label>
                                </div>

                                <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-bold text-[#17324d]">
                                    <input
                                        type="checkbox"
                                        checked={editingEbook.isPublished}
                                        onChange={(e) =>
                                            setEditingEbook((p) =>
                                                p ? { ...p, isPublished: e.target.checked } : p
                                            )
                                        }
                                        className="h-4 w-4 accent-[#2f6b5d]"
                                    />
                                    Publicado en la tienda
                                </label>

                                <button
                                    type="submit"
                                    disabled={savingEbook}
                                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#17324d] py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#2f6b5d] disabled:opacity-50"
                                >
                                    {savingEbook && <Loader2 className="h-4 w-4 animate-spin" />}
                                    Guardar eBook
                                </button>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ─── MODAL EVENTO ──────────────────────────────────────────────── */}
            <AnimatePresence>
                {editingEvent && (
                    <motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                        className="fixed inset-0 z-[200] flex items-center justify-center bg-[#17324d]/60 p-4 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={prefersReducedMotion ? false : { scale: 0.96 }}
                            animate={{ scale: 1 }}
                            exit={prefersReducedMotion ? undefined : { scale: 0.96 }}
                            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
                        >
                            <div className="mb-4 flex items-center justify-between">
                                <h3 className="text-lg font-bold text-[#17324d]">
                                    {editingEvent.id ? "Editar Evento" : "Nuevo Evento en Vivo"}
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => setEditingEvent(null)}
                                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:bg-[#fbf8f1]"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                            <form onSubmit={handleSaveEvent} className="space-y-4">
                                <FieldInput
                                    label="Título de la sesión"
                                    required
                                    value={editingEvent.title}
                                    onChange={(v) => setEditingEvent((p) => (p ? { ...p, title: v } : p))}
                                />
                                <FieldInput
                                    label="Descripción"
                                    multiline
                                    value={editingEvent.description}
                                    onChange={(v) =>
                                        setEditingEvent((p) => (p ? { ...p, description: v } : p))
                                    }
                                />
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <FieldInput
                                        label="Fecha y hora"
                                        type="datetime-local"
                                        required
                                        value={editingEvent.startsAt}
                                        onChange={(v) =>
                                            setEditingEvent((p) => (p ? { ...p, startsAt: v } : p))
                                        }
                                    />
                                    <FieldInput
                                        label="Día del sprint (opcional)"
                                        type="number"
                                        value={editingEvent.sprintDay}
                                        onChange={(v) =>
                                            setEditingEvent((p) => (p ? { ...p, sprintDay: v } : p))
                                        }
                                        placeholder="Ej. 3"
                                    />
                                </div>
                                <FieldInput
                                    label="Enlace de la reunión (Zoom/Meet)"
                                    value={editingEvent.meetingUrl}
                                    onChange={(v) =>
                                        setEditingEvent((p) => (p ? { ...p, meetingUrl: v } : p))
                                    }
                                    placeholder="https://meet.google.com/..."
                                />
                                <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-bold text-[#17324d]">
                                    <input
                                        type="checkbox"
                                        checked={editingEvent.isPublished}
                                        onChange={(e) =>
                                            setEditingEvent((p) =>
                                                p ? { ...p, isPublished: e.target.checked } : p
                                            )
                                        }
                                        className="h-4 w-4 accent-[#2f6b5d]"
                                    />
                                    Publicado en calendario
                                </label>
                                <button
                                    type="submit"
                                    disabled={savingEvent}
                                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#17324d] py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#2f6b5d] disabled:opacity-50"
                                >
                                    {savingEvent && <Loader2 className="h-4 w-4 animate-spin" />}
                                    Guardar Evento
                                </button>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
