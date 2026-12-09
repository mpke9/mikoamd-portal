import { NextResponse } from 'next/server';
import { logger } from '@/services/loggerService';

export async function GET() {
  const metrics = logger.getMetrics();

  return NextResponse.json({
    status: 'OPERATIONAL',
    timestamp: new Date().toISOString(),
    integrations: {
      geminiAi: Boolean(process.env.GEMINI_API_KEY),
      mediaWorker: Boolean(process.env.MEDIA_RESOLVER_ENDPOINT),
      database: Boolean(process.env.DATABASE_URL),
    },
    metrics,
  });
}
