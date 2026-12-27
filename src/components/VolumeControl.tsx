import { Volume1, Volume2, VolumeX } from 'lucide-react';

interface VolumeSliderProps {
  volume: number;
  muted: boolean;
  onVolumeChange: (volume: number) => void;
  onPreview?: () => void;
  onToggleMute?: () => void;
  variant?: 'sky' | 'light' | 'cream';
  showLabel?: boolean;
  className?: string;
}

export function VolumeSlider({
  volume,
  muted,
  onVolumeChange,
  onPreview,
  onToggleMute,
  variant = 'cream',
  showLabel = true,
  className = '',
}: VolumeSliderProps) {
  const effectiveVolume = muted ? 0 : volume;
  const percent = Math.round(effectiveVolume * 100);

  const Icon =
    effectiveVolume <= 0 ? VolumeX : effectiveVolume < 0.5 ? Volume1 : Volume2;

  const trackColor =
    variant === 'sky'
      ? 'bg-white/30'
      : variant === 'light'
        ? 'bg-[#e6dfd0]'
        : 'bg-[#e5cf94]';

  const fillColor =
    variant === 'sky'
      ? 'bg-[#ffe666]'
      : variant === 'light'
        ? 'bg-[#32a4de]'
        : 'bg-[#e59d1e]';

  const thumbClasses =
    variant === 'sky'
      ? 'border-[#1f7db0] bg-white'
      : variant === 'light'
        ? 'border-[#1f2124] bg-[#f8e14b]'
        : 'border-[#b97714] bg-[#fffaf0]';

  const textClasses =
    variant === 'sky'
      ? 'text-white'
      : variant === 'light'
        ? 'text-[#1f2124]'
        : 'text-[#352410]';

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {onToggleMute && (
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted || volume === 0 ? 'Nyalakan suara' : 'Bisukan suara'}
          title={muted || volume === 0 ? 'Nyalakan suara' : 'Bisukan suara'}
          className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#32a4de] ${
            variant === 'sky'
              ? 'text-white hover:bg-white/20'
              : variant === 'light'
                ? 'text-[#1f2124] hover:bg-[#f6efe0]'
                : 'text-[#473822] hover:bg-[#f2dfb0]'
          }`}
        >
          <Icon className="h-4 w-4" />
        </button>
      )}

      <div className="relative flex flex-1 items-center">
        <div className={`h-2 w-full overflow-hidden rounded-full ${trackColor}`}>
          <div
            className={`h-full rounded-full transition-[width] duration-75 ${fillColor}`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute h-4 w-4 -translate-x-1/2 rounded-full border-2 shadow-sm transition-[left] duration-75 ${thumbClasses}`}
          style={{ left: `${percent}%` }}
        />
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={percent}
          aria-label="Volume suara"
          onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
          onPointerUp={() => {
            if (effectiveVolume > 0 && onPreview) onPreview();
          }}
          onKeyUp={() => {
            if (effectiveVolume > 0 && onPreview) onPreview();
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      {showLabel && (
        <span
          className={`w-9 shrink-0 text-right font-mono text-xs font-bold tabular-nums ${textClasses}`}
        >
          {percent}%
        </span>
      )}
    </div>
  );
}
