"use client";

import { useState, useEffect, useCallback } from "react";
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import { BookOpen, Download, Loader2, CheckCircle2, ShoppingBag } from "lucide-react";
import { getEbooksForUser, getSignedEbookDownloadUrl } from "@/actions/skool-actions";
import { captureEbookPayPalOrder, createEbookPayPalOrder } from "@/actions/paypal-actions";
import { formatEbookPrice } from "@/lib/academy";

export interface AcademyEbookItem {
    id: string;
    title: string;
    description?: string | null;
    coverUrl?: string | null;
    priceCents: number;
    currency?: string | null;
    isPublished?: boolean;
}

export function AcademyEbooksView() {
    const [ebooks, setEbooks] = useState<AcademyEbookItem[]>([]);
    const [purchasedIds, setPurchasedIds] = useState<string[]>([]);
    const [activeSection, setActiveSection] = useState<"store" | "mine">("store");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    const paypalClientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "";

    const loadEbooks = useCallback(async () => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const res = await getEbooksForUser();
            setEbooks((res?.ebooks || []) as AcademyEbookItem[]);
            setPurchasedIds((res?.purchasedIds || []) as string[]);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "No se pudieron cargar los eBooks.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadEbooks();
    }, [loadEbooks]);

    const handleDownload = async (ebookId: string) => {
        setBusyId(ebookId);
        setErrorMsg(null);
        try {
            const res = await getSignedEbookDownloadUrl(ebookId);
            if (res?.error) {
                setErrorMsg(res.error);
                return;
            }
            if (res?.url) {
                window.open(res.url, "_blank", "noopener,noreferrer");
            } else {
                setErrorMsg("No se obtuvo un enlace de descarga válido.");
            }
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Error al descargar el eBook.");
        } finally {
            setBusyId(null);
        }
    };

    const myEbooks = ebooks.filter((e) => e.priceCents === 0 || purchasedIds.includes(e.id));
    const displayedEbooks = activeSection === "mine" ? myEbooks : ebooks;

    const content = (
        <div className="space-y-6">
            {/* Toggle Tienda / Mis eBooks */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="text-xl font-bold text-[#17324d]">Biblioteca de eBooks</h3>
                    <p className="text-sm text-[#17324d]/70">
                        Guías prácticas descargables para acompañar tu rutina diaria.
                    </p>
                </div>
                <div className="inline-flex rounded-xl border border-[#17324d]/15 bg-white p-1">
                    <button
                        type="button"
                        onClick={() => setActiveSection("store")}
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                            activeSection === "store"
                                ? "bg-[#17324d] text-white"
                                : "text-[#17324d] hover:bg-[#fbf8f1]"
                        }`}
                    >
                        <ShoppingBag className="h-4 w-4" />
                        Tienda de eBooks ({ebooks.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSection("mine")}
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                            activeSection === "mine"
                                ? "bg-[#2f6b5d] text-white"
                                : "text-[#17324d] hover:bg-[#fbf8f1]"
                        }`}
                    >
                        <BookOpen className="h-4 w-4" />
                        Mis eBooks ({myEbooks.length})
                    </button>
                </div>
            </div>

            {successMsg && (
                <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-[#1e5233]">
                    {successMsg}
                </div>
            )}

            {errorMsg && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {errorMsg}
                </div>
            )}

            {loading ? (
                <div className="flex items-center justify-center py-14 text-[#17324d]/60">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    <span className="text-sm font-medium">Cargando eBooks...</span>
                </div>
            ) : displayedEbooks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#17324d]/20 bg-white p-10 text-center">
                    <BookOpen className="mx-auto mb-3 h-10 w-10 text-[#2f6b5d]/40" />
                    <p className="text-base font-bold text-[#17324d]">
                        {activeSection === "mine"
                            ? "Aún no tienes eBooks en tu biblioteca"
                            : "No hay eBooks disponibles por el momento"}
                    </p>
                    <p className="mt-1 text-sm text-[#17324d]/65">
                        {activeSection === "mine"
                            ? "Explora la Tienda de eBooks para descargar recursos gratuitos o adquirir nuevas guías."
                            : "Pronto agregaremos nuevas guías educativas."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {displayedEbooks.map((ebook) => {
                        const isFree = ebook.priceCents === 0;
                        const isPurchased = purchasedIds.includes(ebook.id);
                        const canDownload = isFree || isPurchased;
                        const isBusy = busyId === ebook.id;

                        return (
                            <article
                                key={ebook.id}
                                className="flex flex-col overflow-hidden rounded-2xl border border-[#17324d]/10 bg-white shadow-sm transition-all hover:border-[#2f6b5d]/40 hover:shadow-md"
                            >
                                <div className="relative h-52 w-full overflow-hidden bg-[#fbf8f1]">
                                    <img
                                        src={
                                            ebook.coverUrl?.startsWith("storage://")
                                                ? `/api/academic/ebook-cover?id=${encodeURIComponent(ebook.id)}`
                                                : ebook.coverUrl || "/food-placeholder.svg"
                                        }
                                        alt={ebook.title}
                                        loading="lazy"
                                        onError={(e) => {
                                            e.currentTarget.src = "/food-placeholder.svg";
                                        }}
                                        className="h-full w-full object-cover"
                                    />
                                    <div className="absolute right-3 top-3 flex items-center gap-1.5">
                                        <span
                                            className={`rounded-lg px-2.5 py-1 text-[10px] font-black uppercase tracking-wider shadow-sm ${
                                                isFree
                                                    ? "bg-[#3a6447] text-white"
                                                    : isPurchased
                                                      ? "bg-[#2f6b5d] text-white"
                                                      : "bg-[#ffcc00] text-[#17324d]"
                                            }`}
                                        >
                                            {isFree
                                                ? "Gratis"
                                                : isPurchased
                                                  ? "Adquirido"
                                                  : formatEbookPrice(ebook.priceCents, ebook.currency || "USD")}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex flex-1 flex-col p-5">
                                    <h4 className="text-lg font-bold text-[#17324d]">{ebook.title}</h4>
                                    {ebook.description && (
                                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#17324d]/75">
                                            {ebook.description}
                                        </p>
                                    )}

                                    <div className="mt-auto pt-5">
                                        {canDownload ? (
                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => handleDownload(ebook.id)}
                                                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#2f6b5d] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#3a6447] disabled:opacity-50"
                                            >
                                                {isBusy ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    <Download className="h-4 w-4" />
                                                )}
                                                Descargar ahora
                                            </button>
                                        ) : paypalClientId ? (
                                            <div className="space-y-2">
                                                <PayPalButtons
                                                    style={{ layout: "horizontal", color: "gold", shape: "rect", label: "pay", height: 42, tagline: false }}
                                                    createOrder={async () => {
                                                        setErrorMsg(null);
                                                        setSuccessMsg(null);
                                                        const res = await createEbookPayPalOrder(ebook.id);
                                                        if (!res.success || !res.orderId) {
                                                            const msg = res.error || "No se pudo iniciar la orden PayPal.";
                                                            setErrorMsg(msg);
                                                            throw new Error(msg);
                                                        }
                                                        return res.orderId;
                                                    }}
                                                    onApprove={async (data) => {
                                                        setBusyId(ebook.id);
                                                        try {
                                                            const cap = await captureEbookPayPalOrder(data.orderID);
                                                            if (!cap.success) {
                                                                setErrorMsg(cap.error || "No se pudo confirmar el pago.");
                                                                return;
                                                            }
                                                            setSuccessMsg(`"${ebook.title}" desbloqueado en Mis eBooks.`);
                                                            await loadEbooks();
                                                            setActiveSection("mine");
                                                        } finally {
                                                            setBusyId(null);
                                                        }
                                                    }}
                                                    onCancel={() => {
                                                        setErrorMsg("Pago cancelado. Puedes reintentar cuando quieras.");
                                                    }}
                                                    onError={() => {
                                                        setErrorMsg("Ocurrió un problema con PayPal. Intenta nuevamente.");
                                                    }}
                                                />
                                            </div>
                                        ) : (
                                            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
                                                PayPal no está configurado en este entorno.
                                            </div>
                                        )}
                                        {isPurchased && !isFree && (
                                            <p className="mt-2 flex items-center justify-center gap-1 text-[11px] font-semibold text-[#3a6447]">
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                Disponible en Mis eBooks
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );

    if (!paypalClientId) return content;

    return (
        <PayPalScriptProvider
            options={{
                clientId: paypalClientId,
                currency: "USD",
                intent: "capture",
            }}
        >
            {content}
        </PayPalScriptProvider>
    );
}
