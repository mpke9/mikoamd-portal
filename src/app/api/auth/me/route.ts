import { NextRequest, NextResponse } from 'next/server';
import { getSessionUserId, isSessionConfigured } from '@/services/auth';
import { isDatabaseConfigured, prisma } from '@/services/prisma';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const enabled = isDatabaseConfigured() && isSessionConfigured();
  if (!enabled) return NextResponse.json({ enabled: false, user: null });
  const userId = await getSessionUserId(request);
  if (!userId) return NextResponse.json({ enabled: true, user: null });
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, username: true, avatarUrl: true, bio: true, createdAt: true },
    });
    return NextResponse.json({ enabled: true, user });
  } catch {
    return NextResponse.json({ enabled: true, user: null, error: 'Gagal memuat akun.' }, { status: 500 });
  }
}
