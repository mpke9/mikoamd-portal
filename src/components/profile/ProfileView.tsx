'use client';

import React from 'react';
import {
  Wrench,
  Bot,
  Mail,
  Globe,
  CheckCircle2,
  MessageCircle,
  Instagram,
  Music2,
  Palette,
  UserCircle2,
} from 'lucide-react';
import { ActiveRoute } from '../layout/Navbar';
import type { AccountUser } from '../account/AccountView';

interface ProfileViewProps {
  onNavigate: (route: ActiveRoute) => void;
  user: AccountUser | null;
}

const TECH_STACK = [
  'Desain',
  'Video Editing',
  'Selling',
  'Buying',
  'Nyoling',
  'Dan Lain-lain',
];

export function ProfileView({ onNavigate, user }: ProfileViewProps) {
  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-medium backdrop-blur">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Jatim Blitar • Pelajar
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Miko Ahmad
            </h1>
            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 font-medium">
              Pelajar Biasa
            </p>
          </div>

          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
            Teruslah belajar dan jadi kaya biar tidak diselingkuhi. ASEKK GEBOLL MASSEE!!!
          </p>

          {user && (
            <div className="flex max-w-xl items-center gap-3 rounded-2xl border border-violet-500/25 bg-violet-500/5 p-3 backdrop-blur-xl">
              {user.avatarUrl ? <img src={user.avatarUrl} alt="Foto profil akun" className="h-11 w-11 rounded-xl object-cover" /> : <div className="grid h-11 w-11 place-items-center rounded-xl bg-violet-500/15 font-bold text-violet-500">{(user.name || user.email).slice(0, 1).toUpperCase()}</div>}
              <div className="min-w-0 flex-1"><div className="text-xs font-semibold">Login sebagai {user.name || 'Pengguna'}</div><div className="truncate text-[11px] text-zinc-500">@{user.username || user.email}</div></div>
              <button onClick={() => onNavigate('account')} className="rounded-lg border border-violet-500/30 px-2.5 py-1.5 text-[11px] font-medium text-violet-600 dark:text-violet-300">Profil</button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="https://wa.me/6281234097869"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-medium text-sm hover:bg-emerald-500 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp (Hub untuk beli)
            </a>

            <button
              onClick={() => onNavigate('tools')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 font-medium text-sm hover:opacity-90 transition-opacity"
            >
              <Wrench className="w-4 h-4" />
              Buka Tools Center
            </button>

            <button
              onClick={() => onNavigate('ai-center')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 font-medium text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              <Bot className="w-4 h-4" />
              AI Assistant Center
            </button>
          </div>

          <button
            onClick={() => onNavigate('appearance')}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
          >
            <Palette className="h-4 w-4" /> Customize Background
          </button>
          <button
            onClick={() => onNavigate('account')}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
          >
            <UserCircle2 className="h-4 w-4" /> Akun Pengguna
          </button>

          <div className="pt-4 flex flex-wrap items-center gap-4 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
            <a
              href="https://wa.me/6281234097869"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-emerald-500" /> 081234097869
            </a>
            <a
              href="mailto:miyaya2526@gmail.com"
              className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              <Mail className="w-4 h-4" /> miyaya2526@gmail.com
            </a>
            <a
              href="https://instagram.com/milomimik"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              <Instagram className="w-4 h-4" /> @milomimik
            </a>
            <a
              href="https://tiktok.com/@miyaa2425"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              <Music2 className="w-4 h-4" /> @miyaa2425
            </a>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-zinc-800 to-zinc-950 dark:from-zinc-200 dark:to-zinc-400 flex items-center justify-center text-white dark:text-zinc-950 font-bold text-xl">
                MA
              </div>
              <div>
                <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Tentang Saya</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5" /> Jatim, Blitar • Pelajar
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 py-3 border-y border-zinc-200 dark:border-zinc-800 text-center">
              <div>
                <div className="text-lg font-bold text-zinc-900 dark:text-zinc-100">35+</div>
                <div className="text-[11px] text-zinc-500">Utilitas Aktif</div>
              </div>
              <div>
                <div className="text-lg font-bold text-zinc-900 dark:text-zinc-100">10</div>
                <div className="text-[11px] text-zinc-500">Mode AI Spesialis</div>
              </div>
              <div>
                <div className="text-lg font-bold text-zinc-900 dark:text-zinc-100">100%</div>
                <div className="text-[11px] text-zinc-500">Client Privacy</div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
                Keahlian & Aktivitas
              </h3>
              <div className="flex flex-wrap gap-2">
                {TECH_STACK.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                  >
                    <CheckCircle2 className="w-3 h-3 text-zinc-400" />
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
