import { TopDownCharacter } from './TokenMark';
import { PLAYER_TEMPLATES } from '../game/boardConfig';

const MINI_COLORS: Array<{ bg: string; text: string }> = [
  { bg: '#f8e14b', text: '#1b1710' }, // Yellow
  { bg: '#7b53a2', text: '#ffffff' }, // Purple
  { bg: '#4aad5c', text: '#102014' }, // Leaf Green
  { bg: '#32a4de', text: '#ffffff' }, // Sky Blue
  { bg: '#c85592', text: '#ffffff' }, // Berry Pink
  { bg: '#ee9a32', text: '#ffffff' }, // Warm Orange
  { bg: '#dc3532', text: '#ffffff' }, // Bright Red
];

/**
 * Miniature 5x5 rainbow preview board mirroring the exact visual language
 * of the playable board (rainbow tiles, white ladders, goofy cartoon snakes,
 * and top-down walking characters).
 */
export function TitlePreviewBoard() {
  const size = 5;
  const cells: Array<{ num: number; row: number; col: number; bg: string; text: string }> = [];

  for (let row = 0; row < size; row++) {
    const idxFromBottom = size - 1 - row;
    for (let col = 0; col < size; col++) {
      const posInRow = idxFromBottom % 2 === 0 ? col : size - 1 - col;
      const num = idxFromBottom * size + posInRow + 1;
      const palette = MINI_COLORS[(row * 2 + col) % MINI_COLORS.length];
      cells.push({
        num,
        row,
        col,
        bg: num === 25 ? '#2fa8df' : palette.bg,
        text: num === 25 ? '#ffffff' : palette.text,
      });
    }
  }

  const p1 = PLAYER_TEMPLATES[0];
  const p2 = PLAYER_TEMPLATES[1];

  return (
    <div className="relative mx-auto w-full max-w-[430px] select-none">
      {/* Playful offset board shadow matching tabletop cartoon theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-2xl bg-[#1f1d1a]/18"
      />

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#d8a352] via-[#c68f3c] to-[#a97228] p-2 shadow-[0_18px_36px_rgba(32,58,72,0.26)] ring-2 ring-[#8a5b1e]/75">
        <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#1f2124] ring-1 ring-[#6f4816]/70">
          {/* 5x5 Rainbow Grid */}
          <div className="grid h-full w-full grid-cols-5 grid-rows-5">
            {cells.map((cell) => (
              <div
                key={cell.num}
                style={{ backgroundColor: cell.bg, color: cell.text }}
                className="relative flex items-center justify-center border border-[#1d1b18]/60"
              >
                <span className="font-sans text-lg font-bold leading-none tabular-nums sm:text-2xl">
                  {cell.num}
                </span>
                {cell.num === 25 && (
                  <span className="pointer-events-none absolute top-1 right-1.5 text-sm text-[#ffe359]">
                    ★
                  </span>
                )}
                {cell.num === 1 && (
                  <span className="pointer-events-none absolute bottom-1 text-[9px] font-bold tracking-wider uppercase opacity-80">
                    Mulai
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Crisp White Ladders & Goofy Cartoon Snakes */}
          <svg
            viewBox="0 0 500 500"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <filter id="preview-shadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#141414" floodOpacity="0.26" />
              </filter>
            </defs>

            {/* White Ladder 1: tile 2 (150,450) -> tile 12 (150,250) tilted */}
            <g filter="url(#preview-shadow)">
              {[0.18, 0.36, 0.54, 0.72, 0.88].map((t, idx) => {
                const x = 132 + (192 - 132) * t;
                const y = 445 + (255 - 445) * t;
                return (
                  <g key={idx}>
                    <line x1={x - 19} y1={y - 6} x2={x + 19} y2={y + 6} stroke="#24272c" strokeWidth="11" />
                    <line x1={x - 19} y1={y - 6} x2={x + 19} y2={y + 6} stroke="#ffffff" strokeWidth="7" />
                  </g>
                );
              })}
              <line x1="113" y1="439" x2="173" y2="249" stroke="#24272c" strokeWidth="13" strokeLinecap="square" />
              <line x1="151" y1="451" x2="211" y2="261" stroke="#24272c" strokeWidth="13" strokeLinecap="square" />
              <line x1="113" y1="439" x2="173" y2="249" stroke="#ffffff" strokeWidth="8.8" strokeLinecap="square" />
              <line x1="151" y1="451" x2="211" y2="261" stroke="#ffffff" strokeWidth="8.8" strokeLinecap="square" />
            </g>

            {/* White Ladder 2: tile 14 (350,250) -> tile 23 (250,50) */}
            <g filter="url(#preview-shadow)">
              {[0.2, 0.42, 0.64, 0.84].map((t, idx) => {
                const x = 355 + (420 - 355) * t;
                const y = 250 + (72 - 250) * t;
                return (
                  <g key={idx}>
                    <line x1={x - 18} y1={y - 6} x2={x + 18} y2={y + 6} stroke="#24272c" strokeWidth="11" />
                    <line x1={x - 18} y1={y - 6} x2={x + 18} y2={y + 6} stroke="#ffffff" strokeWidth="7" />
                  </g>
                );
              })}
              <line x1="337" y1="244" x2="402" y2="66" stroke="#24272c" strokeWidth="13" strokeLinecap="square" />
              <line x1="373" y1="256" x2="438" y2="78" stroke="#24272c" strokeWidth="13" strokeLinecap="square" />
              <line x1="337" y1="244" x2="402" y2="66" stroke="#ffffff" strokeWidth="8.8" strokeLinecap="square" />
              <line x1="373" y1="256" x2="438" y2="78" stroke="#ffffff" strokeWidth="8.8" strokeLinecap="square" />
            </g>

            {/* Funny Lime-Green Snake curving from top-left toward mid-left */}
            <g filter="url(#preview-shadow)">
              <path
                d="M 150 68 C 72 95, 132 162, 74 206 C 36 234, 88 292, 54 342"
                fill="none"
                stroke="#1a2e14"
                strokeWidth="31"
                strokeLinecap="round"
              />
              <path
                d="M 150 68 C 72 95, 132 162, 74 206 C 36 234, 88 292, 54 342"
                fill="none"
                stroke="#76c947"
                strokeWidth="24"
                strokeLinecap="round"
              />
              {/* Polka spots */}
              <circle cx="110" cy="108" r="6" fill="#3d8f29" stroke="#1a2e14" strokeWidth="1.2" />
              <circle cx="98" cy="166" r="5.5" fill="#3d8f29" stroke="#1a2e14" strokeWidth="1.2" />
              <circle cx="62" cy="222" r="5" fill="#3d8f29" stroke="#1a2e14" strokeWidth="1.2" />
              <circle cx="68" cy="286" r="4.5" fill="#3d8f29" stroke="#1a2e14" strokeWidth="1.2" />
              {/* Head */}
              <g transform="translate(154, 65) rotate(-18)">
                <path d="M 16 0 L 29 0 M 29 0 L 35 -5 M 29 0 L 35 5" fill="none" stroke="#e03131" strokeWidth="3" strokeLinecap="round" />
                <ellipse cx="4" cy="0" rx="20" ry="17" fill="#76c947" stroke="#1a2e14" strokeWidth="3.5" />
                <path d="M 12 -6 Q 19 0 12 6" fill="none" stroke="#1a2e14" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="2" cy="-12" r="8.5" fill="#ffffff" stroke="#1a2e14" strokeWidth="2.8" />
                <circle cx="5" cy="-10.5" r="3.5" fill="#171717" />
                <circle cx="2" cy="12" r="8.5" fill="#ffffff" stroke="#1a2e14" strokeWidth="2.8" />
                <circle cx="5" cy="10.5" r="3.5" fill="#171717" />
              </g>
            </g>

            {/* Funny Pink Snake curving near lower-right */}
            <g filter="url(#preview-shadow)">
              <path
                d="M 276 238 C 330 278, 250 326, 326 368 C 362 390, 398 424, 422 448"
                fill="none"
                stroke="#361322"
                strokeWidth="29"
                strokeLinecap="round"
              />
              <path
                d="M 276 238 C 330 278, 250 326, 326 368 C 362 390, 398 424, 422 448"
                fill="none"
                stroke="#f28bb2"
                strokeWidth="22"
                strokeLinecap="round"
              />
              <circle cx="302" cy="274" r="5.5" fill="#b83c73" stroke="#361322" strokeWidth="1.1" />
              <circle cx="288" cy="328" r="5" fill="#b83c73" stroke="#361322" strokeWidth="1.1" />
              <circle cx="348" cy="382" r="4.8" fill="#b83c73" stroke="#361322" strokeWidth="1.1" />
              {/* Head */}
              <g transform="translate(274, 236) rotate(-135)">
                <path d="M 16 0 L 28 0 M 28 0 L 34 -5 M 28 0 L 34 5" fill="none" stroke="#d92638" strokeWidth="2.8" strokeLinecap="round" />
                <ellipse cx="4" cy="0" rx="19" ry="16" fill="#f28bb2" stroke="#361322" strokeWidth="3.2" />
                <path d="M 11 -5.5 Q 17 0 11 5.5" fill="none" stroke="#361322" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="2" cy="-11.5" r="8" fill="#ffffff" stroke="#361322" strokeWidth="2.6" />
                <circle cx="4.8" cy="-10" r="3.2" fill="#171717" />
                <circle cx="2" cy="11.5" r="8" fill="#ffffff" stroke="#361322" strokeWidth="2.6" />
                <circle cx="4.8" cy="10" r="3.2" fill="#171717" />
              </g>
            </g>
          </svg>

          {/* Animated Top-Down Walking Characters standing on the preview board */}
          <div className="pointer-events-none absolute inset-0 z-20">
            {/* Character 1 walking happily across tile 3 -> 4 */}
            <div className="absolute top-[80%] left-[49%] h-[16%] w-[16%] -translate-x-1/2 -translate-y-1/2">
              <span className="animate-token-ring pointer-events-none absolute inset-[8%] rounded-full border-2 border-white shadow-[0_0_0_2px_#c83e2b]" />
              <div className="relative h-full w-full drop-shadow-[0_3px_4px_rgba(0,0,0,0.34)]">
                <TopDownCharacter player={p1} pose="walk" angle={0} />
              </div>
            </div>

            {/* Character 2 standing cheerfully on tile 18 */}
            <div className="absolute top-[29%] left-[49%] h-[15%] w-[15%] -translate-x-1/2 -translate-y-1/2">
              <span className="pointer-events-none absolute inset-[12%] rounded-full border-2 border-[#1d6fa5] bg-white/80" />
              <div className="relative h-full w-full drop-shadow-[0_3px_4px_rgba(0,0,0,0.32)]">
                <TopDownCharacter player={p2} pose="idle" angle={180} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Crisp caption strip outside board frame */}
      <div className="mt-3 flex items-center justify-between px-1 text-xs font-medium text-[#4a4236]">
        <span>Papan 10 × 10</span>
        <span className="font-mono tabular-nums text-[#2b2620]">Kotak 1 → 100</span>
      </div>
    </div>
  );
}
