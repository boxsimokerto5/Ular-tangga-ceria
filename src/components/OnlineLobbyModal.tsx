import { useState } from 'react';
import { Check, Copy, Globe, Link2, Loader2, Play, Users, X } from 'lucide-react';
import {
  buildRoomInviteUrl,
  createOnlineRoom,
  getMySeatIndex,
  getRoomClientIds,
  joinOnlineRoom,
  normalizeRoomCode,
  startOnlineRoom,
} from '../game/onlineService';
import type { BoardPresetId, GameRules, OnlineRoom } from '../game/types';
import {
  getOrCreateClientId,
  getSavedPlayerName,
  isSupabaseConfigured,
  savePlayerName,
} from '../lib/supabase';
import { BRAND_LOGO_URL } from './BrandSplash';
import { PlayerAvatar } from './TokenMark';

interface OnlineLobbyModalProps {
  preset: BoardPresetId;
  rules: GameRules;
  initialJoinCode?: string;
  waitingRoom: OnlineRoom | null;
  onlineClientIds: string[];
  onRoomReady: (room: OnlineRoom) => void;
  onCancelWaiting: () => void;
  onClose: () => void;
}

const SEAT_LABELS: Array<{ color: string; bg: string }> = [
  { color: '#c83e2b', bg: 'bg-[#fdf0ee]' },
  { color: '#1d6fa5', bg: 'bg-[#edf5fb]' },
  { color: '#d49a1a', bg: 'bg-[#fdf7e7]' },
  { color: '#73429c', bg: 'bg-[#f4eef9]' },
];

export function OnlineLobbyModal({
  preset,
  rules,
  initialJoinCode = '',
  waitingRoom,
  onlineClientIds,
  onRoomReady,
  onCancelWaiting,
  onClose,
}: OnlineLobbyModalProps) {
  const [tab, setTab] = useState<'create' | 'join'>(initialJoinCode ? 'join' : 'create');
  const [playerName, setPlayerName] = useState(() => getSavedPlayerName());
  const [maxPlayers, setMaxPlayers] = useState<2 | 3 | 4>(2);
  const [joinCode, setJoinCode] = useState(() => normalizeRoomCode(initialJoinCode));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);

  const myClientId = getOrCreateClientId();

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
      const room = await createOnlineRoom(trimmed, preset, rules, maxPlayers);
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
    const trimmed = playerName.trim() || 'Pemain';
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

  const handleStartEarly = async () => {
    if (!waitingRoom) return;
    setError(null);
    setBusy(true);
    try {
      const started = await startOnlineRoom(waitingRoom.id);
      onRoomReady(started);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memulai permainan.');
    } finally {
      setBusy(false);
    }
  };

  const waitingMax = waitingRoom ? Math.max(2, Math.min(4, waitingRoom.max_players || 2)) : 2;
  const waitingSeat = waitingRoom ? getMySeatIndex(waitingRoom) : null;
  const waitingClientIds = waitingRoom ? getRoomClientIds(waitingRoom) : [];
  const isHost = waitingSeat === 0;
  const canHostStartEarly =
    Boolean(waitingRoom) && isHost && (waitingRoom?.players.length ?? 0) >= 2;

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
                Main Online 2–4 Pemain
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
              Agar mode online dapat berjalan, atur dua variabel lingkungan berikut:
            </p>
            <ul className="space-y-1 rounded-lg bg-white/80 p-2.5 font-mono text-[11px] font-semibold text-[#1f2124] ring-1 ring-[#d4b672]">
              <li>VITE_SUPABASE_URL</li>
              <li>VITE_SUPABASE_ANON_KEY</li>
            </ul>
            <p className="text-xs text-[#4f3b1c]">
              Lalu jalankan skema SQL dari{' '}
              <span className="font-mono font-bold">supabase/schema.sql</span> di menu{' '}
              <strong>SQL Editor</strong> Supabase.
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
          /* Ruang Tunggu (Host & Tamu) */
          <div className="space-y-3.5 text-center">
            <div className="rounded-2xl border-2 border-[#1f2124] bg-white p-3.5">
              <div className="text-[11px] font-bold text-[#6f5937]">Kode Ruang</div>
              <div className="mt-0.5 font-mono text-3xl font-bold tracking-[0.22em] text-[#1d6fa5] sm:text-4xl">
                {waitingRoom.code}
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => handleCopy('code', waitingRoom.code)}
                  className="flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[#1f2124] bg-[#f8e14b] px-3 py-1.5 text-xs font-bold text-[#1f2124] shadow-[0_2px_0_#1f2124] hover:bg-[#ffe95e]"
                >
                  {copied === 'code' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied === 'code' ? 'Kode Disalin!' : 'Salin Kode'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy('link', buildRoomInviteUrl(waitingRoom.code))}
                  className="flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[#1f2124] bg-[#32a4de] px-3 py-1.5 text-xs font-bold text-white shadow-[0_2px_0_#1f2124] hover:bg-[#45b2ea]"
                >
                  {copied === 'link' ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                  <span>{copied === 'link' ? 'Tautan Disalin!' : 'Salin Tautan'}</span>
                </button>
              </div>
            </div>

            {/* Daftar Kursi Pemain 1..max_players */}
            <div className="space-y-1.5 text-left">
              <div className="flex items-center justify-between px-0.5 text-[11px] font-bold text-[#634822]">
                <span>Pemain Bergabung</span>
                <span className="font-mono tabular-nums">
                  {waitingRoom.players.length}/{waitingMax}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {Array.from({ length: waitingMax }).map((_, seatIdx) => {
                  const p = waitingRoom.players[seatIdx];
                  const seatStyle = SEAT_LABELS[seatIdx] ?? SEAT_LABELS[0];
                  const cid = waitingClientIds[seatIdx];
                  const isMe = cid === myClientId || seatIdx === waitingSeat;
                  const isOnline = isMe || (cid ? onlineClientIds.includes(cid) : false);

                  if (!p) {
                    return (
                      <div
                        key={seatIdx}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-dashed border-[#d7b56a] bg-[#fff7df]/60 px-2.5 py-1.5 text-[11px] font-medium text-[#8a764c]"
                      >
                        <span
                          style={{ borderColor: seatStyle.color }}
                          className="h-5 w-5 shrink-0 rounded-full border-2 border-dashed opacity-60"
                        />
                        <span className="truncate">Menunggu P{seatIdx + 1}...</span>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={p.id}
                      className={`flex min-h-[44px] items-center justify-between gap-1.5 rounded-xl border-2 border-[#1f2124]/20 px-2.5 py-1.5 ${seatStyle.bg}`}
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <PlayerAvatar player={p} className="h-6 w-6 shrink-0" />
                        <span className="truncate text-xs font-bold text-[#1f2124]">
                          {p.name}
                          {isMe ? ' (Kamu)' : ''}
                        </span>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 text-[10px] font-bold text-[#5c4829]">
                        {seatIdx === 0 && <span className="text-[#a6610c]">Host</span>}
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isOnline ? 'bg-[#2fb344]' : 'bg-[#eab308]'
                          }`}
                          title={isOnline ? 'Online' : 'Menghubungkan'}
                        />
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 rounded-xl bg-[#eef7fc] px-3 py-2 text-xs font-semibold text-[#1b5d84] ring-1 ring-[#b8dcf0]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>
                {isHost && waitingRoom.players.length >= 2
                  ? 'Siap dimulai atau tunggu ruang penuh'
                  : waitingRoom.players.length < 2
                    ? 'Menunggu minimal 2 pemain...'
                    : 'Menunggu Host memulai atau pemain lain...'}
              </span>
            </div>

            <div className="flex items-center justify-center gap-2 text-[11px] text-[#6f5937]">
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

            <div className="flex flex-col gap-2 sm:flex-row">
              {canHostStartEarly && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleStartEarly}
                  className="flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[#1f2124] bg-[#4aad5c] px-4 py-2 text-xs font-bold text-[#0f2414] shadow-[0_3px_0_#1f2124] hover:bg-[#5cc26f] disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" />
                  )}
                  <span>Mulai Sekarang ({waitingRoom.players.length}P)</span>
                </button>
              )}
              <button
                type="button"
                onClick={onCancelWaiting}
                className={`min-h-[42px] cursor-pointer rounded-xl border-2 border-[#d4b672] bg-white px-4 py-2 text-xs font-bold text-[#473822] hover:bg-[#fff2ce] ${
                  canHostStartEarly ? '' : 'w-full'
                }`}
              >
                Keluar
              </button>
            </div>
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
                  placeholder={tab === 'create' ? 'Pemain 1' : 'Nama kamu'}
                  className="w-full rounded-xl border-2 border-[#1f2124]/25 bg-white px-3 py-2.5 text-sm font-semibold text-[#1f2124] placeholder:text-[#a0937d] focus:border-[#32a4de] focus:outline-none"
                />
              </div>

              {tab === 'create' && (
                <div>
                  <div className="mb-1.5 text-xs font-bold text-[#3f382f]">Jumlah Pemain</div>
                  <div className="grid grid-cols-3 gap-2">
                    {([2, 3, 4] as const).map((count) => {
                      const active = maxPlayers === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setMaxPlayers(count)}
                          className={`min-h-[40px] cursor-pointer rounded-xl border-2 px-2 py-1.5 text-xs font-bold transition-all ${
                            active
                              ? 'border-[#1f2124] bg-[#7b53a2] text-white shadow-[0_2px_0_#1f2124]'
                              : 'border-[#1f2124]/20 bg-white text-[#3c352c] hover:border-[#1f2124]/50 hover:bg-[#fff2c2]'
                          }`}
                        >
                          {count} Pemain
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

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
                  Papan <strong>{preset === 'cepat' ? 'Cepat' : 'Klasik'}</strong> ·{' '}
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
                      ? `Buat Ruang (${maxPlayers}P)`
                      : 'Masuk ke Ruang'}
                </span>
              </button>
            </form>
          </div>
        )}

        <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-[#ebd394] pt-2.5">
          <span className="text-[10px] font-semibold text-[#755b33]">Persembahan</span>
          <img
            src={BRAND_LOGO_URL}
            alt="Geccko Game"
            className="h-6 w-auto object-contain mix-blend-multiply"
          />
        </div>
      </div>
    </div>
  );
}
