'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Code2,
  PenTool,
  FileText,
  Languages,
  GraduationCap,
  Image as ImageIcon,
  Sparkles,
  Hash,
  FolderSearch,
  Send,
  Copy,
  Check,
  RotateCcw,
  Trash2,
  Paperclip,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

export interface AssistantMode {
  id: string;
  name: string;
  shortDesc: string;
  placeholder: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  assistantId: string;
  timestamp: string;
  attachmentName?: string;
}

const ASSISTANTS: AssistantMode[] = [
  {
    id: 'general',
    name: 'General AI',
    shortDesc: 'Pertanyaan umum, riset cepat, & brainstorming ide',
    placeholder: 'Tanyakan apa saja atau minta solusi masalah...',
    icon: Bot,
  },
  {
    id: 'coding',
    name: 'Coding Assistant',
    shortDesc: 'Buat kode, debug error, & analisis arsitektur',
    placeholder: 'Tempel kode yang error atau jelaskan fitur yang ingin dibuat...',
    icon: Code2,
  },
  {
    id: 'writing',
    name: 'Writing Assistant',
    shortDesc: 'Artikel, email profesional, & perbaikan tata bahasa',
    placeholder: 'Masukkan draf tulisan atau topik artikel...',
    icon: PenTool,
  },
  {
    id: 'summarizer',
    name: 'Summarizer AI',
    shortDesc: 'Ringkas teks panjang menjadi poin-poin penting',
    placeholder: 'Tempel teks panjang yang ingin diringkas...',
    icon: FileText,
  },
  {
    id: 'translator',
    name: 'Translator AI',
    shortDesc: 'Terjemahan natural multi-bahasa sesuai konteks',
    placeholder: 'Masukkan teks dan bahasa tujuan (misal: Terjemahkan ke Inggris formal)...',
    icon: Languages,
  },
  {
    id: 'homework',
    name: 'Homework Assistant',
    shortDesc: 'Penjelasan konsep & langkah penyelesaian soal',
    placeholder: 'Tulis soal atau materi pelajaran yang ingin dipahami...',
    icon: GraduationCap,
  },
  {
    id: 'image-ai',
    name: 'Visual Concept AI',
    shortDesc: 'Pengembangan konsep desain, komposisi, & art direction',
    placeholder: 'Deskripsikan konsep visual atau desain yang ingin dirancang...',
    icon: ImageIcon,
  },
  {
    id: 'prompt-gen',
    name: 'Prompt Generator',
    shortDesc: 'Susun prompt terstruktur untuk berbagai model AI dan generator visual',
    placeholder: 'Jelaskan tujuan prompt dan target model AI...',
    icon: Sparkles,
  },
  {
    id: 'caption-bio',
    name: 'Caption & Bio',
    shortDesc: 'Caption media sosial, bio profil, & copywriting produk',
    placeholder: 'Jelaskan produk, persona profil, atau tema postingan...',
    icon: Hash,
  },
  {
    id: 'file-assistant',
    name: 'File Assistant',
    shortDesc: 'Baca, analisis, & tanya-jawab isi dokumen teks/kode',
    placeholder: 'Unggah file (.txt, .md, .json, .csv, kode) lalu ajukan pertanyaan...',
    icon: FolderSearch,
  },
];

const STORAGE_KEY_HISTORY = 'mikoamd_ai_history_v1';
const STORAGE_KEY_OPT_IN = 'mikoamd_ai_opt_in_v1';
const MAX_FILE_BYTES = 500 * 1024;

export function AiCenterView({ userId }: { userId: string }) {
  const [selectedMode, setSelectedMode] = useState<string>('general');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [saveHistory, setSaveHistory] = useState<boolean>(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const historyKey = `${STORAGE_KEY_HISTORY}:${userId}`;
  const optInKey = `${STORAGE_KEY_OPT_IN}:${userId}`;
  const [attachedFile, setAttachedFile] = useState<{ name: string; content: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const activeAssistant = ASSISTANTS.find((a) => a.id === selectedMode) || ASSISTANTS[0];

  useEffect(() => {
    try {
      const optInRaw = localStorage.getItem(optInKey);
      const isOptedIn = optInRaw === 'true';
      setSaveHistory(isOptedIn);

      if (isOptedIn) {
        const savedRaw = localStorage.getItem(historyKey);
        if (savedRaw) {
          const parsed = JSON.parse(savedRaw);
          if (Array.isArray(parsed)) setMessages(parsed);
        }
      }
    } catch {
      // Ignore
    } finally {
      setHistoryLoaded(true);
    }
  }, [historyKey, optInKey]);

  useEffect(() => {
    if (!historyLoaded) return;
    try {
      localStorage.setItem(optInKey, String(saveHistory));
      if (saveHistory) {
        localStorage.setItem(historyKey, JSON.stringify(messages.slice(-50)));
      } else {
        localStorage.removeItem(historyKey);
      }
    } catch {
      // Ignore
    }
  }, [messages, saveHistory, historyLoaded, historyKey, optInKey]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_BYTES) {
      setErrorBanner('Ukuran file melebihi batas 500 KB untuk analisis teks langsung.');
      e.target.value = '';
      return;
    }

    const allowedExt = /\.(txt|md|json|csv|js|ts|tsx|jsx|py|html|css|sql|xml|yaml|yml|log)$/i;
    if (!allowedExt.test(file.name)) {
      setErrorBanner(
        'Format belum didukung. Gunakan file berbasis teks (.txt, .md, .json, .csv, .py, .js, .ts, .html).'
      );
      e.target.value = '';
      return;
    }

    try {
      const text = await file.text();
      setAttachedFile({ name: file.name, content: text });
      setSelectedMode('file-assistant');
      setErrorBanner(null);
    } catch {
      setErrorBanner('Gagal membaca isi file.');
    }
    e.target.value = '';
  };

  const sendPrompt = async (promptText: string, fileData?: { name: string; content: string } | null) => {
    const trimmed = promptText.trim();
    if (!trimmed || isLoading) return;

    setErrorBanner(null);
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      assistantId: selectedMode,
      timestamp: new Date().toISOString(),
      attachmentName: fileData?.name,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assistantId: selectedMode,
          message: trimmed,
          fileContext: fileData?.content,
          history: visibleMessages.slice(-12).map(({ role, content }) => ({ role, content })),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorBanner(data.error || 'Permintaan AI gagal diproses.');
        setIsLoading(false);
        return;
      }

      const aiMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.reply,
        assistantId: selectedMode,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setErrorBanner('Tidak dapat terhubung ke endpoint /api/ai/chat. Periksa koneksi server.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = () => {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUserMsg || isLoading) return;

    setMessages((prev) => {
      const copy = [...prev];
      if (copy[copy.length - 1]?.role === 'assistant') {
        copy.pop();
      }
      return copy;
    });

    sendPrompt(lastUserMsg.content, attachedFile);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setErrorBanner('Gagal menyalin teks ke clipboard.');
    }
  };

  const visibleMessages = messages.filter((m) => m.assistantId === selectedMode);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-4 space-y-4">
          <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
              Pilih Asisten Spesialis (10)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 max-h-[460px] overflow-y-auto pr-1">
              {ASSISTANTS.map((item) => {
                const Icon = item.icon;
                const active = item.id === selectedMode;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setSelectedMode(item.id);
                      setErrorBanner(null);
                    }}
                    className={`flex items-start gap-3 p-2.5 rounded-xl text-left transition-all ${
                      active
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                        : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/70 text-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.name}</div>
                      <div
                        className={`text-[11px] truncate ${
                          active ? 'text-zinc-300 dark:text-zinc-600' : 'text-zinc-500'
                        }`}
                      >
                        {item.shortDesc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Simpan Riwayat Lokal
              </span>
              <input
                type="checkbox"
                checked={saveHistory}
                onChange={(e) => setSaveHistory(e.target.checked)}
                className="rounded accent-zinc-900 dark:accent-zinc-100 cursor-pointer"
              />
            </div>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Nonaktif secara default. Jika diaktifkan, riwayat disimpan hanya di browser Anda.
            </p>
            {messages.length > 0 && (
              <button
                onClick={() => {
                  setMessages([]);
                  localStorage.removeItem(historyKey);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <Trash2 className="w-3.5 h-3.5" /> Bersihkan Semua Percakapan
              </button>
            )}
          </div>
        </aside>

        <div className="lg:col-span-8 flex flex-col h-[640px] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/60 dark:bg-zinc-950/60">
            <div>
              <h1 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {activeAssistant.name}
              </h1>
              <p className="text-xs text-zinc-500">{activeAssistant.shortDesc}</p>
            </div>
            {visibleMessages.length > 0 && (
              <button
                onClick={handleRegenerate}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Regenerate
              </button>
            )}
          </div>

          {errorBanner && (
            <div className="mx-4 mt-3 p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorBanner}</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {visibleMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-2">
                <activeAssistant.icon className="w-8 h-8 text-zinc-400" />
                <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  Mulai sesi dengan {activeAssistant.name}
                </p>
                <p className="text-xs text-zinc-500">
                  Semua permintaan diproses melalui backend proxy aman tanpa mengekspos API key ke browser.
                </p>
              </div>
            ) : (
              visibleMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                        : 'bg-zinc-100 dark:bg-zinc-800/90 text-zinc-900 dark:text-zinc-100'
                    }`}
                  >
                    {msg.attachmentName && (
                      <div className="text-[11px] opacity-75 mb-1.5 pb-1 border-b border-current/20">
                        Lampiran: {msg.attachmentName}
                      </div>
                    )}
                    {msg.content}
                  </div>

                  {msg.role === 'assistant' && (
                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-500" /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Salin jawaban
                        </>
                      )}
                    </button>
                  )}
                </div>
              ))
            )}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Memproses permintaan di server...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {attachedFile && (
            <div className="mx-4 mb-2 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-between text-xs">
              <span className="truncate">
                File konteks aktif: <strong>{attachedFile.name}</strong>
              </span>
              <button
                onClick={() => setAttachedFile(null)}
                className="text-zinc-500 hover:text-red-500 ml-2"
              >
                Hapus
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input, attachedFile);
            }}
            className="p-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 flex items-end gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileUpload}
              className="hidden"
              accept=".txt,.md,.json,.csv,.js,.ts,.tsx,.jsx,.py,.html,.css,.sql,.log"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Lampirkan File Teks/Kode (Maks 500 KB)"
              className="p-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendPrompt(input, attachedFile);
                }
              }}
              placeholder={activeAssistant.placeholder}
              className="flex-1 resize-none rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-100"
            />

            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="p-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 disabled:opacity-40 hover:opacity-90"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
