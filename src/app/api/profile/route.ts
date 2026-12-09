import { NextRequest, NextResponse } from 'next/server';
import { getSessionUserId } from '@/services/auth';
import { isDatabaseConfigured, prisma } from '@/services/prisma';

export const runtime = 'nodejs';

export async function PATCH(request: NextRequest) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'Database akun belum dikonfigurasi.' }, { status: 503 });
  const userId = await getSessionUserId(request);
  if (!userId) return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });

  try {
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 48) : undefined;
    const username = typeof body.username === 'string' ? (body.username.trim() ? body.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) : null) : undefined;
    const bio = typeof body.bio === 'string' ? body.bio.trim().slice(0, 180) : undefined;
    const avatarUrl = typeof body.avatarUrl === 'string' ? body.avatarUrl.trim().slice(0, 500) : undefined;

    if (name !== undefined && name.length < 2) return NextResponse.json({ error: 'Nama minimal 2 karakter.' }, { status: 400 });
    if (username !== undefined && username !== null && username.length < 3) return NextResponse.json({ error: 'Username minimal 3 karakter.' }, { status: 400 });
    if (avatarUrl) {
      try {
        const parsed = new URL(avatarUrl);
        if (parsed.protocol !== 'https:') throw new Error('invalid');
      } catch {
        return NextResponse.json({ error: 'URL foto profil harus memakai HTTPS.' }, { status: 400 });
      }
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { ...(name !== undefined ? { name } : {}), ...(username !== undefined ? { username } : {}), ...(bio !== undefined ? { bio } : {}), ...(avatarUrl !== undefined ? { avatarUrl: avatarUrl || null } : {}) },
      select: { id: true, email: true, name: true, username: true, avatarUrl: true, bio: true, createdAt: true },
    });
    return NextResponse.json({ user });
  } catch (error) {
    const message = error instanceof Error && error.message.includes('Unique constraint') ? 'Username sudah dipakai akun lain.' : 'Gagal menyimpan profil.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
