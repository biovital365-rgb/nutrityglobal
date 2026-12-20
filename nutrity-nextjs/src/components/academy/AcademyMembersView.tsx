"use client";

import { useState, useEffect, useCallback } from "react";
import { Award, BookOpen, MessageSquare, MessagesSquare, CheckSquare, Trophy, Loader2 } from "lucide-react";
import { getAcademyMembersOverview } from "@/actions/skool-actions";
import { computeMemberLevel } from "@/lib/academy";

export interface MemberBreakdown {
    lessons?: number;
    posts?: number;
    comments?: number;
    habits?: number;
}

export interface MemberOverviewMe {
    name?: string | null;
    points: number;
    breakdown?: MemberBreakdown;
}

export interface LeaderboardEntry {
    id?: string;
    userId?: string;
    name?: string | null;
    points: number;
}

export function AcademyMembersView() {
    const [me, setMe] = useState<MemberOverviewMe | null>(null);
    const [leaderboardEnabled, setLeaderboardEnabled] = useState(false);
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const loadOverview = useCallback(async () => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const res = await getAcademyMembersOverview();
            setMe((res?.me || { name: "Miembro Nutrity", points: 0, breakdown: {} }) as MemberOverviewMe);
            setLeaderboardEnabled(Boolean(res?.leaderboardEnabled));
            setLeaderboard((res?.leaderboard || []) as LeaderboardEntry[]);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "No se pudo cargar tu progreso de miembro.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadOverview();
    }, [loadOverview]);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-14 text-[#17324d]/60">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                <span className="text-sm font-medium">Cargando perfil de miembro...</span>
            </div>
        );
    }

    if (errorMsg) {
        return (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {errorMsg}
            </div>
        );
    }

    const points = me?.points ?? 0;
    const levelInfo = computeMemberLevel(points);
    const isMaxLevel = levelInfo.level >= 5;
    const prevThreshold =
        levelInfo.level === 1 ? 0 : levelInfo.level === 2 ? 50 : levelInfo.level === 3 ? 150 : levelInfo.level === 4 ? 300 : 500;
    const span = Math.max(1, levelInfo.nextLevelPoints - prevThreshold);
    const progressPct = isMaxLevel
        ? 100
        : Math.min(100, Math.max(0, Math.round(((points - prevThreshold) / span) * 100)));

    const breakdown = me?.breakdown || {};

    return (
        <div className="space-y-6">
            {/* Tarjeta de perfil del miembro */}
            <section className="rounded-2xl border border-[#17324d]/10 bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#17324d] text-[#ffcc00] shadow-md">
                            <Award className="h-7 w-7" />
                        </div>
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-[#3a6447]">
                                Nivel {levelInfo.level} · {levelInfo.title}
                            </p>
                            <h3 className="text-2xl font-bold text-[#17324d]">
                                {me?.name || "Miembro Nutrity"}
                            </h3>
                        </div>
                    </div>

                    <div className="rounded-xl bg-[#fbf8f1] px-5 py-3 text-left md:text-right">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#17324d]/60">
                            Puntos de constancia
                        </p>
                        <p className="text-2xl font-black text-[#2f6b5d]">{points} pts</p>
                    </div>
                </div>

                {/* Barra de progreso al siguiente nivel */}
                <div className="mt-6 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#17324d]/75">
                        <span>Progreso hacia el siguiente nivel</span>
                        <span>
                            {isMaxLevel
                                ? "Nivel máximo alcanzado"
                                : `${points} / ${levelInfo.nextLevelPoints} pts (${progressPct}%)`}
                        </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-[#fbf8f1]">
                        <div
                            className="h-full rounded-full bg-[#2f6b5d] transition-all duration-500"
                            style={{ width: `${progressPct}%` }}
                        />
                    </div>
                </div>

                {/* Desglose */}
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-[#17324d]/10 bg-[#fbf8f1] p-4">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#3a6447]">
                            <BookOpen className="h-4 w-4" />
                            Lecciones
                        </div>
                        <p className="mt-2 text-xl font-black text-[#17324d]">{breakdown.lessons ?? 0}</p>
                    </div>
                    <div className="rounded-xl border border-[#17324d]/10 bg-[#fbf8f1] p-4">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#2f6b5d]">
                            <MessageSquare className="h-4 w-4" />
                            Publicaciones
                        </div>
                        <p className="mt-2 text-xl font-black text-[#17324d]">{breakdown.posts ?? 0}</p>
                    </div>
                    <div className="rounded-xl border border-[#17324d]/10 bg-[#fbf8f1] p-4">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#2f6fed]">
                            <MessagesSquare className="h-4 w-4" />
                            Comentarios
                        </div>
                        <p className="mt-2 text-xl font-black text-[#17324d]">{breakdown.comments ?? 0}</p>
                    </div>
                    <div className="rounded-xl border border-[#17324d]/10 bg-[#fbf8f1] p-4">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#17324d]">
                            <CheckSquare className="h-4 w-4" />
                            Registros de hábitos
                        </div>
                        <p className="mt-2 text-xl font-black text-[#17324d]">{breakdown.habits ?? 0}</p>
                    </div>
                </div>
            </section>

            {/* Tabla de líderes opcional */}
            {leaderboardEnabled && (
                <section className="rounded-2xl border border-[#17324d]/10 bg-white p-6 shadow-sm">
                    <div className="mb-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ffcc00]/25 text-[#17324d]">
                            <Trophy className="h-5 w-5" />
                        </div>
                        <div>
                            <h4 className="text-lg font-bold text-[#17324d]">
                                Reconocimiento a la Constancia
                            </h4>
                            <p className="text-xs text-[#17324d]/65">
                                Participación educativa en lecciones, comunidad y hábitos cotidianos. Cada proceso avanza a su propio ritmo.
                            </p>
                        </div>
                    </div>

                    {leaderboard.length === 0 ? (
                        <p className="py-6 text-center text-sm text-[#17324d]/60">
                            Aún no hay registros en la tabla de participación.
                        </p>
                    ) : (
                        <div className="divide-y divide-[#17324d]/10">
                            {leaderboard.map((entry, index) => {
                                const entryLevel = computeMemberLevel(entry.points);
                                return (
                                    <div
                                        key={entry.id || entry.userId || index}
                                        className="flex items-center justify-between gap-3 py-3"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span
                                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                                                    index === 0
                                                        ? "bg-[#ffcc00] text-[#17324d]"
                                                        : index === 1
                                                          ? "bg-[#17324d]/15 text-[#17324d]"
                                                          : index === 2
                                                            ? "bg-[#3a6447]/15 text-[#3a6447]"
                                                            : "bg-[#fbf8f1] text-[#17324d]/70"
                                                }`}
                                            >
                                                #{index + 1}
                                            </span>
                                            <div>
                                                <p className="text-sm font-bold text-[#17324d]">
                                                    {entry.name || "Participante"}
                                                </p>
                                                <p className="text-[11px] font-medium text-[#3a6447]">
                                                    Nivel {entryLevel.level} · {entryLevel.title}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="rounded-lg bg-[#fbf8f1] px-3 py-1 text-xs font-bold text-[#2f6b5d]">
                                            {entry.points} pts
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}
