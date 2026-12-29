'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireRole, requireUser, type AuthenticatedUser } from '@/lib/authz';
import {
  computeMemberLevel,
  DEFAULT_COMMUNITY_RULES,
  type CommunityCategoryKey,
} from '@/lib/academy';
import { createSignedDownloadToken } from '@/lib/signed-url';
import { getSupabaseAdmin } from '@/lib/supabase';

const COMMUNITY_CATEGORY_VALUES = ['EMPIEZA', 'PREGUNTAS', 'VICTORIAS', 'RECURSOS'] as const;

const createPostSchema = z.object({
  category: z.enum(COMMUNITY_CATEGORY_VALUES),
  title: z.string().trim().min(3, 'El título debe tener al menos 3 caracteres').max(120),
  content: z.string().trim().min(5, 'El contenido debe tener al menos 5 caracteres').max(3000),
});

const addCommentSchema = z.object({
  postId: z.string().trim().min(1),
  content: z.string().trim().min(2, 'El comentario es muy corto').max(1500),
});

const moderateActionSchema = z.enum(['PIN', 'UNPIN', 'HIDE', 'UNHIDE']);

const saveEbookSchema = z.object({
  id: z.string().trim().optional(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(2).max(4000),
  coverUrl: z.string().trim().min(1),
  fileUrl: z
    .string()
    .trim()
    .min(1)
    .refine(
      (v) => v.startsWith('https://') || v.startsWith('storage://academy-assets/'),
      'La URL del archivo debe iniciar con https:// o storage://academy-assets/'
    ),
  priceCents: z.number().int().min(0),
  currency: z.string().trim().min(3).max(6).default('USD'),
  gatewayPriceId: z.string().trim().nullable().optional(),
  isVisible: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

const saveEventSchema = z.object({
  id: z.string().trim().optional(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(2).max(3000),
  startsAt: z.coerce.date(),
  timezone: z.string().trim().min(2).max(80).default('America/La_Paz'),
  meetingUrl: z.string().trim().url().nullable().optional().or(z.literal('')),
  sprintDay: z.number().int().min(1).max(365).nullable().optional(),
  isPublished: z.boolean().default(true),
});

const updateSettingsSchema = z.object({
  leaderboardEnabled: z.boolean(),
  communityRules: z.string().trim().min(10).max(2000),
});

const ALLOWED_ASSET_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'application/pdf',
]);
const MAX_ASSET_BYTES = 10 * 1024 * 1024;

function tenantScopeFilter(user: AuthenticatedUser): Prisma.CommunityPostWhereInput {
  if (user.role === 'ADMIN') return {};
  if (user.organizationId) {
    return { OR: [{ organizationId: null }, { organizationId: user.organizationId }] };
  }
  return { organizationId: null };
}

function assertOrgWriteAccess(actor: AuthenticatedUser, resourceOrgId: string | null) {
  if (actor.role === 'ADMIN') return;
  if (actor.role === 'COACH' && actor.organizationId && resourceOrgId === actor.organizationId) {
    return;
  }
  throw new Error('Forbidden');
}

async function getSettingsSafe() {
  try {
    const settings = await prisma.academySettings.findUnique({ where: { id: 'default' } });
    if (settings) return settings;
  } catch (error) {
    console.warn('[SKOOL_SETTINGS_FALLBACK]', error);
  }
  return {
    id: 'default',
    leaderboardEnabled: true,
    communityRules: DEFAULT_COMMUNITY_RULES,
    updatedAt: new Date(),
  };
}

// ─── COMUNIDAD ───────────────────────────────────────────────────────────────

export async function getCommunityFeed(category?: string, search?: string) {
  const user = await requireUser();
  const canModerate = user.role === 'ADMIN' || user.role === 'COACH';

  try {
    const where: Prisma.CommunityPostWhereInput = {
      ...tenantScopeFilter(user),
      ...(canModerate ? {} : { isHidden: false }),
    };

    if (
      category &&
      COMMUNITY_CATEGORY_VALUES.includes(category as CommunityCategoryKey)
    ) {
      where.category = category;
    }

    const trimmedSearch = search?.trim();
    if (trimmedSearch) {
      where.AND = [
        {
          OR: [
            { title: { contains: trimmedSearch, mode: 'insensitive' } },
            { content: { contains: trimmedSearch, mode: 'insensitive' } },
          ],
        },
      ];
    }

    const [rawPosts, settings] = await Promise.all([
      prisma.communityPost.findMany({
        where,
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        take: 100,
        include: {
          author: { select: { id: true, name: true, role: true } },
          _count: { select: { likes: true, comments: true } },
          likes: { where: { userId: user.id }, select: { id: true } },
          comments: {
            where: canModerate ? undefined : { isHidden: false },
            orderBy: { createdAt: 'asc' },
            include: {
              author: { select: { id: true, name: true, role: true } },
            },
          },
        },
      }),
      getSettingsSafe(),
    ]);

    const posts = rawPosts.map(({ likes, ...post }) => ({
      ...post,
      likedByMe: likes.length > 0,
    }));

    return { posts, settings, canModerate };
  } catch (error) {
    console.error('[SKOOL_GET_COMMUNITY_FEED_ERROR]', error);
    return {
      posts: [],
      settings: {
        id: 'default',
        leaderboardEnabled: true,
        communityRules: DEFAULT_COMMUNITY_RULES,
        updatedAt: new Date(),
      },
      canModerate,
    };
  }
}

export async function createCommunityPost(input: {
  category: string;
  title: string;
  content: string;
}) {
  const user = await requireUser();
  const parsed = createPostSchema.parse(input);

  const post = await prisma.communityPost.create({
    data: {
      authorId: user.id,
      organizationId: user.organizationId || null,
      category: parsed.category,
      title: parsed.title,
      content: parsed.content,
    },
    include: {
      author: { select: { id: true, name: true, role: true } },
      _count: { select: { likes: true, comments: true } },
    },
  });

  revalidatePath('/dashboard');
  return post;
}

export async function addCommunityComment(postId: string, content: string) {
  const user = await requireUser();
  const parsed = addCommentSchema.parse({ postId, content });
  const canModerate = user.role === 'ADMIN' || user.role === 'COACH';

  const post = await prisma.communityPost.findUnique({
    where: { id: parsed.postId },
    select: { id: true, isHidden: true, organizationId: true },
  });
  if (!post || (post.isHidden && !canModerate)) {
    throw new Error('Publicación no encontrada');
  }
  if (
    user.role !== 'ADMIN' &&
    post.organizationId !== null &&
    post.organizationId !== user.organizationId
  ) {
    throw new Error('Forbidden');
  }

  const comment = await prisma.communityComment.create({
    data: {
      postId: parsed.postId,
      authorId: user.id,
      content: parsed.content,
    },
    include: {
      author: { select: { id: true, name: true, role: true } },
    },
  });

  revalidatePath('/dashboard');
  return comment;
}

export async function toggleCommunityLike(postId: string) {
  const user = await requireUser();
  const cleanPostId = z.string().trim().min(1).parse(postId);

  const existing = await prisma.communityLike.findUnique({
    where: { postId_userId: { postId: cleanPostId, userId: user.id } },
    select: { id: true },
  });

  if (existing) {
    await prisma.communityLike.delete({ where: { id: existing.id } });
    revalidatePath('/dashboard');
    return { liked: false };
  }

  await prisma.communityLike.create({
    data: { postId: cleanPostId, userId: user.id },
  });
  revalidatePath('/dashboard');
  return { liked: true };
}

export async function reportCommunityPost(postId: string) {
  await requireUser();
  const cleanPostId = z.string().trim().min(1).parse(postId);

  const updated = await prisma.communityPost.update({
    where: { id: cleanPostId },
    data: { reportCount: { increment: 1 } },
    select: { id: true, reportCount: true },
  });
  return updated;
}

export async function moderateCommunityPost(
  postId: string,
  action: 'PIN' | 'UNPIN' | 'HIDE' | 'UNHIDE'
) {
  const actor = await requireRole('ADMIN', 'COACH');
  const cleanPostId = z.string().trim().min(1).parse(postId);
  const parsedAction = moderateActionSchema.parse(action);

  const post = await prisma.communityPost.findUnique({
    where: { id: cleanPostId },
    select: { id: true, organizationId: true },
  });
  if (!post) throw new Error('Publicación no encontrada');
  if (
    actor.role !== 'ADMIN' &&
    post.organizationId !== null &&
    post.organizationId !== actor.organizationId
  ) {
    throw new Error('Forbidden');
  }

  const data: Prisma.CommunityPostUpdateInput =
    parsedAction === 'PIN'
      ? { isPinned: true }
      : parsedAction === 'UNPIN'
        ? { isPinned: false }
        : parsedAction === 'HIDE'
          ? { isHidden: true }
          : { isHidden: false };

  const updated = await prisma.communityPost.update({
    where: { id: cleanPostId },
    data,
  });
  revalidatePath('/dashboard');
  return updated;
}

// ─── EBOOKS ──────────────────────────────────────────────────────────────────

export async function getEbooksForUser() {
  const user = await requireUser();

  try {
    const orgFilter: Prisma.EbookWhereInput =
      user.role === 'ADMIN'
        ? {}
        : user.organizationId
          ? { OR: [{ organizationId: null }, { organizationId: user.organizationId }] }
          : { organizationId: null };

    const [ebooks, purchases] = await Promise.all([
      prisma.ebook.findMany({
        where: { isVisible: true, ...orgFilter },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      }),
      prisma.ebookPurchase.findMany({
        where: { userId: user.id, status: 'PAID' },
        select: { ebookId: true },
      }),
    ]);

    return {
      ebooks,
      purchasedIds: purchases.map((p) => p.ebookId),
    };
  } catch (error) {
    console.error('[SKOOL_GET_EBOOKS_ERROR]', error);
    return { ebooks: [], purchasedIds: [] as string[] };
  }
}

export async function getAdminEbooks() {
  const actor = await requireRole('ADMIN', 'COACH');
  try {
    const where: Prisma.EbookWhereInput =
      actor.role === 'ADMIN'
        ? {}
        : actor.organizationId
          ? { organizationId: actor.organizationId }
          : { organizationId: null };

    return await prisma.ebook.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  } catch (error) {
    console.error('[SKOOL_GET_ADMIN_EBOOKS_ERROR]', error);
    return [];
  }
}

export async function saveEbook(input: z.input<typeof saveEbookSchema>) {
  const actor = await requireRole('ADMIN', 'COACH');
  const parsed = saveEbookSchema.parse(input);
  const id = parsed.id && parsed.id.length > 10 ? parsed.id : crypto.randomUUID();

  if (parsed.id) {
    const existing = await prisma.ebook.findUnique({
      where: { id },
      select: { organizationId: true },
    });
    if (existing) assertOrgWriteAccess(actor, existing.organizationId);
  }

  const payload = {
    organizationId: actor.role === 'ADMIN' ? null : actor.organizationId || null,
    title: parsed.title,
    description: parsed.description,
    coverUrl: parsed.coverUrl,
    fileUrl: parsed.fileUrl,
    priceCents: parsed.priceCents,
    currency: parsed.currency.toUpperCase(),
    gatewayPriceId: parsed.gatewayPriceId || null,
    isVisible: parsed.isVisible,
    sortOrder: parsed.sortOrder,
  };

  const ebook = await prisma.ebook.upsert({
    where: { id },
    update: payload,
    create: { ...payload, id },
  });

  revalidatePath('/dashboard');
  return ebook;
}

export async function deleteEbook(id: string) {
  const actor = await requireRole('ADMIN', 'COACH');
  const cleanId = z.string().trim().min(1).parse(id);

  const existing = await prisma.ebook.findUnique({
    where: { id: cleanId },
    select: { organizationId: true },
  });
  if (!existing) throw new Error('eBook no encontrado');
  assertOrgWriteAccess(actor, existing.organizationId);

  const updated = await prisma.ebook.update({
    where: { id: cleanId },
    data: { isVisible: false },
  });

  revalidatePath('/dashboard');
  return updated;
}

export async function getSignedEbookDownloadUrl(
  ebookId: string
): Promise<{ url?: string; error?: string }> {
  try {
    const user = await requireUser();
    const cleanId = z.string().trim().min(1).parse(ebookId);

    const ebook = await prisma.ebook.findUnique({ where: { id: cleanId } });
    if (!ebook || (!ebook.isVisible && user.role !== 'ADMIN' && user.role !== 'COACH')) {
      return { error: 'eBook no disponible' };
    }

    const isPrivileged =
      ebook.priceCents === 0 ||
      user.role === 'ADMIN' ||
      (user.plan || '').toUpperCase() === 'ELITE';

    if (!isPrivileged) {
      const purchase = await prisma.ebookPurchase.findUnique({
        where: { userId_ebookId: { userId: user.id, ebookId: ebook.id } },
        select: { status: true },
      });
      if (!purchase || purchase.status !== 'PAID') {
        return { error: 'Debes adquirir este eBook para descargarlo' };
      }
    }

    const token = createSignedDownloadToken({ userId: user.id, ebookId: ebook.id });
    return { url: `/api/academic/ebook-download?token=${encodeURIComponent(token)}` };
  } catch (error) {
    console.error('[SKOOL_SIGNED_EBOOK_URL_ERROR]', error);
    return { error: error instanceof Error ? error.message : 'No se pudo generar el enlace' };
  }
}

// ─── CALENDARIO ──────────────────────────────────────────────────────────────

export async function getAcademyEvents() {
  const user = await requireUser();
  try {
    const orgFilter: Prisma.AcademyEventWhereInput =
      user.role === 'ADMIN'
        ? {}
        : user.organizationId
          ? { OR: [{ organizationId: null }, { organizationId: user.organizationId }] }
          : { organizationId: null };

    return await prisma.academyEvent.findMany({
      where: { isPublished: true, ...orgFilter },
      orderBy: { startsAt: 'asc' },
    });
  } catch (error) {
    console.error('[SKOOL_GET_EVENTS_ERROR]', error);
    return [];
  }
}

export async function getAdminAcademyEvents() {
  const actor = await requireRole('ADMIN', 'COACH');
  try {
    const where: Prisma.AcademyEventWhereInput =
      actor.role === 'ADMIN'
        ? {}
        : actor.organizationId
          ? { organizationId: actor.organizationId }
          : { organizationId: null };

    return await prisma.academyEvent.findMany({
      where,
      orderBy: { startsAt: 'asc' },
    });
  } catch (error) {
    console.error('[SKOOL_GET_ADMIN_EVENTS_ERROR]', error);
    return [];
  }
}

export async function saveAcademyEvent(input: z.input<typeof saveEventSchema>) {
  const actor = await requireRole('ADMIN', 'COACH');
  const parsed = saveEventSchema.parse(input);
  const id = parsed.id && parsed.id.length > 10 ? parsed.id : crypto.randomUUID();

  if (parsed.id) {
    const existing = await prisma.academyEvent.findUnique({
      where: { id },
      select: { organizationId: true },
    });
    if (existing) assertOrgWriteAccess(actor, existing.organizationId);
  }

  const payload = {
    organizationId: actor.role === 'ADMIN' ? null : actor.organizationId || null,
    title: parsed.title,
    description: parsed.description,
    startsAt: parsed.startsAt,
    timezone: parsed.timezone,
    meetingUrl: parsed.meetingUrl ? parsed.meetingUrl : null,
    sprintDay: parsed.sprintDay ?? null,
    isPublished: parsed.isPublished,
  };

  const event = await prisma.academyEvent.upsert({
    where: { id },
    update: payload,
    create: { ...payload, id },
  });

  revalidatePath('/dashboard');
  return event;
}

export async function deleteAcademyEvent(id: string) {
  const actor = await requireRole('ADMIN', 'COACH');
  const cleanId = z.string().trim().min(1).parse(id);

  const existing = await prisma.academyEvent.findUnique({
    where: { id: cleanId },
    select: { organizationId: true },
  });
  if (!existing) throw new Error('Evento no encontrado');
  assertOrgWriteAccess(actor, existing.organizationId);

  await prisma.academyEvent.delete({ where: { id: cleanId } });
  revalidatePath('/dashboard');
  return true;
}

// ─── MIEMBROS Y GAMIFICACIÓN ─────────────────────────────────────────────────

export interface LeaderboardEntry {
  id: string;
  firstName: string;
  points: number;
  level: number;
  title: string;
}

export async function getAcademyMembersOverview() {
  const user = await requireUser();

  try {
    const [lessonsCompleted, postsCount, commentsCount, measurementsCount, settings] =
      await Promise.all([
        prisma.lessonProgress.count({ where: { userId: user.id, completed: true } }),
        prisma.communityPost.count({ where: { authorId: user.id, isHidden: false } }),
        prisma.communityComment.count({ where: { authorId: user.id, isHidden: false } }),
        prisma.measurement.count({ where: { userId: user.id } }),
        getSettingsSafe(),
      ]);

    const points =
      lessonsCompleted * 10 + postsCount * 5 + commentsCount * 3 + measurementsCount * 5;
    const levelInfo = computeMemberLevel(points);

    let leaderboard: LeaderboardEntry[] = [];

    if (settings.leaderboardEnabled) {
      const orgFilter: Prisma.UserWhereInput =
        user.role === 'ADMIN'
          ? {}
          : user.organizationId
            ? { organizationId: user.organizationId }
            : { organizationId: null };

      const [lessonGroups, postGroups, commentGroups, measurementGroups] = await Promise.all([
        prisma.lessonProgress.groupBy({
          by: ['userId'],
          where: { completed: true },
          _count: { _all: true },
        }),
        prisma.communityPost.groupBy({
          by: ['authorId'],
          where: { isHidden: false },
          _count: { _all: true },
        }),
        prisma.communityComment.groupBy({
          by: ['authorId'],
          where: { isHidden: false },
          _count: { _all: true },
        }),
        prisma.measurement.groupBy({
          by: ['userId'],
          _count: { _all: true },
        }),
      ]);

      const scoreMap = new Map<string, number>();
      const addPoints = (uid: string, delta: number) => {
        scoreMap.set(uid, (scoreMap.get(uid) || 0) + delta);
      };

      for (const row of lessonGroups) addPoints(row.userId, row._count._all * 10);
      for (const row of postGroups) addPoints(row.authorId, row._count._all * 5);
      for (const row of commentGroups) addPoints(row.authorId, row._count._all * 3);
      for (const row of measurementGroups) addPoints(row.userId, row._count._all * 5);

      const candidateIds = Array.from(scoreMap.keys());
      if (candidateIds.length > 0) {
        const users = await prisma.user.findMany({
          where: {
            id: { in: candidateIds },
            deletedAt: null,
            status: { not: 'BLOCKED' },
            ...orgFilter,
          },
          select: { id: true, name: true },
        });

        leaderboard = users
          .map((member) => {
            const memberPoints = scoreMap.get(member.id) || 0;
            const lvl = computeMemberLevel(memberPoints);
            const firstName = (member.name || 'Miembro').trim().split(/\s+/)[0] || 'Miembro';
            return {
              id: member.id,
              firstName,
              points: memberPoints,
              level: lvl.level,
              title: lvl.title,
            };
          })
          .sort((a, b) => b.points - a.points)
          .slice(0, 10);
      }
    }

    return {
      me: {
        points,
        ...levelInfo,
        lessonsCompleted,
        postsCount,
        commentsCount,
        measurementsCount,
      },
      leaderboardEnabled: settings.leaderboardEnabled,
      leaderboard,
      communityRules: settings.communityRules,
    };
  } catch (error) {
    console.error('[SKOOL_MEMBERS_OVERVIEW_ERROR]', error);
    const fallbackLevel = computeMemberLevel(0);
    return {
      me: {
        points: 0,
        ...fallbackLevel,
        lessonsCompleted: 0,
        postsCount: 0,
        commentsCount: 0,
        measurementsCount: 0,
      },
      leaderboardEnabled: true,
      leaderboard: [] as LeaderboardEntry[],
      communityRules: DEFAULT_COMMUNITY_RULES,
    };
  }
}

export async function updateAcademySettings(input: {
  leaderboardEnabled: boolean;
  communityRules: string;
}) {
  await requireRole('ADMIN');
  const parsed = updateSettingsSchema.parse(input);

  const settings = await prisma.academySettings.upsert({
    where: { id: 'default' },
    update: {
      leaderboardEnabled: parsed.leaderboardEnabled,
      communityRules: parsed.communityRules,
    },
    create: {
      id: 'default',
      leaderboardEnabled: parsed.leaderboardEnabled,
      communityRules: parsed.communityRules,
    },
  });

  revalidatePath('/dashboard');
  return settings;
}

// ─── SUBIDA SEGURA DE ARCHIVOS ───────────────────────────────────────────────

export async function uploadAcademyAsset(formData: FormData) {
  const actor = await requireRole('ADMIN', 'COACH');
  const fileEntry = formData.get('file');

  if (!(fileEntry instanceof File)) {
    return { error: 'No se recibió ningún archivo válido.' };
  }
  if (!ALLOWED_ASSET_MIMES.has(fileEntry.type)) {
    return { error: 'Tipo de archivo no permitido. Usa JPG, PNG, WEBP, AVIF o PDF.' };
  }
  if (fileEntry.size <= 0 || fileEntry.size > MAX_ASSET_BYTES) {
    return { error: 'El archivo debe pesar máximo 10 MB.' };
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const ext = (fileEntry.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const safeName = `${Date.now()}-${crypto.randomUUID()}.${ext || 'bin'}`;
    const orgSegment = actor.organizationId || 'global';
    const path = `${orgSegment}/${safeName}`;

    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadError } = await supabaseAdmin.storage
      .from('academy-assets')
      .upload(path, buffer, {
        contentType: fileEntry.type,
        upsert: false,
      });

    if (uploadError) {
      console.error('[SKOOL_ASSET_UPLOAD_ERROR]', uploadError);
      if (uploadError.message.toLowerCase().includes('bucket')) {
        return {
          error:
            'El bucket "academy-assets" no está creado en Supabase Storage. Créalo desde el panel de Supabase.',
        };
      }
      return { error: `Error al subir archivo: ${uploadError.message}` };
    }

    const { data: publicUrlData } = supabaseAdmin.storage
      .from('academy-assets')
      .getPublicUrl(path);

    return { url: publicUrlData.publicUrl, path };
  } catch (error) {
    console.error('[SKOOL_ASSET_UPLOAD_EXCEPTION]', error);
    return {
      error: error instanceof Error ? error.message : 'No se pudo subir el archivo.',
    };
  }
}
