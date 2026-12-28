import { Music, RotateCcw, Trophy, X } from 'lucide-react';
import type { GameRules, Player, SavedStats } from '../game/types';
import { BRAND_LOGO_URL } from './BrandSplash';
import { PlayerAvatar } from './TokenMark';
import { VolumeSlider } from './VolumeControl';

interface PauseModalProps {
  rules: GameRules;
  volume: number;
  muted: boolean;
  musicEnabled: boolean;
  onVolumeChange: (volume: number) => void;
  onVolumePreview: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  isOnline?: boolean;
}

export function PauseModal({
  rules,
  volume,
  muted,
  musicEnabled,
  onVolumeChange,
  onVolumePreview,
  onToggleMute,
  onToggleMusic,
  onResume,
  onRestart,
  onMenu,
  isOnline = false,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#183040]/55 p-4 backdrop-blur-[2px]"
    >
      <div className="animate-modal-in relative w-full max-w-md rounded-2xl border-[3px] border-[#cfa24a] bg-[#fff9e8] p-6 text-[#2d2316] shadow-[0_22px_50px_rgba(25,45,60,0.38)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="pause-title" className="font-serif text-2xl font-bold text-[#2b2012]">
            Permainan Dijeda
          </h2>
          <button
            type="button"
            onClick={onResume}
            aria-label="Tutup jeda"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[#5c4829] hover:bg-[#f2dfb0] hover:text-[#2b2012] focus-visible:outline-2 focus-visible:outline-[#2896cc]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2.5 border-y border-[#e3c882] py-4 text-sm leading-relaxed text-[#473822]">
          <div className="font-bold text-[#b87310]">Cara Bermain</div>
          <p>
            Lempar dadu pada giliranmu untuk melangkah dari kotak{' '}
            <span className="font-mono font-semibold tabular-nums">1</span> menuju{' '}
            <span className="font-mono font-semibold tabular-nums">100</span>.
          </p>
          <p>
            Berhenti di kaki <strong>tangga putih</strong> untuk langsung naik. Hindari kepala{' '}
            <strong>ular</strong> karena akan meluncur turun ke ekornya.
          </p>
          <p className="text-xs font-medium text-[#6f5937]">
            Aturan aktif: {rules.bonusOnSix ? 'Bonus dadu 6 aktif' : 'Tanpa bonus dadu 6'} ·{' '}
            {rules.exactFinish ? 'Wajib angka tepat (pantul di 100)' : 'Boleh melewati 100 untuk menang'}
          </p>
        </div>

        {/* Sound Settings */}
        <div className="mt-4 space-y-2 rounded-xl border border-[#e3c882] bg-[#fff3cf]/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#634822]">Pengaturan Suara</span>
            <button
              type="button"
              onClick={onToggleMusic}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#2896cc] ${
                musicEnabled && !muted && volume > 0
                  ? 'border-[#b97714] bg-[#ffdd64] text-[#3a2508]'
                  : 'border-[#d4b672] bg-white text-[#6f5937]'
              }`}
            >
              <Music className="h-3.5 w-3.5" />
              <span>{musicEnabled && !muted && volume > 0 ? 'Musik Aktif' : 'Musik Mati'}</span>
            </button>
          </div>
          <VolumeSlider
            volume={volume}
            muted={muted}
            onVolumeChange={onVolumeChange}
            onPreview={onVolumePreview}
            onToggleMute={onToggleMute}
            variant="cream"
          />
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onResume}
            className="min-h-[44px] flex-1 cursor-pointer whitespace-nowrap rounded-xl border-2 border-[#b97714] bg-gradient-to-b from-[#ffdd64] to-[#f4b632] px-4 py-2.5 text-sm font-bold text-[#3a2508] shadow-[0_3px_0_#b97714] hover:from-[#ffe57d] hover:to-[#f9c142] focus-visible:outline-2 focus-visible:outline-[#2896cc]"
          >
            Lanjutkan
          </button>
          {!isOnline && (
            <button
              type="button"
              onClick={onRestart}
              className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-xl border-2 border-[#1f7db0] bg-[#32a4de] px-4 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_#1f7db0] hover:bg-[#42b0e8] focus-visible:outline-2 focus-visible:outline-[#2896cc]"
            >
              Ulangi
            </button>
          )}
          <button
            type="button"
            onClick={onMenu}
            className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-xl border-2 border-[#d4b672] bg-white px-4 py-2.5 text-sm font-semibold text-[#473822] hover:bg-[#fff2ce] focus-visible:outline-2 focus-visible:outline-[#2896cc]"
          >
            {isOnline ? 'Keluar Ruang' : 'Menu Utama'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  winner: Player;
  players: Player[];
  stats: SavedStats;
  onPlayAgain: () => void;
  onMenu: () => void;
  isOnline?: boolean;
}

export function VictoryModal({
  winner,
  players,
  stats,
  onPlayAgain,
  onMenu,
  isOnline = false,
}: VictoryModalProps) {
  const sorted = [...players].sort((a, b) => b.position - a.position || a.rolls - b.rolls);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#183040]/58 p-4 backdrop-blur-[2px]"
    >
      <div className="animate-modal-in relative w-full max-w-md rounded-2xl border-[3px] border-[#cfa24a] bg-[#fff9e8] p-6 text-[#2d2316] shadow-[0_24px_56px_rgba(25,45,60,0.42)]">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#c78a22] bg-[#ffeb99] text-[#a36306] shadow-sm">
            <Trophy className="h-7 w-7" />
          </div>
          <div className="text-xs font-bold text-[#b87310]">Permainan Selesai</div>
          <h2 id="victory-title" className="mt-1 font-serif text-3xl font-bold text-[#2b2012]">
            {winner.name} Menang!
          </h2>
          <p className="mt-1.5 text-sm text-[#4e3e26]">
            Mencapai kotak{' '}
            <span className="font-mono font-bold tabular-nums text-[#a6610c]">100</span> dalam{' '}
            <span className="font-mono font-bold tabular-nums text-[#2b2012]">{winner.rolls}</span> kali lempar dadu.
          </p>
        </div>

        {/* Standings */}
        <div className="mt-5 divide-y divide-[#ebd394] border-y border-[#e3c882]">
          {sorted.map((p, idx) => (
            <div key={p.id} className="flex items-center justify-between py-2.5 text-sm">
              <div className="flex items-center gap-2.5">
                <span className="w-4 font-mono text-xs font-bold tabular-nums text-[#7a6139]">
                  {idx + 1}.
                </span>
                <PlayerAvatar player={p} className="h-7 w-7" />
                <span className="font-bold text-[#2b2012]">{p.name}</span>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs tabular-nums text-[#5a4629]">
                <span>▲ {p.laddersClimbed}</span>
                <span>▼ {p.snakesHit}</span>
                <span className="w-9 text-right font-bold text-[#a6610c]">
                  {p.position}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 text-center text-xs font-medium text-[#6f5937]">
          Total menangmu{' '}
          <span className="font-mono font-bold tabular-nums text-[#2b2012]">{stats.gamesWonByHuman}</span> dari{' '}
          <span className="font-mono font-bold tabular-nums text-[#2b2012]">{stats.gamesPlayed}</span> permainan
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border-2 border-[#b97714] bg-gradient-to-b from-[#ffdd64] to-[#f4b632] px-5 py-2.5 text-sm font-bold text-[#3a2508] shadow-[0_3px_0_#b97714] hover:from-[#ffe57d] hover:to-[#f9c142] focus-visible:outline-2 focus-visible:outline-[#2896cc]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{isOnline ? 'Main Lagi Bersama' : 'Main Lagi'}</span>
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="min-h-[46px] cursor-pointer whitespace-nowrap rounded-xl border-2 border-[#d4b672] bg-white px-5 py-2.5 text-sm font-semibold text-[#473822] hover:bg-[#fff2ce] focus-visible:outline-2 focus-visible:outline-[#2896cc]"
          >
            {isOnline ? 'Keluar Ruang' : 'Menu Utama'}
          </button>
        </div>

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
