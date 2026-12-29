import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUser } from '@/lib/authz';
import { verifySignedDownloadToken } from '@/lib/signed-url';
import { getSupabaseAdmin } from '@/lib/supabase';

function sanitizeFilename(title: string): string {
  const base = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `${base || 'ebook-nutrity'}.pdf`;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');
    if (!token) {
      return NextResponse.json({ error: 'Token requerido' }, { status: 400 });
    }

    const verified = verifySignedDownloadToken(token);
    if (!verified) {
      return NextResponse.json({ error: 'Enlace inválido o expirado' }, { status: 401 });
    }

    const user = await getAuthenticatedUser();
    if (!user || user.status === 'BLOCKED') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    if (user.id !== verified.userId) {
      return NextResponse.json({ error: 'Prohibido' }, { status: 403 });
    }

    const ebook = await prisma.ebook.findUnique({ where: { id: verified.ebookId } });
    if (!ebook || (!ebook.isVisible && user.role !== 'ADMIN' && user.role !== 'COACH')) {
      return NextResponse.json({ error: 'eBook no encontrado' }, { status: 404 });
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
        return NextResponse.json({ error: 'Acceso denegado a este eBook' }, { status: 403 });
      }
    }

    const filename = sanitizeFilename(ebook.title);
    const storagePrefix = 'storage://academy-assets/';

    if (ebook.fileUrl.startsWith(storagePrefix)) {
      const objectPath = ebook.fileUrl.slice(storagePrefix.length).replace(/^\/+/, '');
      const { data: blob, error: dlError } = await getSupabaseAdmin()
        .storage.from('academy-assets')
        .download(objectPath);
      if (dlError || !blob) {
        console.error('[EBOOK_STORAGE_DOWNLOAD_ERROR]', { ebookId: ebook.id, error: dlError?.message });
        return NextResponse.json({ error: 'No se pudo obtener el archivo privado' }, { status: 502 });
      }
      const buffer = Buffer.from(await blob.arrayBuffer());
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': blob.type || 'application/pdf',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    if (!ebook.fileUrl || !ebook.fileUrl.startsWith('https://')) {
      return NextResponse.json({ error: 'Origen de archivo inválido' }, { status: 400 });
    }

    const upstream = await fetch(ebook.fileUrl, { cache: 'no-store' });
    if (!upstream.ok || !upstream.body) {
      console.error('[EBOOK_DOWNLOAD_UPSTREAM_ERROR]', {
        ebookId: ebook.id,
        status: upstream.status,
      });
      return NextResponse.json({ error: 'No se pudo obtener el archivo' }, { status: 502 });
    }

    const contentType = upstream.headers.get('content-type') || 'application/pdf';

    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('[EBOOK_DOWNLOAD_ERROR]', error);
    return NextResponse.json({ error: 'Error interno al descargar eBook' }, { status: 500 });
  }
}
