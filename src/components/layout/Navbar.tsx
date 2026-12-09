'use client';

import React from 'react';
import { Menu, ArrowLeft, Moon, Sun, Terminal, UserCircle2 } from 'lucide-react';

export type ActiveRoute =
  | 'profile'
  | 'tools'
  | 'ai-center'
  | 'productivity'
  | 'system-status'
  | 'appearance'
  | 'account';

interface NavbarProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  onOpenMenu: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  subViewTitle?: string | null;
  onBackFromSubView?: () => void;
  userName?: string | null;
  onOpenAccount: () => void;
}

export function Navbar({
  activeRoute,
  onNavigate,
  onOpenMenu,
  isDark,
  onToggleTheme,
  subViewTitle,
  onBackFromSubView,
  userName,
  onOpenAccount,
}: NavbarProps) {
  const showBack = Boolean(subViewTitle) || activeRoute !== 'profile';

  const handleBack = () => {
    if (subViewTitle && onBackFromSubView) {
      onBackFromSubView();
      return;
    }
    onNavigate('profile');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {showBack && (
            <button
              onClick={handleBack}
              aria-label="Kembali"
              className="p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => onNavigate('profile')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center font-semibold text-sm tracking-tight">
              m.
            </div>
            <div>
              <span className="font-semibold text-sm sm:text-base tracking-tight text-zinc-900 dark:text-zinc-100 block leading-none">
                mikoAMD
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {subViewTitle ? subViewTitle : activeRoute.replace('-', ' ').toUpperCase()}
              </span>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => onNavigate('system-status')}
            title="System Status & Logs"
            className="p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
          >
            <Terminal className="w-4 h-4" />
          </button>

          <button
            onClick={onOpenAccount}
            title={userName ? `Akun ${userName}` : 'Login atau mode tamu'}
            className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-2 text-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <UserCircle2 className="h-4 w-4" />
            <span>{userName || 'Akun'}</span>
          </button>
          <button
            onClick={onOpenAccount}
            aria-label="Buka akun"
            className="sm:hidden p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          ><UserCircle2 className="w-4 h-4" /></button>
          <button
            onClick={onToggleTheme}
            aria-label="Ganti Tema"
            className="p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onOpenMenu}
            aria-label="Buka Menu Navigasi"
            className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
