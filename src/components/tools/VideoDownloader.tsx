'use client';

import React, { useState } from 'react';
import { Download, Link2, AlertTriangle, CheckCircle2, Loader2, ShieldAlert } from 'lucide-react';

interface ResolvedFormat {
  quality: string;
  ext: string;
  sizeLabel?: string;
  downloadUrl: string;
}

interface MediaResolveResponse {
  platform: string;
  title?: string;
  thumbnailUrl?: string;
  previewUrl?: string;
  formats?: ResolvedFormat[];
}

export function VideoDownloader() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorInfo, setErrorInfo] = useState<{ code?: string; message: string } | null>(null);
  const [media, setMedia] = useState<MediaResolveResponse | null>(null);

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || loading) return;

    setLoading(true);
    setErrorInfo(null);
    setMedia(null);

    try {
      const res = await fetch('/api/media/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorInfo({
          code: data.code,
          message: data.error || 'Gagal memproses tautan video.',
        });
        return;
      }

      setMedia(data);
    } catch {
      setErrorInfo({ message: 'Gagal terhubung ke server backend.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span>Platform didukung:</span>
          {['YouTube', 'TikTok', 'Instagram Reels / Post'].map((p) => (
            <span
              key={p}
              className="px-2.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium"
            >
              {p}
            </span>
          ))}
        </div>

        <form onSubmit={handleResolve} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Link2 className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Tempel tautan video publik (https://...)"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-100"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !url.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-sm font-medium disabled:opacity-40"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Periksa Tautan'}
          </button>
        </form>

        <p className="text-[11px] text-zinc-500 flex items-start gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            Gunakan hanya untuk konten milik Anda atau konten publik yang memiliki izin pengunduhan. Sistem tidak memproses akun privat atau konten ber-DRM.
          </span>
        </p>
      </div>

      {errorInfo && (
        <div className="p-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs space-y-1.5">
          <div className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            {errorInfo.code === 'SERVICE_NOT_CONFIGURED'
              ? 'Backend Media Worker Belum Aktif'
              : 'Permintaan Tidak Dapat Diproses'}
          </div>
          <p className="leading-relaxed">{errorInfo.message}</p>
        </div>
      )}

      {media && (
        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" /> Tautan terverifikasi ({media.platform})
            </span>
          </div>

          {media.title && <h3 className="text-sm font-semibold">{media.title}</h3>}

          {media.previewUrl && (
            <video
              controls
              poster={media.thumbnailUrl}
              src={media.previewUrl}
              className="w-full max-h-72 rounded-xl bg-black"
            />
          )}

          {media.formats && media.formats.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {media.formats.map((fmt, idx) => (
                <a
                  key={idx}
                  href={fmt.downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium"
                >
                  <span>
                    {fmt.quality} ({fmt.ext.toUpperCase()})
                    {fmt.sizeLabel ? ` • ${fmt.sizeLabel}` : ''}
                  </span>
                  <Download className="w-4 h-4" />
                </a>
              ))}
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              Worker tidak mengembalikan daftar stream yang dapat diunduh untuk tautan ini.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
