'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  CheckSquare,
  Calculator,
  Timer,
  ArrowLeftRight,
  Plus,
  Trash2,
  Search,
  Play,
  Pause,
  RotateCcw,
  Flag,
} from 'lucide-react';

type TabKey = 'notes' | 'checklist' | 'calculator' | 'timer' | 'converter';

interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: string;
  updatedAt: string;
}

interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

const NOTES_STORAGE_KEY = 'mikoamd_notes_v1';
const TODOS_STORAGE_KEY = 'mikoamd_todos_v1';

function safeEvaluateMath(expr: string): string {
  try {
    const normalized = expr
      .replace(/π/g, String(Math.PI))
      .replace(/\be\b/g, String(Math.E))
      .replace(/√\(/g, 'Math.sqrt(')
      .replace(/sin\(/g, 'Math.sin(')
      .replace(/cos\(/g, 'Math.cos(')
      .replace(/tan\(/g, 'Math.tan(')
      .replace(/log\(/g, 'Math.log10(')
      .replace(/ln\(/g, 'Math.log(')
      .replace(/\^/g, '**');

    const stripped = normalized.replace(/Math\.(sqrt|sin|cos|tan|log10|log)/g, '');
    if (!/^[0-9+\-*/().\s*]+$/.test(stripped)) {
      return 'Syntax Error';
    }

    const fn = new Function(`"use strict"; return (${normalized});`);
    const result = fn();
    if (typeof result !== 'number' || !Number.isFinite(result)) return 'Math Error';
    return String(Number(result.toPrecision(12)));
  } catch {
    return 'Error';
  }
}

export function ProductivitySuite({ userId }: { userId: string }) {
  const [activeTab, setActiveTab] = useState<TabKey>('notes');

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const notesStorageKey = `${NOTES_STORAGE_KEY}:${userId}`;
  const todosStorageKey = `${TODOS_STORAGE_KEY}:${userId}`;
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [noteSearch, setNoteSearch] = useState('');
  const [noteCategoryFilter, setNoteCategoryFilter] = useState('Semua');
  const [saveIndicator, setSaveIndicator] = useState('Tersimpan');

  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [newTodo, setNewTodo] = useState('');

  const [calcExpr, setCalcExpr] = useState('');
  const [calcResult, setCalcResult] = useState('0');

  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);

  const [timerInputMin, setTimerInputMin] = useState(5);
  const [timerLeftSec, setTimerLeftSec] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const swRef = useRef<number | null>(null);

  const [unitType, setUnitType] = useState<'length' | 'weight' | 'temp' | 'data'>('length');
  const [unitVal, setUnitVal] = useState<number>(1);
  const [fromUnit, setFromUnit] = useState('km');
  const [toUnit, setToUnit] = useState('m');
  const [baseDateTime, setBaseDateTime] = useState(() => new Date().toISOString().slice(0, 16));

  useEffect(() => {
    try {
      const savedNotes = localStorage.getItem(notesStorageKey);
      if (savedNotes) {
        const parsed: NoteItem[] = JSON.parse(savedNotes);
        setNotes(parsed);
        if (parsed[0]) setActiveNoteId(parsed[0].id);
      }
      const savedTodos = localStorage.getItem(todosStorageKey);
      if (savedTodos) setTodos(JSON.parse(savedTodos));
    } catch {
      // Ignore
    } finally {
      setStorageLoaded(true);
    }
  }, [notesStorageKey, todosStorageKey]);

  useEffect(() => {
    if (!storageLoaded) return;
    setSaveIndicator('Menyimpan...');
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(notesStorageKey, JSON.stringify(notes));
        setSaveIndicator('Tersimpan otomatis');
      } catch {
        setSaveIndicator('Gagal menyimpan');
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [notes, notesStorageKey, storageLoaded]);

  useEffect(() => {
    if (!storageLoaded) return;
    try {
      localStorage.setItem(todosStorageKey, JSON.stringify(todos));
    } catch {
      // Ignore
    }
  }, [todos, todosStorageKey, storageLoaded]);

  useEffect(() => {
    if (!swRunning) return;
    const start = Date.now() - swMs;
    swRef.current = window.setInterval(() => {
      setSwMs(Date.now() - start);
    }, 40);
    return () => {
      if (swRef.current) clearInterval(swRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swRunning]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerLeftSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          try {
            const audioCtx = new AudioContext();
            const osc = audioCtx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, audioCtx.currentTime);
            osc.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.4);
          } catch {
            // Ignore audio block
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const createNote = () => {
    const newItem: NoteItem = {
      id: crypto.randomUUID(),
      title: 'Catatan Baru',
      content: '',
      category: 'Umum',
      updatedAt: new Date().toISOString(),
    };
    setNotes((prev) => [newItem, ...prev]);
    setActiveNoteId(newItem.id);
  };

  const activeNote = notes.find((n) => n.id === activeNoteId) || null;
  const filteredNotes = notes.filter((n) => {
    const matchesQuery =
      n.title.toLowerCase().includes(noteSearch.toLowerCase()) ||
      n.content.toLowerCase().includes(noteSearch.toLowerCase());
    const matchesCat = noteCategoryFilter === 'Semua' || n.category === noteCategoryFilter;
    return matchesQuery && matchesCat;
  });

  const convertUnitValue = (): string => {
    if (Number.isNaN(unitVal)) return '0';
    if (unitType === 'temp') {
      let celsius = unitVal;
      if (fromUnit === 'F') celsius = ((unitVal - 32) * 5) / 9;
      if (fromUnit === 'K') celsius = unitVal - 273.15;

      if (toUnit === 'C') return celsius.toFixed(2);
      if (toUnit === 'F') return ((celsius * 9) / 5 + 32).toFixed(2);
      return (celsius + 273.15).toFixed(2);
    }

    const factors: Record<string, Record<string, number>> = {
      length: { m: 1, km: 1000, cm: 0.01, inch: 0.0254, ft: 0.3048 },
      weight: { kg: 1, g: 0.001, lb: 0.453592, oz: 0.0283495 },
      data: { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 },
    };

    const map = factors[unitType];
    const inBase = unitVal * (map[fromUnit] || 1);
    const converted = inBase / (map[toUnit] || 1);
    return Number(converted.toPrecision(8)).toString();
  };

  const TIMEZONES = [
    { label: 'WIB (Jakarta)', zone: 'Asia/Jakarta' },
    { label: 'WITA (Makassar)', zone: 'Asia/Makassar' },
    { label: 'WIT (Jayapura)', zone: 'Asia/Jayapura' },
    { label: 'UTC', zone: 'UTC' },
    { label: 'Tokyo (JST)', zone: 'Asia/Tokyo' },
    { label: 'London (GMT/BST)', zone: 'Europe/London' },
    { label: 'New York (EST/EDT)', zone: 'America/New_York' },
  ];

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-4">
        {[
          { id: 'notes', label: 'Notes Autosave', icon: FileText },
          { id: 'checklist', label: 'To-Do & Checklist', icon: CheckSquare },
          { id: 'calculator', label: 'Scientific Calculator', icon: Calculator },
          { id: 'timer', label: 'Stopwatch & Timer', icon: Timer },
          { id: 'converter', label: 'Unit & Time Zone', icon: ArrowLeftRight },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabKey)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-all ${
                active
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                  : 'border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'notes' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4 space-y-3">
            <div className="flex items-center gap-2">
              <button
                onClick={createNote}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium"
              >
                <Plus className="w-4 h-4" /> Catatan Baru
              </button>
              <select
                value={noteCategoryFilter}
                onChange={(e) => setNoteCategoryFilter(e.target.value)}
                className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-2.5 py-2 text-xs"
              >
                <option value="Semua">Semua</option>
                <option value="Umum">Umum</option>
                <option value="Kerja">Kerja</option>
                <option value="Ide">Ide</option>
                <option value="Belajar">Belajar</option>
              </select>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                placeholder="Cari catatan..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent text-xs"
              />
            </div>

            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {filteredNotes.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">Belum ada catatan.</p>
              ) : (
                filteredNotes.map((note) => (
                  <div
                    key={note.id}
                    onClick={() => setActiveNoteId(note.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                      note.id === activeNoteId
                        ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100/70 dark:bg-zinc-900'
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold truncate">
                        {note.title || 'Tanpa Judul'}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800">
                        {note.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 truncate mt-1">
                      {note.content || 'Kosong...'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="md:col-span-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 bg-white dark:bg-zinc-900/40 flex flex-col min-h-[440px]">
            {activeNote ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200 dark:border-zinc-800">
                  <input
                    type="text"
                    value={activeNote.title}
                    onChange={(e) =>
                      setNotes((prev) =>
                        prev.map((n) =>
                          n.id === activeNote.id
                            ? { ...n, title: e.target.value, updatedAt: new Date().toISOString() }
                            : n
                        )
                      )
                    }
                    className="font-semibold text-base bg-transparent focus:outline-none flex-1"
                  />
                  <div className="flex items-center gap-2">
                    <select
                      value={activeNote.category}
                      onChange={(e) =>
                        setNotes((prev) =>
                          prev.map((n) =>
                            n.id === activeNote.id ? { ...n, category: e.target.value } : n
                          )
                        )
                      }
                      className="text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1"
                    >
                      <option value="Umum">Umum</option>
                      <option value="Kerja">Kerja</option>
                      <option value="Ide">Ide</option>
                      <option value="Belajar">Belajar</option>
                    </select>
                    <span className="text-[11px] text-zinc-400">{saveIndicator}</span>
                    <button
                      onClick={() => {
                        setNotes((prev) => prev.filter((n) => n.id !== activeNote.id));
                        setActiveNoteId(null);
                      }}
                      className="p-1.5 text-zinc-400 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <textarea
                  value={activeNote.content}
                  onChange={(e) =>
                    setNotes((prev) =>
                      prev.map((n) =>
                        n.id === activeNote.id
                          ? { ...n, content: e.target.value, updatedAt: new Date().toISOString() }
                          : n
                      )
                    )
                  }
                  placeholder="Mulai menulis catatan di sini (tersimpan otomatis)..."
                  className="flex-1 w-full mt-4 bg-transparent resize-none text-sm leading-relaxed focus:outline-none"
                />
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-zinc-500">
                Pilih catatan di sebelah kiri atau buat catatan baru.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'checklist' && (
        <div className="max-w-2xl space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTodo.trim()) return;
              setTodos((prev) => [
                { id: crypto.randomUUID(), text: newTodo.trim(), done: false },
                ...prev,
              ]);
              setNewTodo('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
              placeholder="Tambah tugas baru..."
              className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium"
            >
              Tambah
            </button>
          </form>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-800 rounded-2xl border border-zinc-200 dark:border-zinc-800">
            {todos.length === 0 ? (
              <p className="p-6 text-center text-xs text-zinc-500">Daftar tugas masih kosong.</p>
            ) : (
              todos.map((item) => (
                <div key={item.id} className="p-3.5 flex items-center justify-between gap-3">
                  <label className="flex items-center gap-3 cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() =>
                        setTodos((prev) =>
                          prev.map((t) => (t.id === item.id ? { ...t, done: !t.done } : t))
                        )
                      }
                      className="rounded accent-zinc-900 dark:accent-zinc-100"
                    />
                    <span
                      className={`text-sm ${
                        item.done ? 'line-through text-zinc-400' : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      {item.text}
                    </span>
                  </label>
                  <button
                    onClick={() => setTodos((prev) => prev.filter((t) => t.id !== item.id))}
                    className="text-zinc-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'calculator' && (
        <div className="max-w-md p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-4">
          <div className="p-4 rounded-xl bg-zinc-100 dark:bg-zinc-950 text-right font-mono">
            <div className="text-xs text-zinc-500 min-h-[18px] break-all">{calcExpr || ' '}</div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">
              {calcResult}
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2 font-mono text-xs">
            {[
              'sin(',
              'cos(',
              'tan(',
              'log(',
              'ln(',
              '√(',
              '^',
              '(',
              ')',
              'C',
              '7',
              '8',
              '9',
              '/',
              'DEL',
              '4',
              '5',
              '6',
              '*',
              'π',
              '1',
              '2',
              '3',
              '-',
              'e',
              '0',
              '.',
              '=',
              '+',
            ].map((btn) => (
              <button
                key={btn}
                onClick={() => {
                  if (btn === 'C') {
                    setCalcExpr('');
                    setCalcResult('0');
                  } else if (btn === 'DEL') {
                    setCalcExpr((prev) => prev.slice(0, -1));
                  } else if (btn === '=') {
                    setCalcResult(safeEvaluateMath(calcExpr));
                  } else {
                    setCalcExpr((prev) => prev + btn);
                  }
                }}
                className={`py-3 rounded-xl font-medium transition-colors ${
                  btn === '='
                    ? 'col-span-2 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                    : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                {btn}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'timer' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Stopwatch
            </h2>
            <div className="text-4xl font-mono font-bold">
              {String(Math.floor(swMs / 60000)).padStart(2, '0')}:
              {String(Math.floor((swMs % 60000) / 1000)).padStart(2, '0')}.
              {String(Math.floor((swMs % 1000) / 10)).padStart(2, '0')}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setSwRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium"
              >
                {swRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {swRunning ? 'Pause' : 'Start'}
              </button>
              <button
                onClick={() => setLaps((prev) => [swMs, ...prev])}
                disabled={!swRunning}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs disabled:opacity-40"
              >
                <Flag className="w-3.5 h-3.5" /> Lap
              </button>
              <button
                onClick={() => {
                  setSwRunning(false);
                  setSwMs(0);
                  setLaps([]);
                }}
                className="p-2 rounded-xl border border-zinc-300 dark:border-zinc-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
            {laps.length > 0 && (
              <div className="max-h-36 overflow-y-auto text-xs font-mono space-y-1 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                {laps.map((lap, idx) => (
                  <div key={idx} className="flex justify-between text-zinc-500">
                    <span>Lap #{laps.length - idx}</span>
                    <span>{(lap / 1000).toFixed(2)}s</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Countdown Timer
            </h2>
            <div className="text-4xl font-mono font-bold">
              {String(Math.floor(timerLeftSec / 60)).padStart(2, '0')}:
              {String(timerLeftSec % 60).padStart(2, '0')}
            </div>

            <div className="flex flex-wrap gap-2">
              {[1, 5, 15, 25].map((mins) => (
                <button
                  key={mins}
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerInputMin(mins);
                    setTimerLeftSec(mins * 60);
                  }}
                  className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  {mins} Menit
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={180}
                value={timerInputMin}
                onChange={(e) => {
                  const m = Math.max(1, Number(e.target.value));
                  setTimerInputMin(m);
                  setTimerLeftSec(m * 60);
                }}
                className="w-20 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs"
              />
              <button
                onClick={() => setTimerRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {timerRunning ? 'Pause' : 'Start'}
              </button>
              <button
                onClick={() => {
                  setTimerRunning(false);
                  setTimerLeftSec(timerInputMin * 60);
                }}
                className="p-2 rounded-xl border border-zinc-300 dark:border-zinc-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'converter' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Unit Converter
            </h2>
            <select
              value={unitType}
              onChange={(e) => {
                const t = e.target.value as 'length' | 'weight' | 'temp' | 'data';
                setUnitType(t);
                if (t === 'length') {
                  setFromUnit('km');
                  setToUnit('m');
                } else if (t === 'weight') {
                  setFromUnit('kg');
                  setToUnit('lb');
                } else if (t === 'temp') {
                  setFromUnit('C');
                  setToUnit('F');
                } else {
                  setFromUnit('GB');
                  setToUnit('MB');
                }
              }}
              className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs"
            >
              <option value="length">Panjang (Length)</option>
              <option value="weight">Berat (Weight)</option>
              <option value="temp">Suhu (Temperature)</option>
              <option value="data">Penyimpanan Digital (Data)</option>
            </select>

            <div className="grid grid-cols-3 gap-2 items-center">
              <input
                type="number"
                value={unitVal}
                onChange={(e) => setUnitVal(Number(e.target.value))}
                className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
              />
              <select
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
                className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-2.5 py-2 text-xs"
              >
                {unitType === 'length' &&
                  ['m', 'km', 'cm', 'inch', 'ft'].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                {unitType === 'weight' &&
                  ['kg', 'g', 'lb', 'oz'].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                {unitType === 'temp' &&
                  ['C', 'F', 'K'].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                {unitType === 'data' &&
                  ['B', 'KB', 'MB', 'GB', 'TB'].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
              </select>
              <select
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
                className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-2.5 py-2 text-xs"
              >
                {unitType === 'length' &&
                  ['m', 'km', 'cm', 'inch', 'ft'].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                {unitType === 'weight' &&
                  ['kg', 'g', 'lb', 'oz'].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                {unitType === 'temp' &&
                  ['C', 'F', 'K'].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                {unitType === 'data' &&
                  ['B', 'KB', 'MB', 'GB', 'TB'].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
              </select>
            </div>

            <div className="p-4 rounded-xl bg-zinc-100 dark:bg-zinc-950 font-mono text-lg font-bold">
              {convertUnitValue()} {toUnit}
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              World Time Zone Converter
            </h2>
            <input
              type="datetime-local"
              value={baseDateTime}
              onChange={(e) => setBaseDateTime(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs"
            />
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
              {TIMEZONES.map((tz) => {
                const dateObj = new Date(baseDateTime);
                const formatted = Number.isNaN(dateObj.getTime())
                  ? '-'
                  : new Intl.DateTimeFormat('id-ID', {
                      timeZone: tz.zone,
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(dateObj);
                return (
                  <div key={tz.zone} className="py-2 flex justify-between">
                    <span className="text-zinc-500">{tz.label}</span>
                    <span className="font-mono font-medium">{formatted}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
