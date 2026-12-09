'use client';

import React, { useEffect, useState } from 'react';
import { Navbar, ActiveRoute } from '@/components/layout/Navbar';
import { NavigationDrawer } from '@/components/layout/NavigationDrawer';
import { ProfileView } from '@/components/profile/ProfileView';
import { ToolsCenterView, ToolKey } from '@/components/tools/ToolsCenterView';
import { AiCenterView } from '@/components/ai/AiCenterView';
import { ProductivitySuite } from '@/components/tools/ProductivitySuite';
import { DeveloperConsole } from '@/components/system/DeveloperConsole';

const THEME_STORAGE_KEY = 'mikoamd_theme_mode';

export default function HomePage() {
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('profile');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [activeTool, setActiveTool] = useState<ToolKey | null>(null);
  const [subViewTitle, setSubViewTitle] = useState<string | null>(null);

  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      const shouldBeDark = savedTheme ? savedTheme === 'dark' : true;
      setIsDark(shouldBeDark);
      document.documentElement.classList.toggle('dark', shouldBeDark);
    } catch {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const handleToggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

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
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
      <Navbar
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        onOpenMenu={() => setIsDrawerOpen(true)}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        subViewTitle={subViewTitle}
        onBackFromSubView={() => handleSelectTool(null, null)}
      />

      <NavigationDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute={activeRoute}
        onSelectRoute={handleNavigate}
      />

      <main className="flex-1">
        {activeRoute === 'profile' && <ProfileView onNavigate={handleNavigate} />}

        {activeRoute === 'tools' && (
          <ToolsCenterView activeTool={activeTool} onSelectTool={handleSelectTool} />
        )}

        {activeRoute === 'ai-center' && <AiCenterView />}

        {activeRoute === 'productivity' && <ProductivitySuite />}

        {activeRoute === 'system-status' && <DeveloperConsole />}
      </main>

      <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 py-5 px-4 sm:px-6 text-xs text-zinc-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} mikoAMD — Personal Profile & Multifunctional Tools</span>
          <div className="flex items-center gap-4">
            <button
              onClick={() => handleNavigate('profile')}
              className="hover:text-zinc-900 dark:hover:text-zinc-200"
            >
              Profile
            </button>
            <button
              onClick={() => handleNavigate('tools')}
              className="hover:text-zinc-900 dark:hover:text-zinc-200"
            >
              Tools
            </button>
            <button
              onClick={() => handleNavigate('ai-center')}
              className="hover:text-zinc-900 dark:hover:text-zinc-200"
            >
              AI Center
            </button>
            <button
              onClick={() => handleNavigate('system-status')}
              className="hover:text-zinc-900 dark:hover:text-zinc-200"
            >
              System Status
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
