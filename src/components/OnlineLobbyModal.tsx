import { useState } from 'react';
import { Check, Copy, Globe, Link2, Loader2, Users, X } from 'lucide-react';
import {
  buildRoomInviteUrl,
  createOnlineRoom,
  joinOnlineRoom,
  normalizeRoomCode,
} from '../game/onlineService';
import type { BoardPresetId, GameRules, OnlineRoom } from '../game/types';
import { getSavedPlayerName, isSupabaseConfigured, savePlayerName } from '../lib/supabase';

interface OnlineLobbyModalProps {
  preset: BoardPresetId;
  rules: GameRules;
  initialJoinCode?: string;
  waitingRoom: OnlineRoom | null;
  onRoomReady: (room: OnlineRoom) => void;
  onCancelWaiting: () => void;
  onClose: () => void;
}

export function OnlineLobbyModal({
  preset,
  rules,
  initialJoinCode = '',
  waitingRoom,
  onRoomReady,
  onCancelWaiting,
  onClose,
}: OnlineLobbyModalProps) {
  const [tab, setTab] = useState<'create' | 'join'>(initialJoinCode ? 'join' : 'create');
  const [playerName, setPlayerName] = useState(() => getSavedPlayerName());
  const [joinCode, setJoinCode] = useState(() => normalizeRoomCode(initialJoinCode));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);

  const handleCopy = async (kind: 'code' | 'link', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      window.setTimeout(() => setCopied((prev) => (prev === kind ? null : prev)), 1800);
    } catch {
      setError('Gagal menyalin otomatis. Salin kode secara manual.');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = playerName.trim() || 'Pemain 1';
    savePlayerName(trimmed);
    setBusy(true);
    try {
      const room = await createOnlineRoom(trimmed, preset, rules);
      onRoomReady(room);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat ruang.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clean = normalizeRoomCode(joinCode);
    if (clean.length !== 6) {
      setError('Masukkan 6 karakter kode ruang.');
      return;
    }
    const trimmed = playerName.trim() || 'Pemain 2';
    savePlayerName(trimmed);
    setBusy(true);
    try {
      const room = await joinOnlineRoom(clean, trimmed);
      onRoomReady(room);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal bergabung ke ruang.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-lobby-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#183040]/60 p-4 backdrop-blur-[2px]"
    >
      <div className="animate-modal-in relative w-full max-w-md rounded-2xl border-[3px] border-[#1f2124] bg-[#fff9e8] p-5 text-[#2d2316] shadow-[0_14px_0_rgba(31,33,36,0.18)] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1f2124] bg-[#32a4de] text-white shadow-[0_2px_0_#1f2124]">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h2 id="online-lobby-title" className="font-serif text-xl font-bold text-[#1f2124]">
                Main Online 2 Pemain
              </h2>
              <p className="text-xs font-medium text-[#6f5937]">
                Sinkron real-time lewat Supabase
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={waitingRoom ? onCancelWaiting : onClose}
            aria-label="Tutup lobi online"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#5c4829] hover:bg-[#f2dfb0] hover:text-[#1f2124] focus-visible:outline-2 focus-visible:outline-[#2896cc]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Supabase belum dikonfigurasi */}
        {!isSupabaseConfigured ? (
          <div className="space-y-3 rounded-xl border-2 border-[#d4a44d] bg-[#fff2c2]/80 p-4 text-sm leading-relaxed text-[#3a2a12]">
            <p className="font-bold text-[#8a5206]">Koneksi Supabase belum aktif</p>
            <p className="text-xs text-[#4f3b1c]">
              Agar mode online 2 pemain dapat berjalan, aktifkan dua variabel lingkungan ini di
              pengaturan project/hosting:
            </p>
            <ul className="space-y-1 rounded-lg bg-white/80 p-2.5 font-mono text-[11px] font-semibold text-[#1f2124] ring-1 ring-[#d4b672]">
              <li>VITE_SUPABASE_URL</li>
              <li>VITE_SUPABASE_ANON_KEY</li>
            </ul>
            <p className="text-xs text-[#4f3b1c]">
              Setelah itu, jalankan skema SQL dari file{' '}
              <span className="font-mono font-bold">supabase/schema.sql</span> di menu{' '}
              <strong>SQL Editor</strong> dashboard Supabase kamu.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 min-h-[42px] w-full cursor-pointer rounded-xl border-2 border-[#1f2124] bg-white px-4 py-2 text-sm font-bold text-[#1f2124] shadow-[0_3px_0_#1f2124] hover:bg-[#faf2da]"
            >
              Mengerti
            </button>
          </div>
        ) : waitingRoom ? (
          /* Ruang Tunggu Host */
          <div className="space-y-4 text-center">
            <div className="rounded-2xl border-2 border-[#1f2124] bg-white p-4">
              <div className="text-xs font-bold text-[#6f5937]">Kode Ruang</div>
              <div className="mt-1 font-mono text-4xl font-bold tracking-[0.22em] text-[#1d6fa5]">
                {waitingRoom.code}
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => handleCopy('code', waitingRoom.code)}
                  className="flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[#1f2124] bg-[#f8e14b] px-3 py-1.5 text-xs font-bold text-[#1f2124] shadow-[0_2px_0_#1f2124] hover:bg-[#ffe95e]"
                >
                  {copied === 'code' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied === 'code' ? 'Kode Disalin!' : 'Salin Kode'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy('link', buildRoomInviteUrl(waitingRoom.code))}
                  className="flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[#1f2124] bg-[#32a4de] px-3 py-1.5 text-xs font-bold text-white shadow-[0_2px_0_#1f2124] hover:bg-[#45b2ea]"
                >
                  {copied === 'link' ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                  <span>{copied === 'link' ? 'Tautan Disalin!' : 'Salin Tautan'}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 rounded-xl bg-[#eef7fc] px-3 py-2.5 text-xs font-semibold text-[#1b5d84] ring-1 ring-[#b8dcf0]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Menunggu Pemain 2 bergabung ke ruang...</span>
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-[#6f5937]">
              <Users className="h-3.5 w-3.5" />
              <span>
                Papan <strong>{waitingRoom.preset === 'cepat' ? 'Cepat' : 'Klasik'}</strong> ·{' '}
                {waitingRoom.bonus_on_six ? 'Bonus dadu 6' : 'Tanpa bonus 6'} ·{' '}
                {waitingRoom.exact_finish ? 'Finis tepat' : 'Finis bebas'}
              </span>
            </div>

            {error && (
              <div className="rounded-xl bg-[#fdeae8] px-3 py-2 text-xs font-semibold text-[#9f2318] ring-1 ring-[#f2bdb8]">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={onCancelWaiting}
              className="min-h-[42px] w-full cursor-pointer rounded-xl border-2 border-[#d4b672] bg-white px-4 py-2 text-xs font-bold text-[#473822] hover:bg-[#fff2ce]"
            >
              Batalkan &amp; Kembali
            </button>
          </div>
        ) : (
          /* Form Buat / Gabung Ruang */
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-1 rounded-xl border-2 border-[#1f2124]/20 bg-[#f6efe0] p-1">
              <button
                type="button"
                onClick={() => {
                  setTab('create');
                  setError(null);
                }}
                className={`min-h-[38px] cursor-pointer rounded-lg text-xs font-bold transition-colors ${
                  tab === 'create'
                    ? 'bg-[#32a4de] text-white shadow-sm'
                    : 'text-[#3c352c] hover:bg-white/70'
                }`}
              >
                Buat Ruang Baru
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('join');
                  setError(null);
                }}
                className={`min-h-[38px] cursor-pointer rounded-lg text-xs font-bold transition-colors ${
                  tab === 'join'
                    ? 'bg-[#4aad5c] text-[#0f2414] shadow-sm'
                    : 'text-[#3c352c] hover:bg-white/70'
                }`}
              >
                Gabung Ruang
              </button>
            </div>

            <form onSubmit={tab === 'create' ? handleCreate : handleJoin} className="space-y-3">
              <div>
                <label
                  htmlFor="online-player-name"
                  className="mb-1 block text-xs font-bold text-[#3f382f]"
                >
                  Nama Pemainmu
                </label>
                <input
                  id="online-player-name"
                  type="text"
                  maxLength={18}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder={tab === 'create' ? 'Pemain 1' : 'Pemain 2'}
                  className="w-full rounded-xl border-2 border-[#1f2124]/25 bg-white px-3 py-2.5 text-sm font-semibold text-[#1f2124] placeholder:text-[#a0937d] focus:border-[#32a4de] focus:outline-none"
                />
              </div>

              {tab === 'join' && (
                <div>
                  <label
                    htmlFor="online-room-code"
                    className="mb-1 block text-xs font-bold text-[#3f382f]"
                  >
                    Kode Ruang (6 karakter)
                  </label>
                  <input
                    id="online-room-code"
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
                    placeholder="Contoh: ABC123"
                    autoComplete="off"
                    className="w-full rounded-xl border-2 border-[#1f2124]/25 bg-white px-3 py-2.5 text-center font-mono text-lg font-bold tracking-[0.22em] text-[#1d6fa5] uppercase placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:font-medium placeholder:text-[#a0937d] focus:border-[#4aad5c] focus:outline-none"
                  />
                </div>
              )}

              {tab === 'create' && (
                <div className="rounded-xl bg-[#f6efe0] px-3 py-2 text-[11px] font-medium text-[#5c4829]">
                  Memakai papan <strong>{preset === 'cepat' ? 'Cepat' : 'Klasik'}</strong> ·{' '}
                  {rules.bonusOnSix ? 'Bonus dadu 6 aktif' : 'Tanpa bonus dadu 6'} ·{' '}
                  {rules.exactFinish ? 'Finis tepat (pantul)' : 'Finis bebas'}
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-[#fdeae8] px-3 py-2 text-xs font-semibold text-[#9f2318] ring-1 ring-[#f2bdb8]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-[3px] border-[#1f2124] bg-[#f8e14b] px-5 py-2.5 text-sm font-bold text-[#1f2124] shadow-[0_4px_0_#1f2124] transition-all hover:bg-[#ffe95e] active:translate-y-0.5 active:shadow-[0_2px_0_#1f2124] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {busy
                    ? 'Menghubungkan...'
                    : tab === 'create'
                      ? 'Buat Ruang Online'
                      : 'Masuk ke Ruang'}
                </span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
