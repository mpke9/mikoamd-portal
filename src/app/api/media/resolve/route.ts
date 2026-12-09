import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/services/loggerService';
import { checkRateLimit } from '@/services/rateLimiter';

export const runtime = 'nodejs';
const ALLOWED_DOMAINS = [
  'youtube.com', 'youtu.be', 'tiktok.com', 'instagram.com', 'facebook.com',
  'fb.watch', 'x.com', 'twitter.com', 'capcut.com', 'pin.it', 'pinterest.com',
  'douyin.com', 'v.douyin.com', 'likee.video', 'snackvideo.com',
];

function isAllowedPublicUrl(rawUrl: string): { valid: boolean; platform?: string; reason?: string } {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return { valid: false, reason: 'URL harus memakai HTTP atau HTTPS.' };
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.startsWith('127.') || hostname.startsWith('10.') || hostname.startsWith('192.168.') || hostname.startsWith('169.254.')) {
      return { valid: false, reason: 'Alamat jaringan lokal tidak diizinkan.' };
    }
    const matched = ALLOWED_DOMAINS.find((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
    if (!matched) return { valid: false, reason: 'Platform belum didukung oleh BetaBotz. Gunakan tautan publik dari platform media sosial yang didukung.' };
    return { valid: true, platform: matched };
  } catch {
    return { valid: false, reason: 'Format URL tidak valid.' };
  }
}

function normalizeMedias(items: any[]): Array<{ url: string; label: string; type: string; quality?: string; extension?: string }> {
  return items.flatMap((item, index) => {
    const rawUrl = typeof item === 'string' ? item : item?.url || item?.download || item?.link;
    if (typeof rawUrl !== 'string') return [];
    try {
      const parsed = new URL(rawUrl);
      if (!['https:', 'http:'].includes(parsed.protocol)) return [];
    } catch { return []; }
    const type = String(item?.type || item?.mime_type || item?.extension || '').toLowerCase();
    const quality = typeof item?.quality === 'string' ? item.quality : undefined;
    const extension = typeof item?.extension === 'string' ? item.extension : undefined;
    return [{ url: rawUrl, label: quality || extension?.toUpperCase() || (type.includes('audio') ? 'Audio' : `Media ${index + 1}`), type: type.includes('audio') || type.includes('mp3') ? 'audio' : 'video', ...(quality ? { quality } : {}), ...(extension ? { extension } : {}) }];
  });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local-client';
  const rate = checkRateLimit(`media:${ip}`, 10, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: 'Batas permintaan tercapai. Tunggu sebentar.' }, { status: 429 });

  try {
    const body = await req.json();
    const url = typeof body.url === 'string' ? body.url.trim() : '';
    if (!url) return NextResponse.json({ error: 'Masukkan tautan media.' }, { status: 400 });
    const check = isAllowedPublicUrl(url);
    if (!check.valid) return NextResponse.json({ error: check.reason }, { status: 400 });

    const apiKey = process.env.BETABOTZ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ code: 'API_NOT_CONFIGURED', error: 'Downloader belum aktif. Admin perlu menambahkan BETABOTZ_API_KEY di Vercel Environment Variables.' }, { status: 503 });
    }

    const baseUrl = (process.env.BETABOTZ_BASE_URL || 'https://api.betabotz.eu.org').replace(/\/$/, '');
    const endpoint = new URL(`${baseUrl}/api/download/allin`);
    endpoint.searchParams.set('url', url);
    endpoint.searchParams.set('apikey', apiKey);
    const response = await fetch(endpoint, { method: 'GET', cache: 'no-store', signal: AbortSignal.timeout(45_000) });
    const data = await response.json().catch(() => null);

    if (!response.ok || data?.status === false || data?.success === false) {
      logger.log('ERROR', 'WARN', 'BetaBotz downloader menolak permintaan', {
        statusCode: response.status,
        metadata: { platform: check.platform, providerMessage: String(data?.message || data?.error || '').slice(0, 160) },
      });
      return NextResponse.json({ error: String(data?.message || data?.error || 'BetaBotz gagal memproses tautan. Periksa API key, kuota, dan whitelist IP.') }, { status: response.status === 429 ? 429 : 502 });
    }

    const medias = normalizeMedias(Array.isArray(data?.result?.medias) ? data.result.medias : []);
    if (medias.length === 0) return NextResponse.json({ error: 'BetaBotz tidak menemukan file media pada tautan tersebut.' }, { status: 404 });

    logger.log('API', 'INFO', 'BetaBotz downloader sukses', { statusCode: 200, metadata: { platform: check.platform, mediaCount: medias.length } });
    return NextResponse.json({ provider: 'BetaBotz', platform: check.platform, title: data?.result?.title || data?.result?.caption || '', downloads: medias });
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === 'TimeoutError';
    logger.log('ERROR', 'ERROR', 'BetaBotz downloader error', { statusCode: isTimeout ? 504 : 500, metadata: { error: error instanceof Error ? error.message : 'Unknown' } });
    return NextResponse.json({ error: isTimeout ? 'BetaBotz terlalu lama merespons.' : 'Gagal menghubungi BetaBotz.' }, { status: isTimeout ? 504 : 500 });
  }
}
