'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Image as ImageIcon,
  Film,
  FileText,
  Type,
  Download,
  ArrowLeft,
  ArrowUpRight,
  Search,
  WandSparkles,
} from 'lucide-react';
import { BratGenerator } from './BratGenerator';
import { ImageStudio } from './ImageStudio';
import { AudioVideoStudio } from './AudioVideoStudio';
import { PdfWorkbench } from './PdfWorkbench';
import { TextUtilities } from './TextUtilities';
import { VideoDownloader } from './VideoDownloader';
import { BetaBotzImageGenerator } from './BetaBotzImageGenerator';

export type ToolKey =
  | 'brat'
  | 'image-studio'
  | 'audio-video'
  | 'pdf-workbench'
  | 'text-utilities'
  | 'video-downloader'
  | 'ai-image-generator';

type ToolCategory = 'Semua' | 'Media & Desain' | 'Dokumen & Teks' | 'Downloader';

interface ToolDefinition {
  id: ToolKey;
  title: string;
  category: Exclude<ToolCategory, 'Semua'>;
  description: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TOOLS_CATALOG: ToolDefinition[] = [
  {
    id: 'brat',
    title: 'Brat Generator',
    category: 'Media & Desain',
    description: 'Buat tipografi ikonik bergaya Brat dengan warna kustom, blur halus, & export PNG.',
    badge: 'Client Canvas',
    icon: Sparkles,
  },
  {
    id: 'image-studio',
    title: 'Image Studio & Collage',
    category: 'Media & Desain',
    description: 'Resize, kompres, konversi PNG/JPG/WEBP, filter, watermark, & pembuat kolase foto.',
    badge: 'Client Canvas',
    icon: ImageIcon,
  },
  {
    id: 'audio-video',
    title: 'Audio & Video Studio',
    category: 'Media & Desain',
    description: 'Ekstrak MP4 ke MP3 dan konversi Video ke GIF animasi via FFmpeg WebAssembly.',
    badge: 'FFmpeg WASM',
    icon: Film,
  },
  {
    id: 'pdf-workbench',
    title: 'PDF Workbench',
    category: 'Dokumen & Teks',
    description: 'Gabungkan banyak file PDF (Merger), konversi Gambar ke PDF, & preview lokal.',
    badge: 'Client PDF-Lib',
    icon: FileText,
  },
  {
    id: 'text-utilities',
    title: 'Text & Dev Utilities',
    category: 'Dokumen & Teks',
    description: 'Case converter, penghitung kata, JSON formatter, Base64, Password, UUID, & QR Code.',
    badge: 'Instant Local',
    icon: Type,
  },
  {
    id: 'ai-image-generator',
    title: 'AI Image Generator',
    category: 'Media & Desain',
    description: 'Generate gambar dari prompt teks melalui BetaBotz API.',
    badge: 'BetaBotz AI',
    icon: WandSparkles,
  },
  {
    id: 'video-downloader',
    title: 'Media Downloader',
    category: 'Downloader',
    description: 'Unduh media publik dari YouTube, TikTok, Instagram, Facebook, X, CapCut, dan lainnya lewat BetaBotz.',
    badge: 'BetaBotz API',
    icon: Download,
  },
];

interface ToolsCenterViewProps {
  activeTool: ToolKey | null;
  onSelectTool: (tool: ToolKey | null, title?: string | null) => void;
}

export function ToolsCenterView({ activeTool, onSelectTool }: ToolsCenterViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const currentToolDef = TOOLS_CATALOG.find((t) => t.id === activeTool) || null;

  if (currentToolDef) {
    const Icon = currentToolDef.icon;
    return (
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-in fade-in duration-200">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <Icon className="w-5 h-5 text-zinc-900 dark:text-zinc-100" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100">
                  {currentToolDef.title}
                </h1>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                  {currentToolDef.badge}
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">{currentToolDef.description}</p>
            </div>
          </div>

          <button
            onClick={() => onSelectTool(null, null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Semua Tools
          </button>
        </div>

        <div>
          {currentToolDef.id === 'brat' && <BratGenerator />}
          {currentToolDef.id === 'image-studio' && <ImageStudio />}
          {currentToolDef.id === 'audio-video' && <AudioVideoStudio />}
          {currentToolDef.id === 'pdf-workbench' && <PdfWorkbench />}
          {currentToolDef.id === 'text-utilities' && <TextUtilities />}
          {currentToolDef.id === 'video-downloader' && <VideoDownloader />}
          {currentToolDef.id === 'ai-image-generator' && <BetaBotzImageGenerator />}
        </div>
      </section>
    );
  }

  const filteredTools = TOOLS_CATALOG.filter((tool) => {
    const matchCat = selectedCategory === 'Semua' || tool.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchQuery =
      tool.title.toLowerCase().includes(q) || tool.description.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-in fade-in duration-200">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Multifunctional Tools Center
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Pilih kategori utilitas. Sebagian besar alat memproses file langsung di browser demi kecepatan dan privasi.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari tool (misal: PDF, QR, MP3)..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 text-xs focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-100"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['Semua', 'Media & Desain', 'Dokumen & Teks', 'Downloader'] as ToolCategory[]).map(
          (cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                selectedCategory === cat
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              {cat}
            </button>
          )
        )}
      </div>

      {filteredTools.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 text-xs text-zinc-500">
          Tidak ada tool yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                onClick={() => onSelectTool(tool.id, tool.title)}
                className="group p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-zinc-400 dark:hover:border-zinc-600 text-left flex flex-col justify-between transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400">
                      {tool.badge}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-semibold text-base text-zinc-900 dark:text-zinc-100 group-hover:underline">
                      {tool.title}
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                      {tool.description}
                    </p>
                  </div>
                </div>

                <div className="pt-5 mt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  <span>Buka Utilitas</span>
                  <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
