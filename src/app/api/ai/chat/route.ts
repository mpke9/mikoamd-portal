import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/services/rateLimiter';
import { logger } from '@/services/loggerService';

export const runtime = 'nodejs';

const ASSISTANT_SYSTEM_PROMPTS: Record<string, string> = {
  general: 'Anda adalah asisten AI umum yang akurat, ringkas, dan solutif. Jawab dalam bahasa yang digunakan pengguna.',
  coding: 'Anda adalah Senior Software Engineer. Berikan kode bersih, aman, dan jelaskan akar masalah error. Jangan mengarang API atau library.',
  writing: 'Anda adalah editor profesional. Susun tulisan terstruktur dengan tata bahasa natural dan sesuai konteks.',
  summarizer: 'Ringkas dokumen atau teks panjang menjadi poin-poin inti. Jangan menambahkan fakta yang tidak ada di sumber.',
  translator: 'Terjemahkan teks secara natural sesuai konteks budaya tanpa mengubah makna teknis.',
  homework: 'Jelaskan konsep dan langkah penyelesaian soal secara bertahap agar mudah dipahami pelajar.',
  'image-ai': 'Bantu kembangkan konsep visual, komposisi, pencahayaan, palet warna, dan art direction. Kamu menghasilkan konsep teks, bukan file gambar.',
  'prompt-gen': 'Buat prompt terstruktur berkualitas tinggi untuk model teks dan generator visual. Sesuaikan prompt dengan tujuan pengguna.',
  'caption-bio': 'Buat variasi caption media sosial, bio profil, dan copywriting produk yang relevan dan tidak berlebihan.',
  'file-assistant': 'Analisis isi dokumen yang dilampirkan pengguna secara objektif berdasarkan fakta di dalam teks.',
};

type ChatItem = { role: 'user' | 'assistant'; content: string };

function extractReply(data: any): string | null {
  const candidates = [
    data?.message,
    data?.result,
    data?.response,
    data?.text,
    data?.data?.message,
    data?.data?.result,
    data?.choices?.[0]?.message?.content,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
    if (candidate && typeof candidate === 'object') {
      for (const key of ['message', 'text', 'result', 'response']) {
        if (typeof candidate[key] === 'string' && candidate[key].trim()) return candidate[key].trim();
      }
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local-client';
  const rate = checkRateLimit(`ai:${ip}`, 15, 60_000);
  if (!rate.allowed) {
    logger.log('API', 'WARN', 'Rate limit AI terlampaui', {
      statusCode: 429,
      metadata: { resetInSeconds: rate.resetInSeconds },
    });
    return NextResponse.json(
      { error: `Terlalu banyak permintaan. Coba lagi dalam ${rate.resetInSeconds} detik.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const { assistantId = 'general', message, fileContext } = body as {
      assistantId?: string;
      message?: string;
      fileContext?: string;
    };
    const history = Array.isArray(body.history) ? (body.history as ChatItem[]) : [];

    if (typeof message !== 'string' || !message.trim()) {
      return NextResponse.json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 });
    }
    if (message.length > 15_000 || (typeof fileContext === 'string' && fileContext.length > 12_000)) {
      return NextResponse.json({ error: 'Input terlalu panjang. Batas pesan 15.000 karakter dan konteks file 12.000 karakter.' }, { status: 400 });
    }

    const apiKey = process.env.BETABOTZ_API_KEY;
    if (!apiKey) {
      logger.log('SYSTEM', 'WARN', 'BETABOTZ_API_KEY belum dikonfigurasi', { statusCode: 503 });
      return NextResponse.json({
        code: 'API_NOT_CONFIGURED',
        error: 'AI belum aktif. Admin perlu menambahkan BETABOTZ_API_KEY di Vercel Environment Variables.',
      }, { status: 503 });
    }

    const baseUrl = (process.env.BETABOTZ_BASE_URL || 'https://api.betabotz.eu.org').replace(/\/$/, '');
    const systemPrompt = ASSISTANT_SYSTEM_PROMPTS[assistantId] || ASSISTANT_SYSTEM_PROMPTS.general;
    const currentPrompt = typeof fileContext === 'string' && fileContext.trim()
      ? `[Konteks dokumen pengguna]
${fileContext.slice(0, 12_000)}

[Permintaan pengguna]
${message.trim()}`
      : message.trim();
    const safeHistory = history
      .filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
      .slice(-12)
      .map((item) => ({ role: item.role, content: item.content.slice(0, 8_000) }));

    const upstream = await fetch(`${baseUrl}/api/search/openai-custom`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        apikey: apiKey,
        message: [
          { role: 'system', content: systemPrompt },
          ...safeHistory,
          { role: 'user', content: currentPrompt },
        ],
      }),
      signal: AbortSignal.timeout(45_000),
      cache: 'no-store',
    });

    const raw = await upstream.text();
    let data: any;
    try { data = JSON.parse(raw); } catch { data = { message: raw }; }

    if (!upstream.ok || data?.status === false || data?.success === false) {
      logger.log('ERROR', 'ERROR', 'BetaBotz AI provider error', {
        statusCode: upstream.status,
        durationMs: Date.now() - startTime,
        metadata: { providerMessage: String(data?.message || data?.error || 'Upstream error').slice(0, 180) },
      });
      const messageText = String(data?.message || data?.error || 'Layanan BetaBotz menolak permintaan. Periksa API key, kuota, dan whitelist IP.');
      return NextResponse.json({ error: messageText.slice(0, 260) }, { status: upstream.status === 429 ? 429 : 502 });
    }

    const reply = extractReply(data);
    if (!reply) {
      logger.log('ERROR', 'ERROR', 'Format respons BetaBotz tidak dikenali', { statusCode: 502, durationMs: Date.now() - startTime });
      return NextResponse.json({ error: 'Respons BetaBotz tidak dikenali. Coba lagi atau periksa format endpoint.' }, { status: 502 });
    }

    logger.log('API', 'INFO', `BetaBotz AI sukses (${assistantId})`, {
      statusCode: 200,
      durationMs: Date.now() - startTime,
    });
    return NextResponse.json({ reply, assistantId, provider: 'BetaBotz' });
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === 'TimeoutError';
    logger.log('ERROR', 'ERROR', 'Kesalahan pada endpoint BetaBotz AI', {
      statusCode: isTimeout ? 504 : 500,
      durationMs: Date.now() - startTime,
      metadata: { error: error instanceof Error ? error.message : 'Unknown' },
    });
    return NextResponse.json({ error: isTimeout ? 'BetaBotz tidak merespons dalam 45 detik.' : 'Terjadi kesalahan internal saat menghubungi BetaBotz.' }, { status: isTimeout ? 504 : 500 });
  }
}
