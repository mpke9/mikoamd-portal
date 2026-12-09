'use client';

import React from 'react';
import { Check, Palette, Sparkles, Waves } from 'lucide-react';
import type { AccentColor, BackgroundPreset } from '@/components/layout/BackgroundLayer';

export interface AppearanceSettings {
  backgroundPreset: BackgroundPreset;
  accentColor: AccentColor;
  motionEnabled: boolean;
  theme: 'dark' | 'light';
  customBackgroundUrl: string;
}

interface Props {
  settings: AppearanceSettings;
  onChange: (settings: AppearanceSettings) => void;
  isSignedIn: boolean;
}

const BACKGROUNDS: { id: BackgroundPreset; name: string; description: string; className: string }[] = [
  { id: 'aurora', name: 'Aurora', description: 'Gradasi aurora bergerak', className: 'preview-aurora' },
  { id: 'stars', name: 'Starfield', description: 'Bintang dan glow halus', className: 'preview-stars' },
  { id: 'grid', name: 'Neon Grid', description: 'Grid futuristik', className: 'preview-grid' },
  { id: 'bubbles', name: 'Floating Orbs', description: 'Lingkaran mengambang', className: 'preview-bubbles' },
  { id: 'mesh', name: 'Gradient Mesh', description: 'Mesh warna lembut', className: 'preview-mesh' },
  { id: 'none', name: 'Clean', description: 'Tanpa efek background', className: 'preview-clean' },
];
const ACCENTS: { id: AccentColor; name: string; color: string }[] = [
  { id: 'violet', name: 'Violet', color: '#8b5cf6' },
  { id: 'cyan', name: 'Cyan', color: '#06b6d4' },
  { id: 'rose', name: 'Rose', color: '#f43f5e' },
  { id: 'emerald', name: 'Emerald', color: '#10b981' },
  { id: 'amber', name: 'Amber', color: '#f59e0b' },
  { id: 'blue', name: 'Blue', color: '#3b82f6' },
];

export function AppearanceView({ settings, onChange, isSignedIn }: Props) {
  const update = (patch: Partial<AppearanceSettings>) => onChange({ ...settings, ...patch });

  return (
    <section className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6">
      <div>
        <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-500"><Palette className="h-4 w-4" /> Workspace appearance</div>
        <h1 className="text-2xl font-bold tracking-tight">Atur tampilan website</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-500">Pilih background, warna aksen, dan animasi. Perubahan langsung terlihat dan otomatis tersimpan di browser.</p>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white/75 p-5 shadow-sm backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/65">
        <div className="mb-4 flex items-center gap-2"><Waves className="h-4 w-4 text-violet-500" /><h2 className="font-semibold">Background animation</h2></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {BACKGROUNDS.map((item) => {
            const active = settings.backgroundPreset === item.id;
            return (
              <button key={item.id} onClick={() => update({ backgroundPreset: item.id })} className={`overflow-hidden rounded-xl border text-left transition ${active ? 'border-violet-500 ring-2 ring-violet-500/20' : 'border-zinc-200 hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-500'}`}>
                <div className={`background-preview ${item.className}`} style={{ '--preview-accent': ACCENTS.find((a) => a.id === settings.accentColor)?.color || '#8b5cf6' } as React.CSSProperties}>
                  {active && <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-white text-violet-600 shadow"><Check className="h-4 w-4" /></span>}
                </div>
                <div className="p-3"><div className="text-sm font-medium">{item.name}</div><div className="mt-0.5 text-[11px] text-zinc-500">{item.description}</div></div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white/75 p-5 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/65">
        <h2 className="font-semibold">Background milik sendiri</h2>
        <p className="mt-1 text-xs text-zinc-500">Tempel URL gambar HTTPS. Gambar ini dipasang di atas preset pilihan dan bisa dihapus kapan saja.</p>
        <input type="url" value={settings.customBackgroundUrl} onChange={(event) => update({ customBackgroundUrl: event.target.value })} placeholder="https://contoh.com/background.jpg" className="mt-3 w-full rounded-xl border border-zinc-300 bg-transparent px-3 py-2.5 text-sm dark:border-zinc-700" />
        {settings.customBackgroundUrl && <button onClick={() => update({ customBackgroundUrl: '' })} className="mt-2 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs dark:border-zinc-700">Hapus background custom</button>}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white/75 p-5 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/65">
          <div className="mb-4 flex items-center gap-2"><Palette className="h-4 w-4 text-violet-500" /><h2 className="font-semibold">Accent color</h2></div>
          <div className="grid grid-cols-3 gap-2">
            {ACCENTS.map((accent) => (
              <button key={accent.id} onClick={() => update({ accentColor: accent.id })} className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs ${settings.accentColor === accent.id ? 'border-violet-500 bg-violet-500/5' : 'border-zinc-200 dark:border-zinc-700'}`}>
                <span className="h-5 w-5 rounded-full" style={{ background: accent.color }} />{accent.name}
                {settings.accentColor === accent.id && <Check className="ml-auto h-3.5 w-3.5 text-violet-500" />}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white/75 p-5 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/65">
          <div className="mb-4 flex items-center gap-2"><Sparkles className="h-4 w-4 text-violet-500" /><h2 className="font-semibold">Motion & theme</h2></div>
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
            <span><span className="block text-sm font-medium">Animated background</span><span className="mt-0.5 block text-[11px] text-zinc-500">Matikan untuk mengurangi gerakan dan beban visual.</span></span>
            <input type="checkbox" checked={settings.motionEnabled} onChange={(event) => update({ motionEnabled: event.target.checked })} className="h-4 w-4 accent-violet-600" />
          </label>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => update({ theme: 'dark' })} className={`rounded-xl border p-3 text-sm ${settings.theme === 'dark' ? 'border-violet-500 bg-violet-500/10' : 'border-zinc-200 dark:border-zinc-700'}`}>Dark mode</button>
            <button onClick={() => update({ theme: 'light' })} className={`rounded-xl border p-3 text-sm ${settings.theme === 'light' ? 'border-violet-500 bg-violet-500/10' : 'border-zinc-200 dark:border-zinc-700'}`}>Light mode</button>
          </div>
        </div>
      </div>
      <p className="text-xs text-zinc-500">{isSignedIn ? 'Pengaturan juga disinkronkan ke akun saat database aktif.' : 'Mode tamu: pengaturan tersimpan di browser/perangkat ini.'}</p>
    </section>
  );
}
