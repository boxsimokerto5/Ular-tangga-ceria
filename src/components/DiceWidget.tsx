interface DiceWidgetProps {
  value: number;
  rolling: boolean;
  canRoll: boolean;
  onRoll: () => void;
  disabledReason?: string;
}

const PIP_MAP: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

export function DiceWidget({
  value,
  rolling,
  canRoll,
  onRoll,
  disabledReason,
}: DiceWidgetProps) {
  const safeVal = Math.max(1, Math.min(6, value));
  const pips = PIP_MAP[safeVal];

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={!canRoll}
      aria-label={canRoll ? `Lempar dadu (nilai terakhir ${safeVal})` : disabledReason ?? 'Menunggu giliran'}
      className={`group relative flex h-16 w-16 sm:h-[74px] sm:w-[74px] shrink-0 items-center justify-center rounded-2xl transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e3b555] ${
        canRoll
          ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5'
          : 'cursor-default opacity-80'
      }`}
    >
      {/* Carved wooden tray shadow */}
      <span className="pointer-events-none absolute inset-1 rounded-2xl bg-black/45 blur-[4px] translate-y-2" />
      <svg
        viewBox="0 0 100 100"
        className={`relative h-full w-full ${
          rolling ? 'animate-dice-tumble' : 'animate-dice-pop'
        }`}
      >
        <defs>
          <linearGradient id="ivory-face" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fffaf0" />
            <stop offset="65%" stopColor="#f2e6cb" />
            <stop offset="100%" stopColor="#dcc8a0" />
          </linearGradient>
        </defs>
        {/* Side bevel */}
        <rect x="4" y="8" width="92" height="90" rx="18" fill="#ab9165" />
        {/* Main ivory face */}
        <rect
          x="4"
          y="3"
          width="92"
          height="90"
          rx="18"
          fill="url(#ivory-face)"
          stroke="#b89d6f"
          strokeWidth="2.5"
        />
        {/* Subtle inner shine */}
        <rect
          x="10"
          y="9"
          width="80"
          height="78"
          rx="13"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.6"
          strokeWidth="1.5"
        />
        {/* Pips — classic red 1 for tactile Indonesian board charm */}
        {pips.map(([cx, cy], idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy + 1.4} r={safeVal === 1 ? 10.5 : 7.8} fill="#d6c5a3" opacity="0.65" />
            <circle
              cx={cx}
              cy={cy}
              r={safeVal === 1 ? 10.5 : 7.8}
              fill={safeVal === 1 ? '#b83227' : '#2c2219'}
            />
          </g>
        ))}
      </svg>
    </button>
  );
}
