'use client';

import React, { useState } from 'react';
import { Film, Music, FileVideo, Download, AlertCircle, Loader2 } from 'lucide-react';
import { convertMp4ToMp3, convertVideoToGif } from '@/utils/ffmpegEngine';

type MediaMode = 'mp4-to-mp3' | 'video-to-gif';
const MAX_BROWSER_MEDIA_BYTES = 100 * 1024 * 1024;

export function AudioVideoStudio() {
  const [mode, setMode] = useState<MediaMode>('mp4-to-mp3');
  const [file, setFile] = useState<File | null>(null);
  const [gifFps, setGifFps] = useState<number>(12);
  const [gifWidth, setGifWidth] = useState<number>(480);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{
    url: string;
    sizeBytes: number;
    ext: 'mp3' | 'gif';
  } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    setErrorMsg(null);
    if (result?.url) URL.revokeObjectURL(result.url);
    setResult(null);

    if (!selected) {
      setFile(null);
      return;
    }

    if (selected.size > MAX_BROWSER_MEDIA_BYTES) {
      setErrorMsg('Ukuran video melebihi batas 100 MB untuk pemrosesan WebAssembly di browser.');
      setFile(null);
      return;
    }

    setFile(selected);
  };

  const handleProcess = async () => {
    if (!file || isProcessing) return;
    setIsProcessing(true);
    setProgressPct(0);
    setErrorMsg(null);

    if (result?.url) URL.revokeObjectURL(result.url);
    setResult(null);

    try {
      if (mode === 'mp4-to-mp3') {
        const out = await convertMp4ToMp3(file, (ratio) =>
          setProgressPct(Math.round(ratio * 100))
        );
        setResult({ url: out.url, sizeBytes: out.blob.size, ext: 'mp3' });
      } else {
        const out = await convertVideoToGif(file, gifFps, gifWidth, (ratio) =>
          setProgressPct(Math.round(ratio * 100))
        );
        setResult({ url: out.url, sizeBytes: out.blob.size, ext: 'gif' });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal memproses media. Pastikan header COOP/COEP aktif di next.config.ts.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('mp4-to-mp3');
              setResult(null);
              setErrorMsg(null);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-medium border transition-colors ${
              mode === 'mp4-to-mp3'
                ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent'
                : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <Music className="w-4 h-4" /> MP4 ke MP3 (Audio)
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('video-to-gif');
              setResult(null);
              setErrorMsg(null);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-medium border transition-colors ${
              mode === 'video-to-gif'
                ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent'
                : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <Film className="w-4 h-4" /> Video ke GIF
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-500 mb-2">
            Pilih File Video (MP4 / WEBM / MOV — Maks 100 MB)
          </label>
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            onChange={handleFileChange}
            className="block w-full text-xs text-zinc-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-medium file:bg-zinc-900 file:text-white dark:file:bg-zinc-100 dark:file:text-zinc-950 hover:file:opacity-90 cursor-pointer"
          />
          {file && (
            <p className="text-[11px] text-zinc-500 mt-2 flex items-center gap-1.5">
              <FileVideo className="w-3.5 h-3.5" />
              {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
            </p>
          )}
        </div>

        {mode === 'video-to-gif' && (
          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div>
              <label className="block text-xs text-zinc-500 mb-1">Frame Rate (FPS): {gifFps}</label>
              <input
                type="range"
                min={8}
                max={24}
                value={gifFps}
                onChange={(e) => setGifFps(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-500 mb-1">Lebar Output: {gifWidth}px</label>
              <select
                value={gifWidth}
                onChange={(e) => setGifWidth(Number(e.target.value))}
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-2.5 py-1.5 text-xs"
              >
                <option value={320}>320px (Ringan)</option>
                <option value={480}>480px (Standar)</option>
                <option value={640}>640px (Tajam)</option>
              </select>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="button"
          disabled={!file || isProcessing}
          onClick={handleProcess}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-sm font-medium disabled:opacity-40 hover:opacity-90 transition-opacity"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Memproses di Browser ({progressPct}%)...
            </>
          ) : (
            `Konversi ke ${mode === 'mp4-to-mp3' ? 'MP3' : 'GIF'}`
          )}
        </button>

        {isProcessing && (
          <div className="w-full h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      <div className="lg:col-span-6 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 flex flex-col items-center justify-center min-h-[300px]">
        {!result ? (
          <div className="text-center space-y-1.5 max-w-xs">
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Preview Hasil Konversi
            </p>
            <p className="text-xs text-zinc-500">
              Pemrosesan FFmpeg WebAssembly berjalan 100% lokal di perangkat Anda tanpa mengunggah video ke server.
            </p>
          </div>
        ) : (
          <div className="w-full space-y-4 text-center">
            {result.ext === 'mp3' ? (
              <audio controls src={result.url} className="w-full" />
            ) : (
              <img
                src={result.url}
                alt="Hasil konversi GIF"
                className="max-h-64 mx-auto rounded-xl border border-zinc-200 dark:border-zinc-800"
              />
            )}

            <div className="text-xs text-zinc-500">
              Ukuran file hasil: {(result.sizeBytes / (1024 * 1024)).toFixed(2)} MB
            </div>

            <a
              href={result.url}
              download={`converted-${Date.now()}.${result.ext}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium hover:opacity-90"
            >
              <Download className="w-4 h-4" /> Unduh File .{result.ext.toUpperCase()}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
