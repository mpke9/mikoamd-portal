import { NextRequest, NextResponse } from 'next/server';
import { prisma, isDatabaseConfigured } from '@/services/prisma';
import { createSessionToken, hashPassword, isSessionConfigured, setSessionCookie } from '@/services/auth';
import { checkRateLimit } from '@/services/rateLimiter';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const rate = checkRateLimit(`register:${ip}`, 5, 60 * 60_000);
  if (!rate.allowed) return NextResponse.json({ error: `Batas pendaftaran dari jaringan ini tercapai. Coba lagi dalam ${rate.resetInSeconds} detik.` }, { status: 429 });

  if (!isDatabaseConfigured() || !isSessionConfigured()) {
    return NextResponse.json({ error: 'Pendaftaran akun belum aktif. Admin perlu menghubungkan PostgreSQL dan SESSION_SECRET di Vercel.' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 48) : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (name.length < 2) return NextResponse.json({ error: 'Nama minimal 2 karakter.' }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      return NextResponse.json({ error: 'Format email tidak valid.' }, { status: 400 });
    }
    if (password.length < 8 || password.length > 72) {
      return NextResponse.json({ error: 'Password harus terdiri dari 8 sampai 72 karakter.' }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) return NextResponse.json({ error: 'Email sudah terdaftar. Silakan login.' }, { status: 409 });

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { email, name, passwordHash },
      select: { id: true, email: true, name: true, username: true, avatarUrl: true, bio: true, createdAt: true },
    });
    const token = await createSessionToken(user.id);
    if (!token) return NextResponse.json({ error: 'Konfigurasi sesi belum lengkap.' }, { status: 503 });

    const response = NextResponse.json({ user });
    setSessionCookie(response, token);
    return response;
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ error: 'Pendaftaran gagal. Coba lagi.' }, { status: 500 });
  }
}
