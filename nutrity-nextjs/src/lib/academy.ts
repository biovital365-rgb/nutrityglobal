export type CommunityCategoryKey = 'EMPIEZA' | 'PREGUNTAS' | 'VICTORIAS' | 'RECURSOS';

export const COMMUNITY_CATEGORIES: Array<{ key: CommunityCategoryKey; label: string }> = [
  { key: 'EMPIEZA', label: 'Empieza aquí' },
  { key: 'PREGUNTAS', label: 'Preguntas' },
  { key: 'VICTORIAS', label: 'Victorias' },
  { key: 'RECURSOS', label: 'Recursos' },
];

export const DEFAULT_COMMUNITY_RULES =
  'Espacio educativo sobre hábitos cotidianos. No compartas datos clínicos privados ni solicites diagnósticos o dosis de medicamentos. Respeta el ritmo de cada participante.';

export function canAccessCourseByPlan(
  userPlan: string | null | undefined,
  userRole: string | null | undefined,
  courseLevel: number,
  lessonOrder = 0,
  isFreeLesson = false
): boolean {
  if (isFreeLesson) return true;
  const role = (userRole || 'USER').toUpperCase();
  const plan = (userPlan || 'FREE').toUpperCase();
  if (role === 'ADMIN' || plan === 'ELITE') return true;
  if (plan === 'ADVANCED' || plan === 'PREMIUM') return courseLevel <= 8;
  if (plan === 'BASIC' || plan === 'BÁSICO' || plan === 'BASICO') return courseLevel <= 3;
  // FREE (Inicio): Curso 1 (primeras 2 lecciones)
  return courseLevel <= 1 && lessonOrder < 2;
}

export function canAccessCourseCard(
  userPlan: string | null | undefined,
  userRole: string | null | undefined,
  courseLevel: number
): boolean {
  const role = (userRole || 'USER').toUpperCase();
  const plan = (userPlan || 'FREE').toUpperCase();
  if (role === 'ADMIN' || plan === 'ELITE') return true;
  if (plan === 'ADVANCED' || plan === 'PREMIUM') return courseLevel <= 8;
  if (plan === 'BASIC' || plan === 'BÁSICO' || plan === 'BASICO') return courseLevel <= 3;
  return courseLevel <= 1;
}

export function requiredPlanLabelForLevel(courseLevel: number): string {
  if (courseLevel <= 1) return 'Inicio';
  if (courseLevel <= 3) return 'Plus';
  if (courseLevel <= 8) return 'Ruta Nutrity 12 semanas';
  return 'Profesional';
}

export function isLessonDripUnlocked(
  dripDays: number,
  userCreatedAt: string | Date | null | undefined,
  userRole?: string | null,
  now: Date = new Date()
): { unlocked: boolean; unlockDate: string | null } {
  if (!dripDays || dripDays <= 0) return { unlocked: true, unlockDate: null };
  if (userRole && ['ADMIN', 'COACH'].includes(userRole.toUpperCase())) {
    return { unlocked: true, unlockDate: null };
  }
  const base = userCreatedAt ? new Date(userCreatedAt) : now;
  if (Number.isNaN(base.getTime())) return { unlocked: true, unlockDate: null };
  const unlock = new Date(base.getTime() + dripDays * 24 * 60 * 60 * 1000);
  return {
    unlocked: now.getTime() >= unlock.getTime(),
    unlockDate: unlock.toISOString(),
  };
}

export function computeMemberLevel(points: number): { level: number; title: string; nextLevelPoints: number } {
  if (points >= 500) return { level: 5, title: 'Referente Nutrity', nextLevelPoints: 500 };
  if (points >= 300) return { level: 4, title: 'Guía Activo', nextLevelPoints: 500 };
  if (points >= 150) return { level: 3, title: 'Constructor de Hábitos', nextLevelPoints: 300 };
  if (points >= 50) return { level: 2, title: 'Constante', nextLevelPoints: 150 };
  return { level: 1, title: 'Explorador', nextLevelPoints: 50 };
}

export function formatEbookPrice(priceCents: number, currency = 'USD'): string {
  if (priceCents <= 0) return 'Gratis';
  const amount = priceCents / 100;
  const formatted = amount % 1 === 0 ? amount.toFixed(0) : amount.toFixed(2);
  return `${currency} ${formatted}`;
}

export function getVideoEmbedUrl(rawUrl: string | null | undefined): {
  type: 'youtube' | 'vimeo' | 'direct' | 'none';
  embedUrl: string | null;
} {
  if (!rawUrl || !rawUrl.trim()) return { type: 'none', embedUrl: null };
  const url = rawUrl.trim();
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
  if (ytMatch?.[1]) {
    return { type: 'youtube', embedUrl: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?autoplay=1&rel=0` };
  }
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return { type: 'vimeo', embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1` };
  }
  if (url.startsWith('https://')) {
    return { type: 'direct', embedUrl: url };
  }
  return { type: 'none', embedUrl: null };
}
