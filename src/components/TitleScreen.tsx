import { Globe, Music, Volume2, VolumeX } from 'lucide-react';
import { BOARD_PRESETS, DEFAULT_MODE_LABELS } from '../game/boardConfig';
import type { BoardPresetId, GameMode, GameRules, SavedStats } from '../game/types';
import { BRAND_LOGO_URL } from './BrandSplash';
import { CheerfulBackdrop } from './CheerfulBackdrop';
import { TitlePreviewBoard } from './TitlePreviewBoard';
import { VolumeSlider } from './VolumeControl';

interface TitleScreenProps {
  mode: GameMode;
  onModeChange: (mode: GameMode) => void;
  preset: BoardPresetId;
  onPresetChange: (preset: BoardPresetId) => void;
  rules: GameRules;
  onRulesChange: (rules: GameRules) => void;
  stats: SavedStats;
  muted: boolean;
  volume: number;
  onVolumeChange: (volume: number) => void;
  onVolumePreview: () => void;
  onToggleMute: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onStart: () => void;
  onOpenOnline: () => void;
}

const MODE_ACTIVE_COLORS: Record<GameMode, string> = {
  ai: 'bg-[#1d7eb5] text-white border-[#1f2124] shadow-[0_3px_0_#1f2124]',
  p2: 'bg-[#4aad5c] text-[#0f2414] border-[#1f2124] shadow-[0_3px_0_#1f2124]',
  p3: 'bg-[#ee9a32] text-[#1f1508] border-[#1f2124] shadow-[0_3px_0_#1f2124]',
  p4: 'bg-[#7b53a2] text-white border-[#1f2124] shadow-[0_3px_0_#1f2124]',
};

const BG_TILE_COLORS = [
  '#f8e14b',
  '#7b53a2',
  '#4aad5c',
  '#32a4de',
  '#c85592',
  '#ee9a32',
  '#dc3532',
];

export function TitleScreen({
  mode,
  onModeChange,
  preset,
  onPresetChange,
  rules,
  onRulesChange,
  stats,
  muted,
  volume,
  onVolumeChange,
  onVolumePreview,
  onToggleMute,
  musicEnabled,
  onToggleMusic,
  onStart,
  onOpenOnline,
}: TitleScreenProps) {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#a9dff5] px-4 py-8 text-[#1f1d1a] sm:px-8">
      {/* Shared animated sunny sky, meadow, bunting & floating balloons */}
      <CheerfulBackdrop soften withHeaderOffset={false} />

      {/* Top rainbow accent bar tying the screen directly to the board colors */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 right-0 left-0 z-20 flex h-2"
      >
        {BG_TILE_COLORS.map((color) => (
          <span key={color} style={{ backgroundColor: color }} className="h-full flex-1" />
        ))}
      </div>

      {/* Top-left Geccko Game Publisher Badge */}
      <div className="fixed top-5 left-4 z-30 flex h-11 items-center gap-2 rounded-xl border-2 border-[#1f2124] bg-white px-2.5 shadow-[0_3px_0_#1f2124]">
        <img
          src={BRAND_LOGO_URL}
          alt="Geccko Game"
          className="h-8 w-auto object-contain"
        />
      </div>

      {/* Music & Sound toggles */}
      <div className="fixed top-5 right-4 z-30 flex items-center gap-2">
        <div className="hidden h-11 items-center rounded-xl border-2 border-[#1f2124] bg-white px-2.5 shadow-[0_3px_0_#1f2124] sm:flex">
          <VolumeSlider
            volume={volume}
            muted={muted}
            onVolumeChange={onVolumeChange}
            onPreview={onVolumePreview}
            onToggleMute={onToggleMute}
            variant="light"
            className="w-36"
          />
        </div>
        <button
          type="button"
          onClick={onToggleMusic}
          aria-label={musicEnabled && !muted && volume > 0 ? 'Matikan musik latar' : 'Nyalakan musik latar'}
          title={musicEnabled && !muted && volume > 0 ? 'Matikan musik' : 'Nyalakan musik'}
          className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-[#1f2124] shadow-[0_3px_0_#1f2124] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32a4de] ${
            musicEnabled && !muted && volume > 0
              ? 'bg-[#f8e14b] text-[#1f2124]'
              : 'bg-white text-[#7b7365]'
          }`}
        >
          <Music className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted || volume === 0 ? 'Nyalakan semua suara' : 'Matikan semua suara'}
          title={muted || volume === 0 ? 'Nyalakan suara' : 'Matikan suara'}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-[#1f2124] bg-white text-[#1f2124] shadow-[0_3px_0_#1f2124] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32a4de] sm:hidden"
        >
          {muted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Main Split Stage: Colorful Setup + Live Mini Rainbow Board Preview */}
      <main className="relative z-10 grid w-full max-w-5xl items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left: Bespoke Cartoon-Board Title Lockup & Setup Card */}
        <section className="flex flex-col justify-center lg:col-span-6">
          {/* Custom SVG Title Lockup matching white ladder + funny lime snake */}
          <div className="mb-4">
            <svg
              viewBox="0 0 390 82"
              className="h-auto w-full max-w-[360px]"
              role="img"
              aria-label="Ular Tangga"
            >
              {/* Emblem badge */}
              <g transform="translate(4, 8)">
                <rect x="2" y="4" width="62" height="62" rx="16" fill="#1f2124" />
                <rect x="0" y="0" width="62" height="62" rx="16" fill="#32a4de" stroke="#1f2124" strokeWidth="3.2" />
                {/* Crisp white ladder */}
                <line x1="25" y1="12" x2="39" y2="50" stroke="#1f2124" strokeWidth="7.5" strokeLinecap="round" />
                <line x1="37" y1="10" x2="51" y2="48" stroke="#1f2124" strokeWidth="7.5" strokeLinecap="round" />
                <line x1="25" y1="12" x2="39" y2="50" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" />
                <line x1="37" y1="10" x2="51" y2="48" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" />
                <line x1="29" y1="22" x2="41" y2="19" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
                <line x1="33" y1="32" x2="45" y2="29" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
                <line x1="37" y1="42" x2="49" y2="39" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
                {/* Cute lime cartoon snake */}
                <path
                  d="M14 48 C8 36, 26 32, 22 20 C20 13, 30 10, 36 14"
                  fill="none"
                  stroke="#1a2e14"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d="M14 48 C8 36, 26 32, 22 20 C20 13, 30 10, 36 14"
                  fill="none"
                  stroke="#76c947"
                  strokeWidth="6.2"
                  strokeLinecap="round"
                />
                <circle cx="35" cy="14" r="6.8" fill="#76c947" stroke="#1a2e14" strokeWidth="2" />
                <circle cx="33" cy="10" r="3.4" fill="#ffffff" stroke="#1a2e14" strokeWidth="1.4" />
                <circle cx="34" cy="10.2" r="1.4" fill="#171717" />
                <circle cx="38" cy="15" r="3.4" fill="#ffffff" stroke="#1a2e14" strokeWidth="1.4" />
                <circle cx="39" cy="15.2" r="1.4" fill="#171717" />
              </g>

              <text
                x="82"
                y="45"
                fill="#1f2124"
                fontFamily="Fraunces, Georgia, serif"
                fontSize="41"
                fontWeight="700"
                letterSpacing="-0.5"
              >
                Ular Tangga
              </text>
              {/* Playful slim rainbow underline */}
              <rect x="84" y="54" width="34" height="5" rx="2.5" fill="#f8e14b" />
              <rect x="122" y="54" width="34" height="5" rx="2.5" fill="#4aad5c" />
              <rect x="160" y="54" width="34" height="5" rx="2.5" fill="#32a4de" />
              <rect x="198" y="54" width="34" height="5" rx="2.5" fill="#c85592" />
              <rect x="236" y="54" width="34" height="5" rx="2.5" fill="#ee9a32" />
              <rect x="274" y="54" width="34" height="5" rx="2.5" fill="#7b53a2" />
              <text
                x="84"
                y="75"
                fill="#4a4236"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontSize="12.5"
                fontWeight="600"
              >
                Permainan papan pelangi seratus kotak
              </text>
            </svg>
          </div>

          <p className="mb-5 max-w-md text-[15px] leading-relaxed text-[#3c352c]">
            Lempar dadu, panjat tangga putih, dan hindari ular warna-warni sampai tiba di kotak{' '}
            <span className="font-mono font-bold tabular-nums text-[#1f2124]">100</span>.
          </p>

          {/* Crisp Tactile Setup Card */}
          <div className="space-y-5 rounded-2xl border-[3px] border-[#1f2124] bg-white/95 p-5 shadow-[0_8px_0_rgba(31,33,36,0.14)]">
            {/* Mode Selector */}
            <div>
              <div className="mb-2 text-xs font-bold text-[#3f382f]">Mode Pemain</div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(['ai', 'p2', 'p3', 'p4'] as GameMode[]).map((m) => {
                  const active = mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onModeChange(m)}
                      className={`min-h-[42px] cursor-pointer whitespace-nowrap rounded-xl border-2 px-2 py-2 text-center text-xs font-bold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32a4de] ${
                        active
                          ? MODE_ACTIVE_COLORS[m]
                          : 'border-[#1f2124]/20 bg-[#faf6eb] text-[#2c2720] hover:border-[#1f2124]/60 hover:bg-[#fff2c2]'
                      }`}
                    >
                      {DEFAULT_MODE_LABELS[m].title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Board Preset & Rule Toggles */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="mb-2 text-xs font-bold text-[#3f382f]">Susunan Papan</div>
                <div className="inline-flex gap-1 rounded-xl border-2 border-[#1f2124]/20 bg-[#f6efe0] p-1">
                  {(['klasik', 'cepat'] as BoardPresetId[]).map((id) => {
                    const p = BOARD_PRESETS[id];
                    const active = preset === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onPresetChange(id)}
                        className={`min-h-[38px] cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#32a4de] ${
                          active
                            ? 'bg-[#7b53a2] text-white shadow-sm'
                            : 'text-[#3c352c] hover:bg-white/70'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 text-xs font-medium text-[#5c5345]">
                  {BOARD_PRESETS[preset].subtitle}
                </div>
              </div>

              <div className="flex flex-col gap-2 text-xs font-medium text-[#2c2720]">
                <label className="flex min-h-[28px] cursor-pointer items-center gap-2.5 select-none">
                  <input
                    type="checkbox"
                    checked={rules.bonusOnSix}
                    onChange={(e) => onRulesChange({ ...rules, bonusOnSix: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#4aad5c]"
                  />
                  <span>Bonus lempar saat dadu 6</span>
                </label>
                <label className="flex min-h-[28px] cursor-pointer items-center gap-2.5 select-none">
                  <input
                    type="checkbox"
                    checked={rules.exactFinish}
                    onChange={(e) => onRulesChange({ ...rules, exactFinish: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#32a4de]"
                  />
                  <span>Angka tepat untuk finis (pantul)</span>
                </label>
              </div>
            </div>

            {/* Primary Start CTAs */}
            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onStart}
                className="min-h-[52px] flex-1 cursor-pointer whitespace-nowrap rounded-xl border-[3px] border-[#1f2124] bg-[#f8e14b] px-7 py-3 text-base font-bold text-[#1f2124] shadow-[0_5px_0_#1f2124] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#ffe95e] active:translate-y-0.5 active:shadow-[0_2px_0_#1f2124] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32a4de]"
              >
                Mulai Bermain
              </button>
              <button
                type="button"
                onClick={onOpenOnline}
                className="flex min-h-[52px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border-[3px] border-[#1f2124] bg-[#32a4de] px-5 py-3 text-sm font-bold text-white shadow-[0_5px_0_#1f2124] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#46b3eb] active:translate-y-0.5 active:shadow-[0_2px_0_#1f2124] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32a4de]"
              >
                <Globe className="h-4 w-4 shrink-0" />
                <span>Online 2–4P</span>
              </button>
            </div>
          </div>

          {/* Unboxed Lifetime Stats & Flat Control Hint */}
          {stats.gamesPlayed > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#4a4236]">
              <span>
                Main <span className="font-mono font-bold tabular-nums text-[#1f2124]">{stats.gamesPlayed}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Menang <span className="font-mono font-bold tabular-nums text-[#1f2124]">{stats.gamesWonByHuman}</span>
              </span>
              {stats.bestTurns !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Tercepat{' '}
                    <span className="font-mono font-bold tabular-nums text-[#1f2124]">
                      {stats.bestTurns}
                    </span>{' '}
                    giliran
                  </span>
                </>
              )}
            </div>
          )}

          <div className="mt-2.5 text-xs font-medium text-[#5c5345]">
            Spasi Lempar Dadu · Enter Mulai · P Jeda · M Suara
          </div>
        </section>

        {/* Right: Cohesive Mini Rainbow Board Preview */}
        <aside className="flex items-center justify-center lg:col-span-6">
          <TitlePreviewBoard />
        </aside>
      </main>
    </div>
  );
}
