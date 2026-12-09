import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/services/loggerService';
import { checkRateLimit } from '@/services/rateLimiter';

const ALLOWED_DOMAINS = [
  'youtube.com',
  'youtu.be',
  'tiktok.com',
  'instagram.com',
];

function isAllowedPublicUrl(rawUrl: string): { valid: boolean; platform?: string; reason?: string } {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, reason: 'Protokol URL harus HTTP atau HTTPS.' };
    }
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (
      hostname === 'localhost' ||
      hostname.startsWith('127.') ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('10.')
    ) {
      return { valid: false, reason: 'Alamat jaringan lokal tidak diizinkan.' };
    }

    const matched = ALLOWED_DOMAINS.find(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );
    if (!matched) {
      return {
        valid: false,
        reason: 'Platform belum didukung. Saat ini hanya mendukung tautan publik YouTube, TikTok, dan Instagram.',
      };
    }

    return { valid: true, platform: matched };
  } catch {
    return { valid: false, reason: 'Format URL tidak valid.' };
  }
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'local-client';
  const rate = checkRateLimit(`media:${ip}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Batas permintaan tercapai. Tunggu 1 menit.' }, { status: 429 });
  }

  const { url } = await req.json();
  if (!url || typeof url !== 'string') {
    return NextResponse.json({ error: 'Masukkan tautan video yang valid.' }, { status: 400 });
  }

  const check = isAllowedPublicUrl(url.trim());
  if (!check.valid) {
    return NextResponse.json({ error: check.reason }, { status: 400 });
  }

  const resolverEndpoint = process.env.MEDIA_RESOLVER_ENDPOINT;
  if (!resolverEndpoint) {
    logger.log('SYSTEM', 'WARN', 'Media resolver belum dikonfigurasi', {
      metadata: { platform: check.platform },
    });
    return NextResponse.json(
      {
        code: 'SERVICE_NOT_CONFIGURED',
        platform: check.platform,
        error:
          'Backend Media Worker (MEDIA_RESOLVER_ENDPOINT) belum aktif. Hubungkan microservice yt-dlp / Cobalt legal pada Environment Variables untuk memproses unduhan MP4/MP3.',
      },
      { status: 503 }
    );
  }

  const workerRes = await fetch(resolverEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.MEDIA_RESOLVER_TOKEN
        ? { Authorization: `Bearer ${process.env.MEDIA_RESOLVER_TOKEN}` }
        : {}),
    },
    body: JSON.stringify({ url: url.trim() }),
  });

  if (!workerRes.ok) {
    return NextResponse.json(
      { error: 'Konten bersifat privat, dilindungi DRM, atau gagal diambil oleh worker.' },
      { status: 422 }
    );
  }

  const mediaData = await workerRes.json();
  return NextResponse.json({ platform: check.platform, ...mediaData });
}
