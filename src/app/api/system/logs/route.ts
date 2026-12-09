import { NextRequest, NextResponse } from 'next/server';
import { logger, LogCategory } from '@/services/loggerService';

export async function GET(req: NextRequest) {
  const categoryParam = req.nextUrl.searchParams.get('category') as LogCategory | null;
  const logs = logger.getLogs(categoryParam || undefined);
  return NextResponse.json({ logs });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { category = 'ACTIVITY', level = 'INFO', message, metadata } = body;

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Pesan log wajib diisi.' }, { status: 400 });
    }

    const entry = logger.log(category, level, message.slice(0, 300), { metadata });
    return NextResponse.json({ entry });
  } catch {
    return NextResponse.json({ error: 'Payload log tidak valid.' }, { status: 400 });
  }
}
