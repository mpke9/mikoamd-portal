import { NextResponse } from 'next/server';
import { logger } from '@/services/loggerService';

export async function GET() {
  const metrics = logger.getMetrics();

  return NextResponse.json({
    status: 'OPERATIONAL',
    timestamp: new Date().toISOString(),
    integrations: {
      betaBotz: Boolean(process.env.BETABOTZ_API_KEY),
      mediaWorker: Boolean(process.env.BETABOTZ_API_KEY),
      accountDatabase: Boolean(process.env.DATABASE_URL && process.env.SESSION_SECRET),
      database: Boolean(process.env.DATABASE_URL),
    },
    metrics,
  });
}
