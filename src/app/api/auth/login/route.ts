import { NextRequest, NextResponse } from 'next/server';
import { prisma, isDatabaseConfigured } from '@/services/prisma';
import { createSessionToken, isSessionConfigured, setSessionCookie, verifyPassword } from '@/services/auth';
import { checkRateLimit } from '@/services/rateLimiter';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const rate = checkRateLimit(`login:${ip}`, 8, 15 * 60_000);
  if (!rate.allowed) return NextResponse.json({ error: `Terlalu banyak percobaan login. Coba lagi dalam ${rate.resetInSeconds} detik.` }, { status: 429 });

  if (!isDatabaseConfigured() || !isSessionConfigured()) {
    return NextResponse.json({ error: 'Login belum aktif. Admin perlu menghubungkan PostgreSQL dan SESSION_SECRET di Vercel.' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) return NextResponse.json({ error: 'Email dan password wajib diisi.' }, { status: 400 });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ error: 'Email atau password salah.' }, { status: 401 });
    }

    const token = await createSessionToken(user.id);
    if (!token) return NextResponse.json({ error: 'Konfigurasi sesi belum lengkap.' }, { status: 503 });
    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        username: user.username,
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        createdAt: user.createdAt,
      },
    });
    setSessionCookie(response, token);
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Login gagal. Coba lagi.' }, { status: 500 });
  }
}
