'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';

const PRESETS = [
  { name: 'Brat Lime', bg: '#8ACE00', fg: '#000000' },
  { name: 'Minimal White', bg: '#FFFFFF', fg: '#000000' },
  { name: 'Obsidian Dark', bg: '#09090B', fg: '#F4F4F5' },
  { name: 'Deluxe Blue', bg: '#0055FF', fg: '#FFFFFF' },
];

export function BratGenerator() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [text, setText] = useState('mikoAMD studio');
  const [bgColor, setBgColor] = useState('#8ACE00');
  const [textColor, setTextColor] = useState('#000000');
  const [fontSize, setFontSize] = useState(64);
  const [blurPx, setBlurPx] = useState(1.2);
  const [align, setAlign] = useState<'left' | 'center' | 'justify'>('justify');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 600;
    canvas.width = size;
    canvas.height = size;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.filter = `blur(${blurPx}px)`;
    ctx.fillStyle = textColor;
    ctx.font = `500 ${fontSize}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
    ctx.textBaseline = 'top';

    const padding = 48;
    const maxWidth = size - padding * 2;
    const words = text.trim().split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);

    const lineHeight = fontSize * 1.15;
    const totalHeight = lines.length * lineHeight;
    let startY = Math.max(padding, (size - totalHeight) / 2);

    lines.forEach((line, idx) => {
      const lineWords = line.split(' ');
      if (align === 'justify' && lineWords.length > 1 && idx < lines.length - 1) {
        const wordsWidth = lineWords.reduce((sum, w) => sum + ctx.measureText(w).width, 0);
        const spaceWidth = (maxWidth - wordsWidth) / (lineWords.length - 1);
        let cursorX = padding;
        lineWords.forEach((w) => {
          ctx.fillText(w, cursorX, startY);
          cursorX += ctx.measureText(w).width + spaceWidth;
        });
      } else if (align === 'center') {
        const w = ctx.measureText(line).width;
        ctx.fillText(line, (size - w) / 2, startY);
      } else {
        ctx.fillText(line, padding, startY);
      }
      startY += lineHeight;
    });

    ctx.restore();
  }, [text, bgColor, textColor, fontSize, blurPx, align]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `brat-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
      <div className="space-y-5 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50">
        <div>
          <label className="block text-xs font-medium text-zinc-500 mb-1.5">Teks Brat</label>
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ketik teks di sini..."
            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-100"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              onClick={() => {
                setBgColor(p.bg);
                setTextColor(p.fg);
              }}
              className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium flex items-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <span
                className="w-3 h-3 rounded-full border border-black/20"
                style={{ backgroundColor: p.bg }}
              />
              {p.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-500 mb-1">Warna Background</label>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="w-full h-9 rounded-lg cursor-pointer bg-transparent"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1">Warna Teks</label>
            <input
              type="color"
              value={textColor}
              onChange={(e) => setTextColor(e.target.value)}
              className="w-full h-9 rounded-lg cursor-pointer bg-transparent"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(['justify', 'left', 'center'] as const).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAlign(a)}
              className={`py-1.5 rounded-lg text-xs border capitalize ${
                align === a
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent'
                  : 'border-zinc-200 dark:border-zinc-700'
              }`}
            >
              {a}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs text-zinc-500 mb-1">
              <span>Ukuran Huruf</span>
              <span>{fontSize}px</span>
            </div>
            <input
              type="range"
              min={28}
              max={110}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-zinc-500 mb-1">
              <span>Soft Blur Aesthetic</span>
              <span>{blurPx}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={3}
              step={0.2}
              value={blurPx}
              onChange={(e) => setBlurPx(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            onClick={handleDownload}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-sm font-medium hover:opacity-90"
          >
            <Download className="w-4 h-4" /> Download PNG
          </button>
          <button
            onClick={() => {
              setText('mikoAMD studio');
              setBgColor('#8ACE00');
              setTextColor('#000000');
              setFontSize(64);
              setBlurPx(1.2);
              setAlign('justify');
            }}
            title="Reset"
            className="p-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-950">
        <canvas
          ref={canvasRef}
          className="w-full max-w-[360px] aspect-square rounded-xl shadow-lg border border-black/10"
        />
        <span className="text-xs text-zinc-500 mt-3">Preview Real-Time (600 × 600 px PNG)</span>
      </div>
    </div>
  );
}
