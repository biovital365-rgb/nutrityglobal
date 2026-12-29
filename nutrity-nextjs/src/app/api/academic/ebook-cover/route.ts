import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'id requerido' }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    const { data: ebook, error: dbErr } = await sb
      .from('Ebook')
      .select('coverUrl, isVisible')
      .eq('id', id)
      .maybeSingle();

    if (dbErr || !ebook || !ebook.isVisible) {
      return NextResponse.json({ error: 'Portada no encontrada' }, { status: 404 });
    }

    const storagePrefix = 'storage://academy-assets/';
    const objectPath = ebook.coverUrl.startsWith(storagePrefix)
      ? ebook.coverUrl.slice(storagePrefix.length).replace(/^\/+/, '')
      : `ebooks/${id}.jpg`;

    const { data: blob, error } = await sb.storage.from('academy-assets').download(objectPath);

    if (error || !blob) {
      return NextResponse.json({ error: 'Portada no disponible' }, { status: 404 });
    }

    const buffer = Buffer.from(await blob.arrayBuffer());
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': blob.type || 'image/jpeg',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('[EBOOK_COVER_ERROR]', error);
    return NextResponse.json({ error: 'Error cargando portada' }, { status: 500 });
  }
}
