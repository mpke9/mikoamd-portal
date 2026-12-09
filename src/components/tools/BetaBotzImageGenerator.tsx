'use client';

import React, { useEffect, useState } from 'react';
import { Download, ImagePlus, Loader2, Sparkles, WandSparkles } from 'lucide-react';

export function BetaBotzImageGenerator() {
  const [prompt, setPrompt] = useState('A cinematic futuristic city at night, soft purple and cyan lights, ultra detailed');
  const [style, setStyle] = useState('Generate one polished image. Follow the exact visual details and composition in the user prompt. No text unless requested.');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => {
    if (imageUrl?.startsWith('blob:')) URL.revokeObjectURL(imageUrl);
  }, [imageUrl]);

  const generate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || prompt.trim().length < 4) return;
    setBusy(true);
    setError('');
    setImageUrl((previous) => {
      if (previous?.startsWith('blob:')) URL.revokeObjectURL(previous);
      return null;
    });

    try {
      const response = await fetch('/api/ai/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim(), style }),
      });
      const contentType = response.headers.get('content-type') || '';
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Gagal membuat gambar.');
      }
      if (contentType.startsWith('image/')) {
        const blob = await response.blob();
        setImageUrl(URL.createObjectURL(blob));
      } else {
        const data = await response.json();
        if (typeof data.imageUrl !== 'string' || !data.imageUrl.startsWith('https://')) {
          throw new Error('Respons gambar dari BetaBotz tidak dikenali.');
        }
        setImageUrl(data.imageUrl);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal menghubungi server.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form onSubmit={generate} className="space-y-4 rounded-2xl border border-zinc-200 bg-white/75 p-5 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="flex items-center gap-2"><WandSparkles className="h-5 w-5 text-violet-500" /><h2 className="font-semibold">Text to Image · BetaBotz</h2></div>
        <label className="block text-xs text-zinc-500">Deskripsi gambar<textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={6} maxLength={1800} placeholder="Jelaskan gambar yang mau dibuat..." className="mt-1 w-full resize-y rounded-xl border border-zinc-300 bg-transparent p-3 text-sm text-zinc-900 dark:border-zinc-700 dark:text-zinc-100" /></label>
        <div className="text-right text-[11px] text-zinc-500">{prompt.length}/1800</div>
        <label className="block text-xs text-zinc-500">Arahan gaya (opsional)<textarea value={style} onChange={(event) => setStyle(event.target.value)} rows={3} maxLength={600} className="mt-1 w-full resize-y rounded-xl border border-zinc-300 bg-transparent p-3 text-sm text-zinc-900 dark:border-zinc-700 dark:text-zinc-100" /></label>
        <button type="submit" disabled={busy || prompt.trim().length < 4} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-950">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{busy ? 'Sedang generate...' : 'Generate gambar'}
        </button>
        <p className="text-[11px] leading-relaxed text-zinc-500">Permintaan diproses melalui server. API key tidak dikirim ke browser. Batas awal 4 permintaan per menit per alamat IP.</p>
        {error && <div role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">{error}</div>}
      </form>

      <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-300 bg-white/40 p-4 dark:border-zinc-700 dark:bg-zinc-900/30">
        {imageUrl ? <>
          <img src={imageUrl} alt="Hasil gambar dari BetaBotz" className="max-h-[620px] w-full rounded-xl object-contain" />
          <a href={imageUrl} download="mikoamd-ai-image.png" target={imageUrl.startsWith('https://') ? '_blank' : undefined} rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold dark:border-zinc-700"><Download className="h-4 w-4" />Simpan gambar</a>
        </> : <div className="text-center text-xs text-zinc-500"><ImagePlus className="mx-auto mb-2 h-8 w-8" />Preview hasil generate muncul di sini.</div>}
      </div>
    </div>
  );
}
