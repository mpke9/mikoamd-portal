'use client';

import React, { useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  LayoutGrid,
  Download,
  Trash2,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  Loader2,
  Sliders,
} from 'lucide-react';
import { processImageFile, generatePhotoCollage } from '@/utils/canvasEngines';

type StudioMode = 'editor' | 'collage';
type OutputFormat = 'image/png' | 'image/jpeg' | 'image/webp';
type CropPreset = 'original' | '1:1' | '16:9' | '4:5';

const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

const FILTER_PRESETS = [
  { label: 'Normal', css: 'none' },
  { label: 'HD Crisp (Contrast + Saturate)', css: 'contrast(118%) saturate(112%) brightness(102%)' },
  { label: 'Grayscale', css: 'grayscale(100%)' },
  { label: 'Sepia Warm', css: 'sepia(75%) contrast(105%)' },
  { label: 'Soft Blur (4px)', css: 'blur(4px)' },
  { label: 'High Contrast Mono', css: 'grayscale(100%) contrast(145%)' },
];

async function cropFileToAspect(file: File, preset: CropPreset): Promise<File> {
  if (preset === 'original') return file;

  const bitmap = await createImageBitmap(file);
  const ratioMap: Record<Exclude<CropPreset, 'original'>, number> = {
    '1:1': 1,
    '16:9': 16 / 9,
    '4:5': 4 / 5,
  };

  const targetRatio = ratioMap[preset];
  const currentRatio = bitmap.width / bitmap.height;

  let cropWidth = bitmap.width;
  let cropHeight = bitmap.height;
  let offsetX = 0;
  let offsetY = 0;

  if (currentRatio > targetRatio) {
    cropWidth = Math.round(bitmap.height * targetRatio);
    offsetX = Math.round((bitmap.width - cropWidth) / 2);
  } else {
    cropHeight = Math.round(bitmap.width / targetRatio);
    offsetY = Math.round((bitmap.height - cropHeight) / 2);
  }

  const canvas = document.createElement('canvas');
  canvas.width = cropWidth;
  canvas.height = cropHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia untuk pemotongan gambar.');

  ctx.drawImage(bitmap, offsetX, offsetY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error('Gagal memotong gambar.'));
      resolve(new File([blob], file.name, { type: file.type || 'image/png' }));
    }, file.type || 'image/png');
  });
}

export function ImageStudio() {
  const [mode, setMode] = useState<StudioMode>('editor');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [targetWidth, setTargetWidth] = useState<number>(0);
  const [targetHeight, setTargetHeight] = useState<number>(0);
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [cropPreset, setCropPreset] = useState<CropPreset>('original');
  const [format, setFormat] = useState<OutputFormat>('image/webp');
  const [quality, setQuality] = useState<number>(0.85);
  const [filterCss, setFilterCss] = useState<string>('none');
  const [watermarkText, setWatermarkText] = useState<string>('');
  const [processedResult, setProcessedResult] = useState<{
    url: string;
    sizeBytes: number;
    width: number;
    height: number;
  } | null>(null);

  const [collageFiles, setCollageFiles] = useState<File[]>([]);
  const [columns, setColumns] = useState<number>(2);
  const [gap, setGap] = useState<number>(16);
  const [collageBg, setCollageBg] = useState<string>('#18181b');
  const [collagePreviewUrl, setCollagePreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (processedResult?.url) URL.revokeObjectURL(processedResult.url);
    };
  }, [processedResult]);

  const handleSelectSingleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setErrorMsg(null);
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('File harus berupa gambar (JPG, PNG, WEBP, GIF).');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMsg('Ukuran gambar melebihi batas 25 MB.');
      return;
    }

    try {
      const bmp = await createImageBitmap(file);
      setSourceFile(file);
      setNaturalSize({ w: bmp.width, h: bmp.height });
      setTargetWidth(bmp.width);
      setTargetHeight(bmp.height);
      setCropPreset('original');
      setProcessedResult(null);
    } catch {
      setErrorMsg('Gagal membaca dimensi gambar.');
    }
  };

  const handleWidthChange = (val: number) => {
    const w = Math.max(16, val);
    setTargetWidth(w);
    if (lockAspect && naturalSize && naturalSize.w > 0) {
      setTargetHeight(Math.max(16, Math.round((w / naturalSize.w) * naturalSize.h)));
    }
  };

  const handleHeightChange = (val: number) => {
    const h = Math.max(16, val);
    setTargetHeight(h);
    if (lockAspect && naturalSize && naturalSize.h > 0) {
      setTargetWidth(Math.max(16, Math.round((h / naturalSize.h) * naturalSize.w)));
    }
  };

  const handleRunImageProcess = async () => {
    if (!sourceFile || isProcessing) return;
    setIsProcessing(true);
    setErrorMsg(null);

    try {
      const croppedFile = await cropFileToAspect(sourceFile, cropPreset);
      const croppedBmp = await createImageBitmap(croppedFile);

      const finalW = cropPreset === 'original' ? targetWidth : croppedBmp.width;
      const finalH = cropPreset === 'original' ? targetHeight : croppedBmp.height;

      const output = await processImageFile(croppedFile, {
        width: finalW,
        height: finalH,
        format,
        quality,
        filterCss: filterCss === 'none' ? undefined : filterCss,
        watermarkText,
      });

      setProcessedResult({
        url: output.url,
        sizeBytes: output.blob.size,
        width: output.width,
        height: output.height,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddCollageFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (selected.length === 0) return;
    setCollageFiles((prev) => [...prev, ...selected].slice(0, 12));
    setErrorMsg(null);
    e.target.value = '';
  };

  const moveCollageItem = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= collageFiles.length) return;
    setCollageFiles((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(targetIdx, 0, item);
      return next;
    });
  };

  useEffect(() => {
    if (mode !== 'collage' || collageFiles.length === 0) {
      setCollagePreviewUrl(null);
      return;
    }

    let cancelled = false;
    generatePhotoCollage(collageFiles, columns, gap, collageBg, 360)
      .then((dataUrl) => {
        if (!cancelled) setCollagePreviewUrl(dataUrl);
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat kolase.');
      });

    return () => {
      cancelled = true;
    };
  }, [mode, collageFiles, columns, gap, collageBg]);

  const extLabel = format === 'image/png' ? 'png' : format === 'image/jpeg' ? 'jpg' : 'webp';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setMode('editor');
            setErrorMsg(null);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border transition-colors ${
            mode === 'editor'
              ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent'
              : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
          }`}
        >
          <Sliders className="w-4 h-4" /> Resize, Compress, Filter & Watermark
        </button>

        <button
          type="button"
          onClick={() => {
            setMode('collage');
            setErrorMsg(null);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border transition-colors ${
            mode === 'collage'
              ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent'
              : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
          }`}
        >
          <LayoutGrid className="w-4 h-4" /> Photo Collage Maker
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {mode === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                Unggah Gambar (Maks 25 MB)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleSelectSingleImage}
                className="block w-full text-xs text-zinc-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-medium file:bg-zinc-900 file:text-white dark:file:bg-zinc-100 dark:file:text-zinc-950 cursor-pointer"
              />
              {sourceFile && naturalSize && (
                <p className="text-[11px] text-zinc-500 mt-1.5">
                  Asli: {naturalSize.w} × {naturalSize.h} px • {(sourceFile.size / 1024).toFixed(1)} KB
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-1">Crop Rasio Aspek</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['original', '1:1', '16:9', '4:5'] as CropPreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCropPreset(preset)}
                    className={`py-1.5 rounded-lg text-xs border ${
                      cropPreset === preset
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {preset === 'original' ? 'Asli' : preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>Dimensi Resize (px)</span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lockAspect}
                    onChange={(e) => setLockAspect(e.target.checked)}
                    disabled={cropPreset !== 'original'}
                  />
                  <span>Kunci rasio</span>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={16}
                  max={8000}
                  disabled={!sourceFile || cropPreset !== 'original'}
                  value={targetWidth || ''}
                  onChange={(e) => handleWidthChange(Number(e.target.value))}
                  placeholder="Lebar (px)"
                  className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs disabled:opacity-40"
                />
                <input
                  type="number"
                  min={16}
                  max={8000}
                  disabled={!sourceFile || cropPreset !== 'original'}
                  value={targetHeight || ''}
                  onChange={(e) => handleHeightChange(Number(e.target.value))}
                  placeholder="Tinggi (px)"
                  className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs disabled:opacity-40"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Format Output</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as OutputFormat)}
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-2.5 py-2 text-xs"
                >
                  <option value="image/webp">WEBP (Modern & Ringan)</option>
                  <option value="image/jpeg">JPEG / JPG</option>
                  <option value="image/png">PNG (Lossless)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  Kualitas Kompresi: {Math.round(quality * 100)}%
                </label>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full mt-2"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-1">Filter Visual & Efek</label>
              <select
                value={filterCss}
                onChange={(e) => setFilterCss(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-2.5 py-2 text-xs"
              >
                {FILTER_PRESETS.map((f) => (
                  <option key={f.label} value={f.css}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-1">Watermark Teks (Opsional)</label>
              <input
                type="text"
                maxLength={60}
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                placeholder="Contoh: © mikoAMD 2026"
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs"
              />
            </div>

            <button
              type="button"
              disabled={!sourceFile || isProcessing}
              onClick={handleRunImageProcess}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-sm font-medium disabled:opacity-40"
            >
              {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Proses Gambar'}
            </button>
          </div>

          <div className="lg:col-span-7 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 flex flex-col items-center justify-center min-h-[380px]">
            {!processedResult ? (
              <div className="text-center space-y-2 max-w-xs">
                <ImageIcon className="w-8 h-8 text-zinc-400 mx-auto" />
                <p className="text-sm font-medium">Preview Hasil Olah Gambar</p>
                <p className="text-xs text-zinc-500">
                  Pilih gambar di panel kiri dan klik &ldquo;Proses Gambar&rdquo; untuk melihat hasil serta perbandingan ukuran file.
                </p>
              </div>
            ) : (
              <div className="w-full space-y-4 text-center">
                <img
                  src={processedResult.url}
                  alt="Hasil proses gambar"
                  className="max-h-80 mx-auto rounded-xl border border-zinc-200 dark:border-zinc-800 object-contain"
                />
                <div className="text-xs text-zinc-500">
                  Dimensi: {processedResult.width} × {processedResult.height} px • Ukuran Baru:{' '}
                  <strong>{(processedResult.sizeBytes / 1024).toFixed(1)} KB</strong>
                  {sourceFile && (
                    <span>
                      {' '}
                      (hemat{' '}
                      {Math.max(
                        0,
                        Math.round((1 - processedResult.sizeBytes / sourceFile.size) * 100)
                      )}
                      %)
                    </span>
                  )}
                </div>
                <a
                  href={processedResult.url}
                  download={`edited-${Date.now()}.${extLabel}`}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium"
                >
                  <Download className="w-4 h-4" /> Unduh Gambar (.{extLabel.toUpperCase()})
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {mode === 'collage' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                Tambah Foto (Maks 12 Foto)
              </label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleAddCollageFiles}
                className="block w-full text-xs text-zinc-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-medium file:bg-zinc-900 file:text-white dark:file:bg-zinc-100 dark:file:text-zinc-950 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Kolom: {columns}</label>
                <input
                  type="range"
                  min={1}
                  max={4}
                  value={columns}
                  onChange={(e) => setColumns(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Jarak: {gap}px</label>
                <input
                  type="range"
                  min={0}
                  max={48}
                  step={4}
                  value={gap}
                  onChange={(e) => setGap(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Warna Latar</label>
                <input
                  type="color"
                  value={collageBg}
                  onChange={(e) => setCollageBg(e.target.value)}
                  className="w-full h-8 rounded-lg cursor-pointer bg-transparent"
                />
              </div>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {collageFiles.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs"
                >
                  <span className="truncate flex-1 pr-2">
                    {idx + 1}. {f.name}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveCollageItem(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 text-zinc-500 hover:text-zinc-900 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCollageItem(idx, 1)}
                      disabled={idx === collageFiles.length - 1}
                      className="p-1 text-zinc-500 hover:text-zinc-900 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCollageFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1 text-zinc-500 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 flex flex-col items-center justify-center min-h-[380px]">
            {!collagePreviewUrl ? (
              <p className="text-xs text-zinc-500">
                Unggah beberapa foto di sebelah kiri untuk merakit kolase secara real-time.
              </p>
            ) : (
              <div className="space-y-4 text-center w-full">
                <img
                  src={collagePreviewUrl}
                  alt="Preview kolase foto"
                  className="max-h-80 mx-auto rounded-xl shadow-md border border-zinc-200 dark:border-zinc-800"
                />
                <a
                  href={collagePreviewUrl}
                  download={`collage-${Date.now()}.png`}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium"
                >
                  <Download className="w-4 h-4" /> Unduh Kolase PNG
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
