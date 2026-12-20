"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
    MessageSquare,
    Heart,
    Flag,
    Pin,
    EyeOff,
    Eye,
    Plus,
    Search,
    ShieldAlert,
    Send,
    X,
    Loader2,
    CheckCircle2,
} from "lucide-react";
import {
    getCommunityFeed,
    createCommunityPost,
    addCommunityComment,
    toggleCommunityLike,
    reportCommunityPost,
    moderateCommunityPost,
} from "@/actions/skool-actions";
import { COMMUNITY_CATEGORIES, DEFAULT_COMMUNITY_RULES } from "@/lib/academy";

export interface CommunityCommentItem {
    id: string;
    content: string;
    createdAt: string | Date;
    author?: { name?: string | null; role?: string | null } | null;
    authorName?: string | null;
}

export interface CommunityPostItem {
    id: string;
    category: string;
    title: string;
    content: string;
    isPinned?: boolean;
    isHidden?: boolean;
    likesCount?: number;
    likedByMe?: boolean;
    reportsCount?: number;
    createdAt: string | Date;
    author?: { name?: string | null; role?: string | null } | null;
    authorName?: string | null;
    comments?: CommunityCommentItem[];
    _count?: { likes?: number; comments?: number };
}

interface CommunitySettingsData {
    communityRules?: string | null;
    leaderboardEnabled?: boolean;
}

function formatRelativeDate(dateInput: string | Date): string {
    const date = new Date(dateInput);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("es-BO", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

function getCategoryLabel(key: string): string {
    return COMMUNITY_CATEGORIES.find((c) => c.key === key)?.label || key;
}

export function AcademyCommunityView() {
    const prefersReducedMotion = useReducedMotion();
    const [posts, setPosts] = useState<CommunityPostItem[]>([]);
    const [settings, setSettings] = useState<CommunitySettingsData | null>(null);
    const [canModerate, setCanModerate] = useState(false);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newCategory, setNewCategory] = useState<string>(COMMUNITY_CATEGORIES[0].key);
    const [newTitle, setNewTitle] = useState("");
    const [newContent, setNewContent] = useState("");
    const [submittingPost, setSubmittingPost] = useState(false);

    const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
    const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
    const [submittingComment, setSubmittingComment] = useState<Record<string, boolean>>({});
    const [reportedPosts, setReportedPosts] = useState<Record<string, boolean>>({});
    const [actionBusy, setActionBusy] = useState<Record<string, boolean>>({});

    const loadFeed = useCallback(async (category: string, search: string) => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const catParam = category === "ALL" ? undefined : category;
            const searchParam = search.trim() ? search.trim() : undefined;
            const res = await getCommunityFeed(catParam, searchParam);
            const rawPosts = (res?.posts || []) as CommunityPostItem[];
            const sorted = [...rawPosts].sort((a, b) => {
                if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
                    return a.isPinned ? -1 : 1;
                }
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });
            setPosts(sorted);
            setSettings(res?.settings || null);
            setCanModerate(Boolean(res?.canModerate));
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "No se pudo cargar la comunidad.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            void loadFeed(selectedCategory, searchQuery);
        }, 250);
        return () => clearTimeout(timer);
    }, [selectedCategory, searchQuery, loadFeed]);

    const handleCreatePost = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim() || !newContent.trim()) return;
        setSubmittingPost(true);
        setErrorMsg(null);
        try {
            await createCommunityPost({
                category: newCategory,
                title: newTitle.trim(),
                content: newContent.trim(),
            });
            setNewTitle("");
            setNewContent("");
            setShowCreateModal(false);
            await loadFeed(selectedCategory, searchQuery);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "No se pudo publicar el mensaje.");
        } finally {
            setSubmittingPost(false);
        }
    };

    const handleToggleLike = async (postId: string) => {
        if (actionBusy[postId]) return;
        setActionBusy((prev) => ({ ...prev, [postId]: true }));
        try {
            await toggleCommunityLike(postId);
            await loadFeed(selectedCategory, searchQuery);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "No se pudo actualizar el Me gusta.");
        } finally {
            setActionBusy((prev) => ({ ...prev, [postId]: false }));
        }
    };

    const handleAddComment = async (postId: string, e: React.FormEvent) => {
        e.preventDefault();
        const draft = (commentDrafts[postId] || "").trim();
        if (!draft) return;
        setSubmittingComment((prev) => ({ ...prev, [postId]: true }));
        try {
            await addCommunityComment(postId, draft);
            setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
            setExpandedComments((prev) => ({ ...prev, [postId]: true }));
            await loadFeed(selectedCategory, searchQuery);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "No se pudo enviar el comentario.");
        } finally {
            setSubmittingComment((prev) => ({ ...prev, [postId]: false }));
        }
    };

    const handleReport = async (postId: string) => {
        if (reportedPosts[postId] || actionBusy[postId]) return;
        setActionBusy((prev) => ({ ...prev, [postId]: true }));
        try {
            await reportCommunityPost(postId);
            setReportedPosts((prev) => ({ ...prev, [postId]: true }));
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "No se pudo reportar la publicación.");
        } finally {
            setActionBusy((prev) => ({ ...prev, [postId]: false }));
        }
    };

    const handleModerate = async (postId: string, action: "PIN" | "UNPIN" | "HIDE" | "UNHIDE") => {
        if (actionBusy[postId]) return;
        setActionBusy((prev) => ({ ...prev, [postId]: true }));
        try {
            await moderateCommunityPost(postId, action);
            await loadFeed(selectedCategory, searchQuery);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "No se pudo moderar la publicación.");
        } finally {
            setActionBusy((prev) => ({ ...prev, [postId]: false }));
        }
    };

    const rulesText = settings?.communityRules?.trim() || DEFAULT_COMMUNITY_RULES;

    return (
        <div className="space-y-6">
            {/* Reglas de la comunidad */}
            <section className="rounded-2xl border border-[#3a6447]/20 bg-[#fbf8f1] p-5 shadow-sm">
                <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#3a6447]/15 text-[#3a6447]">
                        <ShieldAlert className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                        <p className="text-xs font-bold uppercase tracking-widest text-[#3a6447]">
                            Normas de la Comunidad Educativa
                        </p>
                        <p className="text-sm leading-relaxed text-[#17324d]">{rulesText}</p>
                    </div>
                </div>
            </section>

            {/* Controles superiores: Búsqueda + Nuevo Post */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#17324d]/45" />
                    <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Buscar temas, preguntas o hábitos..."
                        className="min-h-[44px] w-full rounded-xl border border-[#17324d]/15 bg-white pl-10 pr-4 text-sm text-[#17324d] placeholder:text-[#17324d]/45 focus:border-[#2f6b5d] focus:outline-none focus:ring-2 focus:ring-[#2f6b5d]/15"
                    />
                </div>
                <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#17324d] px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-white shadow-md transition-colors hover:bg-[#2f6b5d]"
                >
                    <Plus className="h-4 w-4" />
                    Nueva publicación
                </button>
            </div>

            {/* Filtro por categorías */}
            <div className="flex flex-wrap gap-2">
                <button
                    type="button"
                    onClick={() => setSelectedCategory("ALL")}
                    className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                        selectedCategory === "ALL"
                            ? "bg-[#17324d] text-white shadow-sm"
                            : "border border-[#17324d]/15 bg-white text-[#17324d] hover:bg-[#fbf8f1]"
                    }`}
                >
                    Todas
                </button>
                {COMMUNITY_CATEGORIES.map((cat) => (
                    <button
                        key={cat.key}
                        type="button"
                        onClick={() => setSelectedCategory(cat.key)}
                        className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                            selectedCategory === cat.key
                                ? "bg-[#2f6b5d] text-white shadow-sm"
                                : "border border-[#17324d]/15 bg-white text-[#17324d] hover:bg-[#fbf8f1]"
                        }`}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {errorMsg}
                </div>
            )}

            {/* Feed */}
            {loading ? (
                <div className="flex items-center justify-center py-14 text-[#17324d]/60">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    <span className="text-sm font-medium">Cargando publicaciones...</span>
                </div>
            ) : posts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#17324d]/20 bg-white p-10 text-center">
                    <MessageSquare className="mx-auto mb-3 h-10 w-10 text-[#2f6b5d]/40" />
                    <p className="text-base font-bold text-[#17324d]">Aún no hay publicaciones aquí</p>
                    <p className="mt-1 text-sm text-[#17324d]/65">
                        Sé la primera persona en compartir una duda o victoria cotidiana.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {posts.map((post) => {
                        const likesCount = post.likesCount ?? post._count?.likes ?? 0;
                        const comments = post.comments || [];
                        const commentsCount = comments.length || post._count?.comments || 0;
                        const isExpanded = Boolean(expandedComments[post.id]);
                        const authorLabel = post.author?.name || post.authorName || "Miembro Nutrity";

                        return (
                            <article
                                key={post.id}
                                className={`rounded-2xl border bg-white p-5 shadow-sm transition-colors ${
                                    post.isHidden
                                        ? "border-amber-300 bg-amber-50/40 opacity-80"
                                        : post.isPinned
                                          ? "border-[#ffcc00] ring-1 ring-[#ffcc00]/40"
                                          : "border-[#17324d]/10"
                                }`}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {post.isPinned && (
                                            <span className="inline-flex items-center gap-1 rounded-lg bg-[#ffcc00] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#17324d]">
                                                <Pin className="h-3 w-3" />
                                                Fijado
                                            </span>
                                        )}
                                        <span className="rounded-lg bg-[#2f6b5d]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#2f6b5d]">
                                            {getCategoryLabel(post.category)}
                                        </span>
                                        {post.isHidden && (
                                            <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                                                Oculto
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-xs text-[#17324d]/55">
                                        {formatRelativeDate(post.createdAt)}
                                    </span>
                                </div>

                                <div className="mt-3 space-y-2">
                                    <p className="text-xs font-semibold text-[#3a6447]">{authorLabel}</p>
                                    <h3 className="text-lg font-bold text-[#17324d]">{post.title}</h3>
                                    <p className="whitespace-pre-line text-sm leading-relaxed text-[#17324d]/85">
                                        {post.content}
                                    </p>
                                </div>

                                {/* Barra de acciones */}
                                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#17324d]/10 pt-3">
                                    <button
                                        type="button"
                                        disabled={Boolean(actionBusy[post.id])}
                                        onClick={() => handleToggleLike(post.id)}
                                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                                            post.likedByMe
                                                ? "bg-[#2f6b5d] text-white"
                                                : "bg-[#fbf8f1] text-[#17324d] hover:bg-[#2f6b5d]/10"
                                        }`}
                                    >
                                        <Heart className="h-4 w-4" />
                                        <span>{likesCount}</span>
                                        <span className="hidden sm:inline">Me gusta</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setExpandedComments((prev) => ({ ...prev, [post.id]: !isExpanded }))
                                        }
                                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#fbf8f1] px-3.5 py-2 text-xs font-bold text-[#17324d] transition-colors hover:bg-[#17324d]/10"
                                    >
                                        <MessageSquare className="h-4 w-4" />
                                        <span>{commentsCount}</span>
                                        <span className="hidden sm:inline">Comentarios</span>
                                    </button>

                                    <button
                                        type="button"
                                        disabled={Boolean(reportedPosts[post.id]) || Boolean(actionBusy[post.id])}
                                        onClick={() => handleReport(post.id)}
                                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#17324d]/65 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
                                    >
                                        {reportedPosts[post.id] ? (
                                            <>
                                                <CheckCircle2 className="h-4 w-4 text-[#3a6447]" />
                                                <span>Reportado</span>
                                            </>
                                        ) : (
                                            <>
                                                <Flag className="h-4 w-4" />
                                                <span>Reportar</span>
                                            </>
                                        )}
                                    </button>

                                    {canModerate && (
                                        <div className="ml-auto flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                disabled={Boolean(actionBusy[post.id])}
                                                onClick={() =>
                                                    handleModerate(post.id, post.isPinned ? "UNPIN" : "PIN")
                                                }
                                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#17324d]/15 px-3 py-2 text-xs font-bold text-[#17324d] hover:bg-[#ffcc00]/20"
                                            >
                                                <Pin className="h-3.5 w-3.5" />
                                                {post.isPinned ? "Desfijar" : "Fijar"}
                                            </button>
                                            <button
                                                type="button"
                                                disabled={Boolean(actionBusy[post.id])}
                                                onClick={() =>
                                                    handleModerate(post.id, post.isHidden ? "UNHIDE" : "HIDE")
                                                }
                                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                                            >
                                                {post.isHidden ? (
                                                    <>
                                                        <Eye className="h-3.5 w-3.5" />
                                                        Mostrar
                                                    </>
                                                ) : (
                                                    <>
                                                        <EyeOff className="h-3.5 w-3.5" />
                                                        Ocultar
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Comentarios */}
                                {isExpanded && (
                                    <div className="mt-4 space-y-3 border-t border-[#17324d]/10 pt-4">
                                        {comments.length > 0 ? (
                                            <div className="space-y-2.5">
                                                {comments.map((comment) => (
                                                    <div
                                                        key={comment.id}
                                                        className="rounded-xl bg-[#fbf8f1] p-3 text-sm text-[#17324d]"
                                                    >
                                                        <div className="mb-1 flex items-center justify-between text-xs">
                                                            <span className="font-bold text-[#3a6447]">
                                                                {comment.author?.name ||
                                                                    comment.authorName ||
                                                                    "Miembro Nutrity"}
                                                            </span>
                                                            <span className="text-[#17324d]/50">
                                                                {formatRelativeDate(comment.createdAt)}
                                                            </span>
                                                        </div>
                                                        <p className="leading-relaxed">{comment.content}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-xs text-[#17324d]/55">
                                                Sin comentarios todavía. ¡Anímate a responder!
                                            </p>
                                        )}

                                        <form
                                            onSubmit={(e) => handleAddComment(post.id, e)}
                                            className="flex flex-col gap-2 sm:flex-row"
                                        >
                                            <input
                                                type="text"
                                                value={commentDrafts[post.id] || ""}
                                                onChange={(e) =>
                                                    setCommentDrafts((prev) => ({
                                                        ...prev,
                                                        [post.id]: e.target.value,
                                                    }))
                                                }
                                                placeholder="Escribe un comentario respetuoso y educativo..."
                                                className="min-h-[44px] flex-1 rounded-xl border border-[#17324d]/15 bg-white px-3.5 text-sm text-[#17324d] focus:border-[#2f6b5d] focus:outline-none"
                                            />
                                            <button
                                                type="submit"
                                                disabled={Boolean(submittingComment[post.id])}
                                                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#2f6b5d] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#3a6447] disabled:opacity-50"
                                            >
                                                {submittingComment[post.id] ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    <Send className="h-4 w-4" />
                                                )}
                                                Comentar
                                            </button>
                                        </form>
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}

            {/* Modal Crear Publicación */}
            <AnimatePresence>
                {showCreateModal && (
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
                                <h3 className="text-lg font-bold text-[#17324d]">Nueva publicación</h3>
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#17324d]/60 hover:bg-[#fbf8f1]"
                                    aria-label="Cerrar modal"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                            <form onSubmit={handleCreatePost} className="space-y-4">
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#17324d]/70">
                                        Categoría
                                    </label>
                                    <select
                                        value={newCategory}
                                        onChange={(e) => setNewCategory(e.target.value)}
                                        className="min-h-[44px] w-full rounded-xl border border-[#17324d]/15 bg-[#fbf8f1] px-3.5 text-sm font-medium text-[#17324d] focus:border-[#2f6b5d] focus:outline-none"
                                    >
                                        {COMMUNITY_CATEGORIES.map((c) => (
                                            <option key={c.key} value={c.key}>
                                                {c.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#17324d]/70">
                                        Título
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={newTitle}
                                        onChange={(e) => setNewTitle(e.target.value)}
                                        placeholder="Ej. Mi experiencia organizando el plato 50/25/25"
                                        className="min-h-[44px] w-full rounded-xl border border-[#17324d]/15 bg-[#fbf8f1] px-3.5 text-sm text-[#17324d] focus:border-[#2f6b5d] focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#17324d]/70">
                                        Mensaje
                                    </label>
                                    <textarea
                                        required
                                        rows={4}
                                        value={newContent}
                                        onChange={(e) => setNewContent(e.target.value)}
                                        placeholder="Comparte tu pregunta, hábito o aprendizaje (sin datos clínicos privados)..."
                                        className="w-full rounded-xl border border-[#17324d]/15 bg-[#fbf8f1] p-3.5 text-sm text-[#17324d] focus:border-[#2f6b5d] focus:outline-none"
                                    />
                                </div>
                                <div className="flex justify-end gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowCreateModal(false)}
                                        className="min-h-[44px] rounded-xl border border-[#17324d]/15 px-4 py-2 text-xs font-bold text-[#17324d] hover:bg-[#fbf8f1]"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submittingPost}
                                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#17324d] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#2f6b5d] disabled:opacity-50"
                                    >
                                        {submittingPost && <Loader2 className="h-4 w-4 animate-spin" />}
                                        Publicar
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
