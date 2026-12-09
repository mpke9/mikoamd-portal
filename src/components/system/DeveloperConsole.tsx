'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Activity, Server, Database, Bot, Film, Terminal } from 'lucide-react';
import { LogCategory, StructuredLogEntry } from '@/services/loggerService';

interface HealthPayload {
  status: string;
  timestamp: string;
  integrations: {
    betaBotz: boolean;
    mediaWorker: boolean;
    accountDatabase: boolean;
    database: boolean;
  };
  metrics: {
    totalRequests: number;
    errorCount: number;
    avgDurationMs: number;
  };
}

const CATEGORIES: ('ALL' | LogCategory)[] = [
  'ALL',
  'SYSTEM',
  'API',
  'ERROR',
  'ACTIVITY',
  'PROCESSING',
];

export function DeveloperConsole() {
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [logs, setLogs] = useState<StructuredLogEntry[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | LogCategory>('ALL');
  const [loading, setLoading] = useState(true);

  const fetchDiagnostics = useCallback(async () => {
    setLoading(true);
    try {
      const query = selectedCategory === 'ALL' ? '' : `?category=${selectedCategory}`;
      const [healthRes, logsRes] = await Promise.all([
        fetch('/api/system/health'),
        fetch(`/api/system/logs${query}`),
      ]);

      if (healthRes.ok) setHealth(await healthRes.json());
      if (logsRes.ok) {
        const data = await logsRes.json();
        setLogs(data.logs || []);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    fetchDiagnostics();
  }, [fetchDiagnostics]);

  const emitDiagnosticPing = async () => {
    await fetch('/api/system/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'SYSTEM',
        level: 'INFO',
        message: 'Manual health-check ping dari Developer Console',
        metadata: { userAgent: navigator.userAgent.slice(0, 60) },
      }),
    });
    fetchDiagnostics();
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Terminal className="w-5 h-5" /> System Status & Developer Console
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Pemantauan kesehatan API, status integrasi, dan log terstruktur (data sensitif otomatis disensor).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={emitDiagnosticPing}
            className="px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            Test Log Ping
          </button>
          <button
            onClick={fetchDiagnostics}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Backend Runtime</span>
            <Server className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-lg font-bold text-emerald-600 dark:text-emerald-400">
            {health?.status || 'CHECKING...'}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            Avg API Latency: {health?.metrics.avgDurationMs ?? 0} ms
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>AI Provider API</span>
            <Bot className="w-4 h-4" />
          </div>
          <div className="mt-2 text-lg font-bold text-zinc-900 dark:text-zinc-100">
            {health?.integrations.betaBotz ? 'Configured' : 'Not Configured'}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            {health?.integrations.betaBotz ? 'BETABOTZ_API_KEY aktif' : 'Set BETABOTZ_API_KEY di Vercel/env'}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Database Storage</span>
            <Database className="w-4 h-4" />
          </div>
          <div className="mt-2 text-lg font-bold text-zinc-900 dark:text-zinc-100">
            {health?.integrations.accountDatabase ? 'Connected' : 'Not Configured'}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            {health?.integrations.accountDatabase ? 'PostgreSQL + sesi akun aktif' : 'Tambah DATABASE_URL + SESSION_SECRET'}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Request & Error</span>
            <Activity className="w-4 h-4" />
          </div>
          <div className="mt-2 text-lg font-bold text-zinc-900 dark:text-zinc-100">
            {health?.metrics.totalRequests ?? 0} Req / {health?.metrics.errorCount ?? 0} Err
          </div>
          <div className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1">
            <Film className="w-3 h-3" /> Media Worker:{' '}
            {health?.integrations.mediaWorker ? 'Ready' : 'Standby'}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              selectedCategory === cat
                ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-200 overflow-hidden font-mono text-xs">
        <div className="px-4 py-2.5 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
          <span>STRUCTURED LOG STREAM (REDACTED)</span>
          <span>{logs.length} entri ditampilkan</span>
        </div>

        <div className="divide-y divide-zinc-800/80 max-h-[380px] overflow-y-auto">
          {logs.length === 0 ? (
            <div className="p-6 text-center text-zinc-500">Belum ada catatan log pada kategori ini.</div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="p-3.5 hover:bg-zinc-900/70 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-zinc-500">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      log.level === 'ERROR'
                        ? 'bg-red-500/20 text-red-400'
                        : log.level === 'WARN'
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    {log.level}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px]">
                    {log.category}
                  </span>
                  {typeof log.statusCode === 'number' && (
                    <span className="text-zinc-400">HTTP {log.statusCode}</span>
                  )}
                  {typeof log.durationMs === 'number' && (
                    <span className="text-zinc-500">({log.durationMs}ms)</span>
                  )}
                </div>
                <div className="text-zinc-100">{log.message}</div>
                {log.metadata && (
                  <pre className="text-[11px] text-zinc-400 overflow-x-auto">
                    {JSON.stringify(log.metadata)}
                  </pre>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
