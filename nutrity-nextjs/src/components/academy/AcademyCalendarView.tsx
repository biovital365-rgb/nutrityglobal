"use client";

import { useState, useEffect, useCallback } from "react";
import { Calendar, Clock, Video, Download, Loader2, Sparkles } from "lucide-react";
import { getAcademyEvents } from "@/actions/skool-actions";

export interface AcademyEventItem {
    id: string;
    title: string;
    description?: string | null;
    startsAt: string | Date;
    sprintDay?: number | null;
    meetingUrl?: string | null;
    isPublished?: boolean;
}

function formatLaPazDateTime(dateInput: string | Date): { dateLabel: string; timeLabel: string } {
    const date = new Date(dateInput);
    if (Number.isNaN(date.getTime())) {
        return { dateLabel: "Fecha por confirmar", timeLabel: "" };
    }
    const dateLabel = new Intl.DateTimeFormat("es-BO", {
        timeZone: "America/La_Paz",
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(date);
    const timeLabel = new Intl.DateTimeFormat("es-BO", {
        timeZone: "America/La_Paz",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).format(date);
    return { dateLabel, timeLabel: `${timeLabel} (hora Bolivia · La Paz)` };
}

function toIcsTimestamp(date: Date): string {
    return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(value: string): string {
    return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function downloadEventIcs(event: AcademyEventItem): void {
    const start = new Date(event.startsAt);
    if (Number.isNaN(start.getTime())) return;
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Nutrity Global//Academia//ES",
        "BEGIN:VEVENT",
        `UID:${event.id}@nutrityglobal.com`,
        `DTSTAMP:${toIcsTimestamp(new Date())}`,
        `DTSTART:${toIcsTimestamp(start)}`,
        `DTEND:${toIcsTimestamp(end)}`,
        `SUMMARY:${escapeIcsText(event.title)}`,
        `DESCRIPTION:${escapeIcsText(
            [event.description || "", event.meetingUrl ? `Enlace: ${event.meetingUrl}` : ""]
                .filter(Boolean)
                .join("\n")
        )}`,
        event.meetingUrl ? `URL:${event.meetingUrl}` : "",
        "END:VEVENT",
        "END:VCALENDAR",
    ].filter(Boolean);

    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nutrity-sesion-${event.id}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

export function AcademyCalendarView() {
    const [events, setEvents] = useState<AcademyEventItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const loadEvents = useCallback(async () => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const data = await getAcademyEvents();
            const list = (data || []) as AcademyEventItem[];
            list.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
            setEvents(list);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "No se pudo cargar el calendario.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadEvents();
    }, [loadEvents]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="text-xl font-bold text-[#17324d]">Calendario de Sesiones en Vivo</h3>
                    <p className="text-sm text-[#17324d]/70">
                        Encuentros grupales y acompañamiento educativo en horario de La Paz (UTC-4).
                    </p>
                </div>
            </div>

            {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {errorMsg}
                </div>
            )}

            {loading ? (
                <div className="flex items-center justify-center py-14 text-[#17324d]/60">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    <span className="text-sm font-medium">Cargando sesiones...</span>
                </div>
            ) : events.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#17324d]/20 bg-white p-10 text-center">
                    <Calendar className="mx-auto mb-3 h-10 w-10 text-[#2f6b5d]/40" />
                    <p className="text-base font-bold text-[#17324d]">No hay sesiones programadas</p>
                    <p className="mt-1 text-sm text-[#17324d]/65">
                        Las próximas sesiones en vivo aparecerán aquí con su enlace y recordatorio.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {events.map((event) => {
                        const { dateLabel, timeLabel } = formatLaPazDateTime(event.startsAt);
                        return (
                            <article
                                key={event.id}
                                className="flex flex-col gap-4 rounded-2xl border border-[#17324d]/10 bg-white p-5 shadow-sm transition-colors hover:border-[#2f6b5d]/30 md:flex-row md:items-center md:justify-between"
                            >
                                <div className="space-y-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {typeof event.sprintDay === "number" && event.sprintDay > 0 && (
                                            <span className="inline-flex items-center gap-1 rounded-lg bg-[#ffcc00] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#17324d]">
                                                <Sparkles className="h-3 w-3" />
                                                Día {event.sprintDay} del sprint
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#fbf8f1] px-2.5 py-1 text-xs font-semibold capitalize text-[#3a6447]">
                                            <Calendar className="h-3.5 w-3.5" />
                                            {dateLabel}
                                        </span>
                                        {timeLabel && (
                                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17324d]/70">
                                                <Clock className="h-3.5 w-3.5 text-[#2f6b5d]" />
                                                {timeLabel}
                                            </span>
                                        )}
                                    </div>

                                    <h4 className="text-lg font-bold text-[#17324d]">{event.title}</h4>
                                    {event.description && (
                                        <p className="max-w-2xl text-sm leading-relaxed text-[#17324d]/75">
                                            {event.description}
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-col gap-2 sm:flex-row md:shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => downloadEventIcs(event)}
                                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#17324d]/15 bg-[#fbf8f1] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#17324d] transition-colors hover:bg-[#17324d]/5"
                                    >
                                        <Download className="h-4 w-4" />
                                        Recordatorio .ics
                                    </button>
                                    {event.meetingUrl && (
                                        <a
                                            href={event.meetingUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#2f6fed] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-[#17324d]"
                                        >
                                            <Video className="h-4 w-4" />
                                            Unirse a la sesión
                                        </a>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
