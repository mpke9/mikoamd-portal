'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Type,
  Braces,
  KeyRound,
  QrCode,
  Copy,
  Check,
  Download,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

type UtilityTab = 'text' | 'encoding' | 'generators' | 'qrcode';

export function TextUtilities() {
  const [tab, setTab] = useState<UtilityTab>('text');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [textInput, setTextInput] = useState('');

  const [devInput, setDevInput] = useState('{"project":"mikoAMD","status":"active"}');
  const [devOutput, setDevOutput] = useState('');
  const [devError, setDevError] = useState<string | null>(null);

  const [pwLength, setPwLength] = useState(16);
  const [pwSymbols, setPwSymbols] = useState(true);
  const [pwNumbers, setPwNumbers] = useState(true);
  const [generatedPw, setGeneratedPw] = useState('');
  const [uuidBatch, setUuidBatch] = useState<string[]>([]);
  const [paragraphCount, setParagraphCount] = useState(2);
  const [placeholderOut, setPlaceholderOut] = useState('');

  const [qrText, setQrText] = useState('https://mikoamd.vercel.app');
  const [qrDark, setQrDark] = useState('#09090b');
  const [qrLight, setQrLight] = useState('#ffffff');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const copyText = async (key: string, value: string) => {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const toTitleCase = (s: string) =>
    s.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());

  const toCamelCase = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
      .replace(/^[A-Z]/, (c) => c.toLowerCase());

  const toSnakeCase = (s: string) =>
    s
      .trim()
      .replace(/([a-z])([A-Z])/g, '$1_$2')
      .replace(/[\s\-]+/g, '_')
      .toLowerCase();

  const toKebabCase = (s: string) =>
    s
      .trim()
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .replace(/[\s_]+/g, '-')
      .toLowerCase();

  const removeDuplicateLines = (s: string) =>
    Array.from(new Set(s.split(/\r?\n/))).join('\n');

  const formatJson = (indent: number) => {
    setDevError(null);
    try {
      const parsed = JSON.parse(devInput);
      setDevOutput(JSON.stringify(parsed, null, indent));
    } catch (e) {
      setDevError(e instanceof Error ? `JSON Tidak Valid: ${e.message}` : 'JSON Tidak Valid');
    }
  };

  const encodeBase64Utf8 = () => {
    setDevError(null);
    try {
      const bytes = new TextEncoder().encode(devInput);
      const binString = Array.from(bytes, (b) => String.fromCodePoint(b)).join('');
      setDevOutput(btoa(binString));
    } catch {
      setDevError('Gagal melakukan encode Base64.');
    }
  };

  const decodeBase64Utf8 = () => {
    setDevError(null);
    try {
      const binString = atob(devInput.trim());
      const bytes = Uint8Array.from(binString, (m) => m.codePointAt(0) || 0);
      setDevOutput(new TextDecoder().decode(bytes));
    } catch {
      setDevError('String Base64 tidak valid.');
    }
  };

  const generateSecurePassword = () => {
    const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const nums = '0123456789';
    const syms = '!@#$%^&*()-_=+[]{}|;:,.<>?';
    let charset = letters;
    if (pwNumbers) charset += nums;
    if (pwSymbols) charset += syms;

    const randomValues = new Uint32Array(pwLength);
    crypto.getRandomValues(randomValues);
    const pwd = Array.from(randomValues, (v) => charset[v % charset.length]).join('');
    setGeneratedPw(pwd);
  };

  const generateUuids = () => {
    setUuidBatch(Array.from({ length: 5 }, () => crypto.randomUUID()));
  };

  const generatePlaceholder = () => {
    const sentences = [
      'Sistem modular memungkinkan pengembangan fitur baru tanpa mengganggu komponen yang sudah berjalan.',
      'Validasi masukan di sisi klien maupun server menjaga keandalan pemrosesan data setiap saat.',
      'Antarmuka yang bersih mempermudah pengguna fokus pada tugas utama secara efisien.',
      'Pemrosesan lokal berbasis browser memberikan respons instan sekaligus melindungi privasi berkas.',
    ];
    const blocks = Array.from({ length: paragraphCount }, (_, idx) => {
      const rotated = [...sentences.slice(idx % sentences.length), ...sentences.slice(0, idx % sentences.length)];
      return rotated.join(' ');
    });
    setPlaceholderOut(blocks.join('\n\n'));
  };

  useEffect(() => {
    generateSecurePassword();
    generateUuids();
    generatePlaceholder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const payload = qrText.trim() || 'https://mikoamd.vercel.app';
    QRCode.toDataURL(payload, {
      width: 320,
      margin: 2,
      color: { dark: qrDark, light: qrLight },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [qrText, qrDark, qrLight]);

  const wordCount = textInput.trim() ? textInput.trim().split(/\s+/).length : 0;
  const charCount = textInput.length;
  const charNoSpace = textInput.replace(/\s/g, '').length;
  const lineCount = textInput ? textInput.split(/\r?\n/).length : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'text', label: 'Case & Word Counter', icon: Type },
          { id: 'encoding', label: 'JSON, Base64 & URL', icon: Braces },
          { id: 'generators', label: 'Password, UUID & Teks', icon: KeyRound },
          { id: 'qrcode', label: 'QR Code Generator', icon: QrCode },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as UtilityTab)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border transition-colors ${
                tab === item.id
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent'
                  : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-4 h-4" /> {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'text' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Kata', value: wordCount },
              { label: 'Karakter', value: charCount },
              { label: 'Tanpa Spasi', value: charNoSpace },
              { label: 'Baris', value: lineCount },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50"
              >
                <div className="text-[11px] text-zinc-500">{stat.label}</div>
                <div className="text-lg font-bold font-mono">{stat.value}</div>
              </div>
            ))}
          </div>

          <textarea
            rows={7}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Tempel atau ketik teks di sini untuk diubah format hurufnya..."
            className="w-full rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900/40 p-4 text-sm focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-100"
          />

          <div className="flex flex-wrap gap-2">
            {[
              { label: 'UPPERCASE', fn: () => setTextInput(textInput.toUpperCase()) },
              { label: 'lowercase', fn: () => setTextInput(textInput.toLowerCase()) },
              { label: 'Title Case', fn: () => setTextInput(toTitleCase(textInput)) },
              { label: 'camelCase', fn: () => setTextInput(toCamelCase(textInput)) },
              { label: 'snake_case', fn: () => setTextInput(toSnakeCase(textInput)) },
              { label: 'kebab-case', fn: () => setTextInput(toKebabCase(textInput)) },
              { label: 'Hapus Baris Duplikat', fn: () => setTextInput(removeDuplicateLines(textInput)) },
              {
                label: 'Balik Teks',
                fn: () => setTextInput(Array.from(textInput).reverse().join('')),
              },
            ].map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={action.fn}
                className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                {action.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => copyText('text-main', textInput)}
              className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium"
            >
              {copiedKey === 'text-main' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              Salin Hasil
            </button>
          </div>
        </div>
      )}

      {tab === 'encoding' && (
        <div className="space-y-4">
          {devError && (
            <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{devError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-500">Input Mentah</label>
              <textarea
                rows={9}
                value={devInput}
                onChange={(e) => setDevInput(e.target.value)}
                className="w-full rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900/40 p-3.5 font-mono text-xs"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-500">Output Terformat</label>
                <button
                  type="button"
                  onClick={() => copyText('dev-out', devOutput)}
                  className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  {copiedKey === 'dev-out' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  Salin
                </button>
              </div>
              <textarea
                rows={9}
                readOnly
                value={devOutput}
                placeholder="Hasil konversi muncul di sini..."
                className="w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-950 p-3.5 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => formatJson(2)}
              className="px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium"
            >
              JSON Prettify (2 Spasi)
            </button>
            <button
              type="button"
              onClick={() => formatJson(0)}
              className="px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium"
            >
              JSON Minify
            </button>
            <button
              type="button"
              onClick={encodeBase64Utf8}
              className="px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium"
            >
              Base64 Encode
            </button>
            <button
              type="button"
              onClick={decodeBase64Utf8}
              className="px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium"
            >
              Base64 Decode
            </button>
            <button
              type="button"
              onClick={() => {
                setDevError(null);
                setDevOutput(encodeURIComponent(devInput));
              }}
              className="px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium"
            >
              URL Encode
            </button>
            <button
              type="button"
              onClick={() => {
                setDevError(null);
                try {
                  setDevOutput(decodeURIComponent(devInput));
                } catch {
                  setDevError('URL encoding tidak valid.');
                }
              }}
              className="px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium"
            >
              URL Decode
            </button>
          </div>
        </div>
      )}

      {tab === 'generators' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Cryptographic Password Generator
            </h3>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={generatedPw}
                className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950 px-3 py-2.5 font-mono text-sm"
              />
              <button
                type="button"
                onClick={() => copyText('pw', generatedPw)}
                className="p-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700"
              >
                {copiedKey === 'pw' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={generateSecurePassword}
                className="p-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2">
                <span>Panjang: {pwLength}</span>
                <input
                  type="range"
                  min={8}
                  max={48}
                  value={pwLength}
                  onChange={(e) => setPwLength(Number(e.target.value))}
                />
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pwNumbers}
                  onChange={(e) => setPwNumbers(e.target.checked)}
                />
                <span>Angka</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pwSymbols}
                  onChange={(e) => setPwSymbols(e.target.checked)}
                />
                <span>Simbol</span>
              </label>
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  UUID v4 Generator
                </span>
                <button
                  type="button"
                  onClick={generateUuids}
                  className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Regenerate
                </button>
              </div>
              <div className="space-y-1.5 font-mono text-xs">
                {uuidBatch.map((id) => (
                  <div
                    key={id}
                    className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-950"
                  >
                    <span className="truncate">{id}</span>
                    <button
                      type="button"
                      onClick={() => copyText(id, id)}
                      className="text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 ml-2"
                    >
                      {copiedKey === id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Placeholder Paragraph Generator
              </h3>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={paragraphCount}
                  onChange={(e) => setParagraphCount(Math.max(1, Math.min(10, Number(e.target.value))))}
                  className="w-16 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={generatePlaceholder}
                  className="px-3 py-1 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs"
                >
                  Buat
                </button>
              </div>
            </div>

            <textarea
              rows={9}
              readOnly
              value={placeholderOut}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-950 p-3.5 text-xs leading-relaxed"
            />

            <button
              type="button"
              onClick={() => copyText('placeholder', placeholderOut)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium"
            >
              {copiedKey === 'placeholder' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              Salin Paragraf
            </button>
          </div>
        </div>
      )}

      {tab === 'qrcode' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                URL atau Konten Teks QR
              </label>
              <textarea
                rows={3}
                value={qrText}
                onChange={(e) => setQrText(e.target.value)}
                placeholder="Masukkan tautan atau teks..."
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent p-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Warna Kode</label>
                <input
                  type="color"
                  value={qrDark}
                  onChange={(e) => setQrDark(e.target.value)}
                  className="w-full h-9 rounded-lg cursor-pointer bg-transparent"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Warna Latar</label>
                <input
                  type="color"
                  value={qrLight}
                  onChange={(e) => setQrLight(e.target.value)}
                  className="w-full h-9 rounded-lg cursor-pointer bg-transparent"
                />
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 flex flex-col items-center justify-center space-y-4">
            {qrDataUrl && (
              <>
                <img
                  src={qrDataUrl}
                  alt="Generated QR Code"
                  className="w-56 h-56 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white p-2"
                />
                <a
                  href={qrDataUrl}
                  download={`qrcode-${Date.now()}.png`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium"
                >
                  <Download className="w-4 h-4" /> Unduh QR Code PNG
                </a>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
