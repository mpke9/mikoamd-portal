import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/services/rateLimiter';
import { logger } from '@/services/loggerService';

const ASSISTANT_SYSTEM_PROMPTS: Record<string, string> = {
  general: 'Anda adalah asisten AI umum yang akurat, ringkas, dan solutif.',
  coding: 'Anda adalah Senior Software Engineer. Berikan kode bersih, aman, dan jelaskan akar masalah error.',
  writing: 'Anda adalah editor profesional. Susun tulisan terstruktur dengan tata bahasa natural.',
  summarizer: 'Ringkas dokumen atau teks panjang menjadi poin-poin inti yang mudah dipindai.',
  translator: 'Terjemahkan teks secara natural sesuai konteks budaya tanpa mengubah makna teknis.',
  homework: 'Jelaskan konsep dan langkah penyelesaian soal secara bertahap agar mudah dipahami.',
  'image-ai': 'Kembangkan konsep visual, komposisi pencahayaan, dan deskripsi desain yang siap dipakai.',
  'prompt-gen': 'Buat prompt terstruktur berkualitas tinggi untuk Gemini, ChatGPT, Claude, atau generator visual.',
  'caption-bio': 'Buat variasi caption media sosial, bio profil, dan deskripsi produk yang menarik.',
  'file-assistant': 'Analisis isi dokumen yang dilampirkan pengguna secara objektif berdasarkan fakta di dalam teks.',
};

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  const ip = req.headers.get('x-forwarded-for') || 'local-client';

  const rate = checkRateLimit(`ai:${ip}`, 15, 60_000);
  if (!rate.allowed) {
    logger.log('API', 'WARN', 'Rate limit AI terlampaui', {
      statusCode: 429,
      metadata: { ip, resetInSeconds: rate.resetInSeconds },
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

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return NextResponse.json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 });
    }

    if (message.length > 15_000) {
      return NextResponse.json({ error: 'Panjang input melebihi batas 15.000 karakter.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      logger.log('SYSTEM', 'WARN', 'Permintaan AI ditolak karena GEMINI_API_KEY belum dikonfigurasi', {
        statusCode: 503,
      });
      return NextResponse.json(
        {
          code: 'API_NOT_CONFIGURED',
          error:
            'Layanan AI belum aktif. Tambahkan GEMINI_API_KEY pada Environment Variables di Vercel atau file .env.local untuk mengaktifkan fitur ini.',
        },
        { status: 503 }
      );
    }

    const systemInstruction =
      ASSISTANT_SYSTEM_PROMPTS[assistantId] || ASSISTANT_SYSTEM_PROMPTS.general;
    const composedPrompt = fileContext
      ? `[Konteks Dokumen Pengguna (maks 12.000 karakter)]:\n${fileContext.slice(0, 12_000)}\n\n[Permintaan]:\n${message}`
      : message;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: composedPrompt }] }],
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      logger.log('ERROR', 'ERROR', 'Upstream AI provider error', {
        statusCode: response.status,
        durationMs: Date.now() - startTime,
        metadata: { detail: errText.slice(0, 200) },
      });
      return NextResponse.json(
        { error: 'Penyedia AI sedang mengalami gangguan. Silakan coba beberapa saat lagi.' },
        { status: 502 }
      );
    }

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Tidak ada respons dari model.';

    logger.log('API', 'INFO', `AI Chat sukses (${assistantId})`, {
      statusCode: 200,
      durationMs: Date.now() - startTime,
    });

    return NextResponse.json({ reply, assistantId });
  } catch (err) {
    logger.log('ERROR', 'ERROR', 'Kesalahan internal pada endpoint AI', {
      statusCode: 500,
      durationMs: Date.now() - startTime,
      metadata: { error: err instanceof Error ? err.message : 'Unknown' },
    });
    return NextResponse.json({ error: 'Terjadi kesalahan internal server.' }, { status: 500 });
  }
}
