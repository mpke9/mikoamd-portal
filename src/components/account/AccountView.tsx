'use client';

import React, { useEffect, useState } from 'react';
import { Camera, LogIn, LogOut, Save, ShieldCheck, UserRound, UserPlus } from 'lucide-react';

export interface AccountUser {
  id: string;
  email: string;
  name: string | null;
  username?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  createdAt?: string;
}

interface Props {
  enabled: boolean;
  user: AccountUser | null;
  onUserChange: (user: AccountUser | null) => void;
}

export function AccountView({ enabled, user, onUserChange }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setUsername(user?.username || '');
    setAvatarUrl(user?.avatarUrl || '');
    setBio(user?.bio || '');
    setEmail(user?.email || '');
  }, [user]);

  const submitAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!enabled || busy) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch(`/api/auth/${mode === 'register' ? 'register' : 'login'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Permintaan akun gagal.');
      onUserChange(data.user);
      setPassword('');
      setMessage(mode === 'register' ? 'Akun berhasil dibuat dan sesi sudah aktif.' : 'Login berhasil.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally { setBusy(false); }
  };

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || busy) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, username, avatarUrl, bio }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal menyimpan profil.');
      onUserChange(data.user);
      setMessage('Profil berhasil disimpan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally { setBusy(false); }
  };

  const logout = async () => {
    setBusy(true); setError('');
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      onUserChange(null);
      setMessage('Sesi sudah diakhiri. Lu sekarang pakai mode tamu.');
    } catch { setError('Gagal mengakhiri sesi.'); }
    finally { setBusy(false); }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-500"><UserRound className="h-4 w-4" /> account center</div>
        <h1 className="text-2xl font-bold tracking-tight">Akun & profil pengguna</h1>
        <p className="mt-1 text-sm text-zinc-500">Login itu opsional. Tanpa akun, semua tool publik tetap bisa dipakai sebagai tamu.</p>
      </div>

      {!enabled && !user && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
          <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300"><ShieldCheck className="h-4 w-4" /> Fitur akun belum diaktifkan</div>
          <p className="mt-2 text-xs leading-relaxed text-amber-900/80 dark:text-amber-200/80">Website tetap bisa dipakai tanpa login. Untuk mengaktifkan akun permanen, admin perlu menambahkan DATABASE_URL PostgreSQL dan SESSION_SECRET di Vercel. Profil dan password tidak disimpan di LocalStorage sebagai pengganti autentikasi sungguhan.</p>
        </div>
      )}

      {user ? (
        <div className="grid gap-5 md:grid-cols-[240px_1fr]">
          <aside className="rounded-2xl border border-zinc-200 bg-white/75 p-5 text-center backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/65">
            {avatarUrl ? <img src={avatarUrl} alt="Foto profil" className="mx-auto h-24 w-24 rounded-3xl object-cover" /> : <div className="mx-auto grid h-24 w-24 place-items-center rounded-3xl bg-violet-500/15 text-3xl font-bold text-violet-500">{(name || user.email).slice(0, 1).toUpperCase()}</div>}
            <div className="mt-3 font-semibold">{name || 'Pengguna'}</div>
            <div className="mt-1 text-xs text-zinc-500">@{username || 'username'}</div>
            <div className="mt-3 break-all text-[11px] text-zinc-500">{user.email}</div>
            <button onClick={logout} disabled={busy} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-xs hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"><LogOut className="h-3.5 w-3.5" /> Keluar</button>
          </aside>
          <form onSubmit={saveProfile} className="space-y-4 rounded-2xl border border-zinc-200 bg-white/75 p-5 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/65">
            <div><h2 className="font-semibold">Edit profil</h2><p className="text-xs text-zinc-500">Informasi ini milik akun lu dan tidak mengubah profil utama mikoAMD.</p></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-zinc-500">Nama tampilan<input value={name} onChange={(e) => setName(e.target.value)} maxLength={48} required className="mt-1 w-full rounded-xl border border-zinc-300 bg-transparent px-3 py-2.5 text-sm text-zinc-900 dark:border-zinc-700 dark:text-zinc-100" /></label>
              <label className="text-xs text-zinc-500">Username<input value={username} onChange={(e) => setUsername(e.target.value)} maxLength={24} placeholder="nama_pengguna" className="mt-1 w-full rounded-xl border border-zinc-300 bg-transparent px-3 py-2.5 text-sm text-zinc-900 dark:border-zinc-700 dark:text-zinc-100" /></label>
            </div>
            <label className="block text-xs text-zinc-500"><span className="inline-flex items-center gap-1"><Camera className="h-3.5 w-3.5" /> URL foto profil (HTTPS)</span><input type="url" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." className="mt-1 w-full rounded-xl border border-zinc-300 bg-transparent px-3 py-2.5 text-sm text-zinc-900 dark:border-zinc-700 dark:text-zinc-100" /></label>
            <label className="block text-xs text-zinc-500">Bio<textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={180} rows={3} placeholder="Ceritakan sedikit tentang diri lu..." className="mt-1 w-full resize-y rounded-xl border border-zinc-300 bg-transparent px-3 py-2.5 text-sm text-zinc-900 dark:border-zinc-700 dark:text-zinc-100" /></label>
            <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-zinc-500">{bio.length}/180 karakter</span><button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-950"><Save className="h-4 w-4" /> {busy ? 'Menyimpan...' : 'Simpan profil'}</button></div>
          </form>
        </div>
      ) : (
        <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white/80 p-5 shadow-sm backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/70 sm:p-7">
          <div className="mb-5 flex gap-2 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
            <button onClick={() => { setMode('login'); setError(''); }} className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium ${mode === 'login' ? 'bg-white shadow-sm dark:bg-zinc-950' : 'text-zinc-500'}`}><LogIn className="mr-1.5 inline h-4 w-4" />Login</button>
            <button onClick={() => { setMode('register'); setError(''); }} className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium ${mode === 'register' ? 'bg-white shadow-sm dark:bg-zinc-950' : 'text-zinc-500'}`}><UserPlus className="mr-1.5 inline h-4 w-4" />Daftar</button>
          </div>
          <form onSubmit={submitAuth} className="space-y-3">
            {mode === 'register' && <label className="block text-xs text-zinc-500">Nama tampilan<input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={48} className="mt-1 w-full rounded-xl border border-zinc-300 bg-transparent px-3 py-2.5 text-sm text-zinc-900 dark:border-zinc-700 dark:text-zinc-100" placeholder="Nama lu" /></label>}
            <label className="block text-xs text-zinc-500">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className="mt-1 w-full rounded-xl border border-zinc-300 bg-transparent px-3 py-2.5 text-sm text-zinc-900 dark:border-zinc-700 dark:text-zinc-100" placeholder="nama@email.com" /></label>
            <label className="block text-xs text-zinc-500">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === 'register' ? 8 : 1} maxLength={72} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} className="mt-1 w-full rounded-xl border border-zinc-300 bg-transparent px-3 py-2.5 text-sm text-zinc-900 dark:border-zinc-700 dark:text-zinc-100" placeholder={mode === 'register' ? 'Minimal 8 karakter' : 'Password akun'} /></label>
            <button type="submit" disabled={!enabled || busy} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-950">{busy ? 'Memproses...' : mode === 'register' ? 'Buat akun' : 'Login'}</button>
          </form>
          <div className="mt-4 text-center text-xs text-zinc-500">Belum mau login? Tetap gunakan website dalam mode tamu.</div>
        </div>
      )}

      {(error || message) && <p className={`rounded-xl border p-3 text-xs ${error ? 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-300' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'}`}>{error || message}</p>}
    </section>
  );
}
