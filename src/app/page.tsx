'use client';

import React, { useEffect, useState } from 'react';
import { Navbar, ActiveRoute } from '@/components/layout/Navbar';
import { NavigationDrawer } from '@/components/layout/NavigationDrawer';
import { ProfileView } from '@/components/profile/ProfileView';
import { ToolsCenterView, ToolKey } from '@/components/tools/ToolsCenterView';
import { AiCenterView } from '@/components/ai/AiCenterView';
import { ProductivitySuite } from '@/components/tools/ProductivitySuite';
import { DeveloperConsole } from '@/components/system/DeveloperConsole';
import { BackgroundLayer, BackgroundPreset, AccentColor } from '@/components/layout/BackgroundLayer';
import { AppearanceSettings, AppearanceView } from '@/components/appearance/AppearanceView';
import { AccountView, AccountUser } from '@/components/account/AccountView';

const APPEARANCE_STORAGE_KEY = 'mikoamd_appearance_v1';
const DEFAULT_APPEARANCE: AppearanceSettings = {
  backgroundPreset: 'aurora',
  accentColor: 'violet',
  motionEnabled: true,
  theme: 'dark',
  customBackgroundUrl: '',
};

function isValidAppearance(value: Partial<AppearanceSettings>): boolean {
  return ['aurora', 'stars', 'grid', 'bubbles', 'mesh', 'none'].includes(String(value.backgroundPreset)) &&
    ['violet', 'cyan', 'rose', 'emerald', 'amber', 'blue'].includes(String(value.accentColor)) &&
    typeof value.motionEnabled === 'boolean' && (value.theme === 'dark' || value.theme === 'light') && typeof value.customBackgroundUrl === 'string';
}

export default function HomePage() {
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('profile');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTool, setActiveTool] = useState<ToolKey | null>(null);
  const [subViewTitle, setSubViewTitle] = useState<string | null>(null);
  const [user, setUser] = useState<AccountUser | null>(null);
  const [authEnabled, setAuthEnabled] = useState(false);
  const [appearance, setAppearance] = useState<AppearanceSettings>(DEFAULT_APPEARANCE);

  const syncUserPreferences = async () => {
    try {
      const response = await fetch('/api/preferences', { cache: 'no-store' });
      const data = await response.json();
      if (response.ok && data.synced && data.settings) {
        const next = {
          backgroundPreset: data.settings.backgroundPreset as BackgroundPreset,
          accentColor: data.settings.accentColor as AccentColor,
          motionEnabled: Boolean(data.settings.motionEnabled),
          theme: data.settings.theme === 'light' ? 'light' : 'dark',
          customBackgroundUrl: typeof data.settings.customBackgroundUrl === 'string' ? data.settings.customBackgroundUrl : '',
        } satisfies AppearanceSettings;
        if (isValidAppearance(next)) {
          setAppearance(next);
          localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(next));
        }
      }
    } catch { /* Local settings remain active */ }
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(APPEARANCE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AppearanceSettings>;
        if (parsed.customBackgroundUrl === undefined) parsed.customBackgroundUrl = '';
        if (isValidAppearance(parsed)) setAppearance(parsed as AppearanceSettings);
      }
    } catch { /* Ignore invalid local settings */ }

    fetch('/api/auth/me', { cache: 'no-store' })
      .then((response) => response.json())
      .then(async (data) => {
        setAuthEnabled(Boolean(data.enabled));
        if (data.user) {
          setUser(data.user);
          await syncUserPreferences();
        }
      })
      .catch(() => setAuthEnabled(false));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', appearance.theme === 'dark');
    document.documentElement.style.setProperty('--site-accent', appearance.accentColor === 'violet' ? '#8b5cf6' : appearance.accentColor === 'cyan' ? '#06b6d4' : appearance.accentColor === 'rose' ? '#f43f5e' : appearance.accentColor === 'emerald' ? '#10b981' : appearance.accentColor === 'amber' ? '#f59e0b' : '#3b82f6');
  }, [appearance.theme, appearance.accentColor]);

  const handleAppearanceChange = (next: AppearanceSettings) => {
    setAppearance(next);
    try { localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(next)); } catch { /* Ignore */ }
  };

  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(() => {
      fetch('/api/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appearance),
      }).catch(() => undefined);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [appearance, user]);

  const handleUserChange = async (nextUser: AccountUser | null) => {
    setUser(nextUser);
    if (nextUser) await syncUserPreferences();
  };

  const handleToggleTheme = () => handleAppearanceChange({ ...appearance, theme: appearance.theme === 'dark' ? 'light' : 'dark' });
  const handleNavigate = (route: ActiveRoute) => {
    setActiveRoute(route);
    setActiveTool(null);
    setSubViewTitle(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const handleSelectTool = (tool: ToolKey | null, title?: string | null) => {
    setActiveTool(tool);
    setSubViewTitle(title ?? null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative z-10 isolate flex min-h-screen flex-col bg-transparent text-zinc-900 transition-colors duration-200 dark:text-zinc-100">
      <BackgroundLayer preset={appearance.backgroundPreset} accentColor={appearance.accentColor} motionEnabled={appearance.motionEnabled} customBackgroundUrl={appearance.customBackgroundUrl} />
      <Navbar
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        onOpenMenu={() => setIsDrawerOpen(true)}
        isDark={appearance.theme === 'dark'}
        onToggleTheme={handleToggleTheme}
        subViewTitle={subViewTitle}
        onBackFromSubView={() => handleSelectTool(null, null)}
        userName={user?.name || user?.username || null}
        onOpenAccount={() => handleNavigate('account')}
      />
      <NavigationDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute={activeRoute}
        onSelectRoute={handleNavigate}
      />
      <main className="relative z-10 flex-1">
        {activeRoute === 'profile' && <ProfileView onNavigate={handleNavigate} user={user} />}
        {activeRoute === 'tools' && <ToolsCenterView activeTool={activeTool} onSelectTool={handleSelectTool} />}
        {activeRoute === 'ai-center' && <AiCenterView userId={user?.id || 'guest'} />}
        {activeRoute === 'productivity' && <ProductivitySuite userId={user?.id || 'guest'} />}
        {activeRoute === 'appearance' && <AppearanceView settings={appearance} onChange={handleAppearanceChange} isSignedIn={Boolean(user)} />}
        {activeRoute === 'account' && <AccountView enabled={authEnabled} user={user} onUserChange={handleUserChange} />}
        {activeRoute === 'system-status' && <DeveloperConsole />}
      </main>
      <footer className="relative z-10 border-t border-zinc-200/70 bg-white/40 px-4 py-5 text-xs text-zinc-500 backdrop-blur-md dark:border-zinc-800/70 dark:bg-zinc-950/30 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 sm:flex-row">
          <span>© {new Date().getFullYear()} mikoAMD — Personal Profile & Multifunctional Tools</span>
          <div className="flex items-center gap-4">
            <button onClick={() => handleNavigate('profile')} className="hover:text-zinc-900 dark:hover:text-zinc-200">Profile</button>
            <button onClick={() => handleNavigate('tools')} className="hover:text-zinc-900 dark:hover:text-zinc-200">Tools</button>
            <button onClick={() => handleNavigate('ai-center')} className="hover:text-zinc-900 dark:hover:text-zinc-200">AI Center</button>
            <button onClick={() => handleNavigate('appearance')} className="hover:text-zinc-900 dark:hover:text-zinc-200">Appearance</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
