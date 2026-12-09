import { NextRequest, NextResponse } from 'next/server';
import { getSessionUserId } from '@/services/auth';
import { isDatabaseConfigured, prisma } from '@/services/prisma';

export const runtime = 'nodejs';
const PRESETS = ['aurora', 'stars', 'grid', 'bubbles', 'mesh', 'none'];
const ACCENTS = ['violet', 'cyan', 'rose', 'emerald', 'amber', 'blue'];

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) return NextResponse.json({ synced: false });
  const userId = await getSessionUserId(request);
  if (!userId) return NextResponse.json({ synced: false });
  try {
    const settings = await prisma.appSetting.upsert({
      where: { userId },
      create: { userId },
      update: {},
      select: { theme: true, backgroundPreset: true, accentColor: true, motionEnabled: true, customBackgroundUrl: true },
    });
    return NextResponse.json({ synced: true, settings });
  } catch {
    return NextResponse.json({ synced: false, error: 'Gagal memuat pengaturan.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'Database akun belum dikonfigurasi.' }, { status: 503 });
  const userId = await getSessionUserId(request);
  if (!userId) return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
  try {
    const body = await request.json();
    const backgroundPreset = PRESETS.includes(body.backgroundPreset) ? body.backgroundPreset : 'aurora';
    const accentColor = ACCENTS.includes(body.accentColor) ? body.accentColor : 'violet';
    const motionEnabled = typeof body.motionEnabled === 'boolean' ? body.motionEnabled : true;
    const theme = body.theme === 'light' ? 'light' : 'dark';
    const customBackgroundUrl = typeof body.customBackgroundUrl === 'string' ? body.customBackgroundUrl.trim().slice(0, 1000) : '';
    if (customBackgroundUrl) {
      try {
        const parsed = new URL(customBackgroundUrl);
        if (parsed.protocol !== 'https:') throw new Error('invalid');
      } catch {
        return NextResponse.json({ error: 'Background custom harus berupa URL HTTPS yang valid.' }, { status: 400 });
      }
    }
    const settings = await prisma.appSetting.upsert({
      where: { userId },
      create: { userId, backgroundPreset, accentColor, motionEnabled, theme, customBackgroundUrl: customBackgroundUrl || null },
      update: { backgroundPreset, accentColor, motionEnabled, theme, customBackgroundUrl: customBackgroundUrl || null },
      select: { theme: true, backgroundPreset: true, accentColor: true, motionEnabled: true, customBackgroundUrl: true },
    });
    return NextResponse.json({ settings });
  } catch {
    return NextResponse.json({ error: 'Gagal menyimpan pengaturan.' }, { status: 500 });
  }
}
