'use client';

import React from 'react';
import { X, User, Wrench, Bot, CalendarCheck, Activity, ArrowUpRight, Palette, UserCircle2 } from 'lucide-react';
import { ActiveRoute } from './Navbar';

interface NavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeRoute: ActiveRoute;
  onSelectRoute: (route: ActiveRoute) => void;
}

const MENU_ITEMS: {
  id: ActiveRoute;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'profile',
    title: 'Personal Profile',
    subtitle: 'Tentang saya, keahlian, & kontak',
    icon: User,
  },
  {
    id: 'tools',
    title: 'Multifunctional Tools Center',
    subtitle: 'Image, Video/Audio, Brat, Text, PDF, & Downloader',
    icon: Wrench,
  },
  {
    id: 'ai-center',
    title: 'AI Assistant Center',
    subtitle: '10 mode asisten dengan BetaBotz API',
    icon: Bot,
  },
  {
    id: 'productivity',
    title: 'Notes & Personal Utilities',
    subtitle: 'Catatan autosave, kalkulator ilmiah, timer, & konverter',
    icon: CalendarCheck,
  },
  {
    id: 'appearance',
    title: 'Appearance Studio',
    subtitle: 'Background animasi, warna, dan tema',
    icon: Palette,
  },
  {
    id: 'account',
    title: 'Akun & Profil Pengguna',
    subtitle: 'Login opsional dan edit profil akun',
    icon: UserCircle2,
  },
  {
    id: 'system-status',
    title: 'System Status & Logs',
    subtitle: 'Monitoring kesehatan backend, API, & developer console',
    icon: Activity,
  },
];

export function NavigationDrawer({
  isOpen,
  onClose,
  activeRoute,
  onSelectRoute,
}: NavigationDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
      />

      <aside className="relative w-full max-w-md bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 h-full p-6 flex flex-col justify-between shadow-2xl">
        <div>
          <div className="flex items-center justify-between pb-6 border-b border-zinc-200 dark:border-zinc-800">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Navigasi Aplikasi
            </span>
            <button
              onClick={onClose}
              aria-label="Tutup Menu"
              className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="mt-6 space-y-2">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectRoute(item.id);
                    onClose();
                  }}
                  className={`w-full flex items-start justify-between p-3.5 rounded-xl border text-left transition-all ${
                    isActive
                      ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100/80 dark:bg-zinc-900'
                      : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-900/60'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="p-2 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-medium text-sm text-zinc-900 dark:text-zinc-100">
                        {item.title}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-zinc-400 shrink-0 mt-1" />
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500">
          <span>mikoAMD Platform v1.0</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Client Engine Ready
          </span>
        </div>
      </aside>
    </div>
  );
}
