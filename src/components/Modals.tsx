import { RotateCcw, Trophy, X } from 'lucide-react';
import type { GameRules, Player, SavedStats } from '../game/types';
import { PlayerAvatar } from './TokenMark';

interface PauseModalProps {
  rules: GameRules;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

export function PauseModal({ rules, onResume, onRestart, onMenu }: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/68 p-4"
    >
      <div className="animate-modal-in relative w-full max-w-md rounded-2xl bg-[#222d25] p-6 text-[#f5efe2] shadow-[0_24px_60px_rgba(0,0,0,0.65)] ring-1 ring-[#d4a44d]/35">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="pause-title" className="font-serif text-2xl font-bold text-[#faf2e1]">
            Permainan Dijeda
          </h2>
          <button
            type="button"
            onClick={onResume}
            aria-label="Tutup jeda"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#d7ccb5] hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#e3b555]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2.5 border-y border-[#d4a44d]/20 py-4 text-sm leading-relaxed text-[#dbd2bf]">
          <div className="font-semibold text-[#f2cb72]">Cara Bermain</div>
          <p>
            Lempar dadu pada giliranmu untuk melangkah dari kotak <span className="font-mono tabular-nums">1</span> menuju{' '}
            <span className="font-mono tabular-nums">100</span>.
          </p>
          <p>
            Berhenti di kaki <strong>tangga bambu</strong> untuk langsung naik. Hindari kepala{' '}
            <strong>ular</strong> karena akan meluncur turun ke ekornya.
          </p>
          <p className="text-xs text-[#bdb29a]">
            Aturan aktif: {rules.bonusOnSix ? 'Bonus dadu 6 aktif' : 'Tanpa bonus dadu 6'} ·{' '}
            {rules.exactFinish ? 'Wajib angka tepat (pantul di 100)' : 'Boleh melewati 100 untuk menang'}
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onResume}
            className="min-h-[44px] flex-1 cursor-pointer whitespace-nowrap rounded-xl bg-[#d49a26] px-4 py-2.5 text-sm font-bold text-[#1a1308] hover:bg-[#e2aa36] focus-visible:outline-2 focus-visible:outline-[#f5d07a]"
          >
            Lanjutkan
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-xl bg-[#313f34] px-4 py-2.5 text-sm font-semibold text-[#f2e8d4] hover:bg-[#3c4d40] focus-visible:outline-2 focus-visible:outline-[#e3b555]"
          >
            Ulangi
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-xl bg-transparent px-4 py-2.5 text-sm font-medium text-[#d4cbb7] ring-1 ring-[#d4a44d]/25 hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-[#e3b555]"
          >
            Menu Utama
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
}

export function VictoryModal({
  winner,
  players,
  stats,
  onPlayAgain,
  onMenu,
}: VictoryModalProps) {
  const sorted = [...players].sort((a, b) => b.position - a.position || a.rolls - b.rolls);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4"
    >
      <div className="animate-modal-in relative w-full max-w-md rounded-2xl bg-[#222d25] p-6 text-[#f5efe2] shadow-[0_26px_68px_rgba(0,0,0,0.7)] ring-1 ring-[#d4a44d]/45">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#d49a26]/20 text-[#f2cb72] ring-1 ring-[#d4a44d]/50">
            <Trophy className="h-7 w-7" />
          </div>
          <div className="text-xs font-medium text-[#d8b97a]">Permainan Selesai</div>
          <h2 id="victory-title" className="mt-1 font-serif text-3xl font-bold text-[#faf2e1]">
            {winner.name} Menang!
          </h2>
          <p className="mt-1.5 text-sm text-[#d1c7b2]">
            Mencapai kotak <span className="font-mono font-semibold tabular-nums text-[#f2cb72]">100</span> dalam{' '}
            <span className="font-mono font-semibold tabular-nums text-[#faf2e1]">{winner.rolls}</span> kali lempar dadu.
          </p>
        </div>

        {/* Standings */}
        <div className="mt-5 divide-y divide-[#d4a44d]/15 border-y border-[#d4a44d]/25">
          {sorted.map((p, idx) => (
            <div key={p.id} className="flex items-center justify-between py-2.5 text-sm">
              <div className="flex items-center gap-2.5">
                <span className="w-4 font-mono text-xs tabular-nums text-[#b5aa94]">
                  {idx + 1}.
                </span>
                <PlayerAvatar player={p} className="h-7 w-7" />
                <span className="font-semibold text-[#faf2e1]">{p.name}</span>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs tabular-nums text-[#cfc4ae]">
                <span>▲ {p.laddersClimbed}</span>
                <span>▼ {p.snakesHit}</span>
                <span className="w-9 text-right font-semibold text-[#f2cb72]">
                  {p.position}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 text-center text-xs text-[#b5aa94]">
          Total menangmu{' '}
          <span className="font-mono tabular-nums text-[#e6dcc6]">{stats.gamesWonByHuman}</span> dari{' '}
          <span className="font-mono tabular-nums text-[#e6dcc6]">{stats.gamesPlayed}</span> permainan
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#d49a26] px-5 py-2.5 text-sm font-bold text-[#1a1308] hover:bg-[#e2aa36] focus-visible:outline-2 focus-visible:outline-[#f5d07a]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Main Lagi</span>
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="min-h-[46px] cursor-pointer whitespace-nowrap rounded-xl bg-[#313f34] px-5 py-2.5 text-sm font-semibold text-[#f2e8d4] hover:bg-[#3c4d40] focus-visible:outline-2 focus-visible:outline-[#e3b555]"
          >
            Menu Utama
          </button>
        </div>
      </div>
    </div>
  );
}
