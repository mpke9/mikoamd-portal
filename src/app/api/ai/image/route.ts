import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/services/rateLimiter';
import { logger } from '@/services/loggerService';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const rate = checkRateLimit(`ai-image:${ip}`, 4, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: `Batas generate gambar tercapai. Coba lagi dalam ${rate.resetInSeconds} detik.` }, { status: 429 });
  }

  const apiKey = process.env.BETABOTZ_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ code: 'API_NOT_CONFIGURED', error: 'Fitur gambar belum aktif. Admin perlu menambahkan BETABOTZ_API_KEY di Vercel.' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const logic = typeof body.style === 'string' ? body.style.trim().slice(0, 600) : '';
    if (prompt.length < 4) return NextResponse.json({ error: 'Deskripsi gambar minimal 4 karakter.' }, { status: 400 });
    if (prompt.length > 1800) return NextResponse.json({ error: 'Deskripsi gambar maksimal 1.800 karakter.' }, { status: 400 });

    const baseUrl = (process.env.BETABOTZ_BASE_URL || 'https://api.betabotz.eu.org').replace(/\/$/, '');
    const endpoint = new URL(`${baseUrl}/api/search/openai-image`);
    endpoint.searchParams.set('text', prompt);
    endpoint.searchParams.set('logic', logic || 'Buat satu gambar sesuai prompt pengguna. Pertahankan detail, komposisi, dan gaya yang diminta.');
    endpoint.searchParams.set('apikey', apiKey);

    const upstream = await fetch(endpoint, { method: 'GET', cache: 'no-store', signal: AbortSignal.timeout(90_000) });
    const contentType = upstream.headers.get('content-type') || '';
    if (!upstream.ok) {
      const errorText = await upstream.text();
      logger.log('ERROR', 'ERROR', 'BetaBotz image provider error', {
        statusCode: upstream.status,
        metadata: { detail: errorText.slice(0, 180) },
      });
      return NextResponse.json({ error: 'BetaBotz gagal membuat gambar. Periksa API key, kuota, dan whitelist IP.' }, { status: upstream.status === 429 ? 429 : 502 });
    }

    const image = await upstream.arrayBuffer();
    if (!image.byteLength || image.byteLength > 12 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ukuran hasil gambar kosong atau melebihi batas 12 MB.' }, { status: 502 });
    }

    const bytes = new Uint8Array(image);
    const isPng = bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isWebp = bytes.length > 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
    const isGif = bytes.length > 6 && String.fromCharCode(...bytes.slice(0, 3)) === 'GIF';
    const detectedType = isPng ? 'image/png' : isJpeg ? 'image/jpeg' : isWebp ? 'image/webp' : isGif ? 'image/gif' : '';
    const responseType = contentType.toLowerCase().startsWith('image/') ? contentType.split(';')[0] : detectedType;

    if (!responseType) {
      const raw = new TextDecoder().decode(bytes);
      let data: any;
      try { data = JSON.parse(raw); } catch { data = null; }
      const possibleUrl = data?.result?.url || data?.result || data?.url || data?.message;
      if (typeof possibleUrl === 'string' && /^https:\/\//i.test(possibleUrl)) {
        return NextResponse.json({ imageUrl: possibleUrl, provider: 'BetaBotz' });
      }
      logger.log('ERROR', 'WARN', 'Format hasil BetaBotz image tidak dikenali', { statusCode: 502 });
      return NextResponse.json({ error: 'Format hasil dari BetaBotz tidak dikenali.' }, { status: 502 });
    }

    logger.log('API', 'INFO', 'BetaBotz image generation sukses', { statusCode: 200, metadata: { bytes: image.byteLength, contentType: responseType } });
    return new NextResponse(image, {
      status: 200,
      headers: {
        'Content-Type': responseType,
        'Content-Length': String(image.byteLength),
        'Cache-Control': 'no-store, max-age=0',
        'X-Image-Provider': 'BetaBotz',
      },
    });
  } catch (error) {
    const timeout = error instanceof Error && error.name === 'TimeoutError';
    logger.log('ERROR', 'ERROR', 'BetaBotz image generation error', {
      statusCode: timeout ? 504 : 500,
      metadata: { error: error instanceof Error ? error.message : 'Unknown' },
    });
    return NextResponse.json({ error: timeout ? 'BetaBotz terlalu lama membuat gambar. Coba prompt yang lebih sederhana.' : 'Gagal menghubungi BetaBotz image API.' }, { status: timeout ? 504 : 500 });
  }
}
