const DESKTOP_SKY_URL = '/src/assets/images/ulartangga_sky_desktop_1798323052464.jpg';
const MOBILE_SKY_URL = '/src/assets/images/ulartangga_sky_mobile_1798323052435.jpg';

interface BalloonProps {
  color: string;
  highlight: string;
  stringColor?: string;
  className: string;
  delay?: string;
}

function FloatingBalloon({
  color,
  highlight,
  stringColor = '#6b6458',
  className,
  delay = '0s',
}: BalloonProps) {
  return (
    <div
      style={{ animationDelay: delay }}
      className={`pointer-events-none absolute select-none ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 118" className="h-full w-full overflow-visible drop-shadow-[0_6px_10px_rgba(30,45,60,0.18)]">
        {/* Gently curved string */}
        <path
          d="M 32 62 C 26 74, 39 86, 31 100 C 27 107, 30 113, 33 116"
          fill="none"
          stroke={stringColor}
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.72"
        />
        {/* Knot */}
        <polygon points="28,63 36,63 33,57 31,57" fill={color} stroke="#362c22" strokeWidth="1.2" opacity="0.9" />
        {/* Balloon body */}
        <ellipse cx="32" cy="31" rx="22" ry="26" fill={color} stroke="#2f2a24" strokeWidth="1.4" opacity="0.96" />
        {/* Soft lower warm shading */}
        <path
          d="M 16 44 C 22 54, 42 54, 48 44 C 44 50, 20 50, 16 44 Z"
          fill="#000000"
          opacity="0.12"
        />
        {/* Glossy shine highlight */}
        <ellipse
          cx="23"
          cy="21"
          rx="5.2"
          ry="9.5"
          transform="rotate(-22 23 21)"
          fill={highlight}
          opacity="0.7"
        />
        <circle cx="19.5" cy="33" r="2.2" fill={highlight} opacity="0.55" />
      </svg>
    </div>
  );
}

function BuntingFlags({ side }: { side: 'left' | 'right' }) {
  const isLeft = side === 'left';
  const colors = isLeft
    ? ['#dc4b3e', '#f5a136', '#4ab15d', '#33a3dc', '#f6d846', '#d45a8f']
    : ['#33a3dc', '#d45a8f', '#f6d846', '#dc4b3e', '#4ab15d', '#f5a136'];

  return (
    <div
      className={`pointer-events-none absolute top-0 z-[2] w-[42%] max-w-[300px] sm:w-[30%] ${
        isLeft ? 'left-0 anim-bunting-l' : 'right-0 anim-bunting-r'
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 280 96" className="h-auto w-full overflow-visible drop-shadow-[0_3px_4px_rgba(30,45,60,0.16)]">
        {/* Rope curve */}
        <path
          d={isLeft ? 'M -4 8 Q 130 62 276 2' : 'M 4 2 Q 150 62 284 8'}
          fill="none"
          stroke="#6b4e31"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Pennant triangles along curve */}
        {colors.map((c, idx) => {
          const t = (idx + 0.5) / colors.length;
          const x = isLeft ? t * 268 : 280 - t * 268;
          // Approximate quadratic curve y
          const y0 = isLeft ? 8 : 8;
          const yc = 62;
          const y2 = isLeft ? 2 : 2;
          const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * yc + t * t * y2;
          const dir = isLeft ? 1 : -1;
          return (
            <polygon
              key={idx}
              points={`${x - 16 * dir},${y - 3} ${x + 16 * dir},${y + 1} ${x + 2 * dir},${y + 34}`}
              fill={c}
              stroke="#3b2f24"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          );
        })}
      </svg>
    </div>
  );
}

interface CheerfulBackdropProps {
  /** Softens illustration slightly when hosting busy title text */
  soften?: boolean;
  /** Offset top bunting down slightly to clear the fixed game header */
  withHeaderOffset?: boolean;
}

export function CheerfulBackdrop({
  soften = false,
  withHeaderOffset = true,
}: CheerfulBackdropProps) {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[#a9dff5]" aria-hidden="true">
      {/* Responsive Storybook Sunny Sky & Flower Meadow Illustration */}
      <img
        src={DESKTOP_SKY_URL}
        alt=""
        referrerPolicy="no-referrer"
        className="hidden h-full w-full object-cover object-bottom sm:block"
      />
      <img
        src={MOBILE_SKY_URL}
        alt=""
        referrerPolicy="no-referrer"
        className="block h-full w-full object-cover object-bottom sm:hidden"
      />

      {/* Subtle sunlit veil only when needed for Title Screen legibility */}
      {soften && (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,252,240,0.68)_0%,rgba(255,250,235,0.34)_62%,rgba(169,223,245,0.08)_100%)]" />
      )}

      {/* Subtle drifting extra cloud puff */}
      <div className="anim-cloud absolute top-[18%] left-[12%] h-14 w-32 opacity-75 sm:h-16 sm:w-40">
        <svg viewBox="0 0 120 50" className="h-full w-full">
          <path
            d="M 22 40 Q 8 40 8 28 Q 8 18 22 18 Q 28 6 44 8 Q 56 2 70 12 Q 86 8 92 22 Q 112 22 112 32 Q 112 40 96 40 Z"
            fill="#ffffff"
          />
        </svg>
      </div>

      {/* Festive swaying bunting flags */}
      <div className={withHeaderOffset ? 'absolute inset-x-0 top-12' : 'absolute inset-x-0 top-0'}>
        <BuntingFlags side="left" />
        <BuntingFlags side="right" />
      </div>

      {/* Animated Floating Balloons framing the playfield cleanly */}
      <FloatingBalloon
        color="#f6cc44"
        highlight="#fff5c0"
        className="anim-balloon-a top-[16%] left-[3%] h-24 w-14 sm:top-[20%] sm:left-[2.2%] sm:h-28 sm:w-16"
        delay="0s"
      />
      <FloatingBalloon
        color="#e2554f"
        highlight="#ffcdc9"
        className="anim-balloon-b top-[11%] left-[11%] h-20 w-12 sm:top-[13%] sm:left-[6.5%] sm:h-24 sm:w-14"
        delay="0.8s"
      />
      <FloatingBalloon
        color="#2fa7b8"
        highlight="#c7f4fa"
        className="anim-balloon-b top-[12%] right-[10%] h-20 w-12 sm:top-[15%] sm:right-[6%] sm:h-24 sm:w-14"
        delay="0.4s"
      />
      <FloatingBalloon
        color="#f28c38"
        highlight="#ffe0bf"
        className="anim-balloon-c top-[18%] right-[2.5%] h-24 w-14 sm:top-[23%] sm:right-[1.8%] sm:h-28 sm:w-16"
        delay="1.2s"
      />
      <FloatingBalloon
        color="#df679c"
        highlight="#ffd4e7"
        className="anim-balloon-a hidden h-20 w-12 lg:block lg:top-[52%] lg:left-[2.5%]"
        delay="1.7s"
      />

      {/* Twinkling stars & playful confetti curls near edges */}
      <div className="anim-sparkle absolute top-[15%] left-[28%] h-5 w-5 text-[#ffe15c]" style={{ animationDelay: '0.2s' }}>
        <svg viewBox="0 0 24 24" className="h-full w-full fill-current">
          <path d="M12 1l2.8 7.8L22 12l-7.2 3.2L12 23l-2.8-7.8L2 12l7.2-3.2z" />
        </svg>
      </div>
      <div className="anim-sparkle absolute top-[19%] right-[27%] h-4 w-4 text-[#ffffff]" style={{ animationDelay: '1.1s' }}>
        <svg viewBox="0 0 24 24" className="h-full w-full fill-current">
          <path d="M12 1l2.8 7.8L22 12l-7.2 3.2L12 23l-2.8-7.8L2 12l7.2-3.2z" />
        </svg>
      </div>
      <div className="anim-sparkle absolute bottom-[18%] left-[14%] h-4 w-4 text-[#ffe15c]" style={{ animationDelay: '0.7s' }}>
        <svg viewBox="0 0 24 24" className="h-full w-full fill-current">
          <path d="M12 1l2.8 7.8L22 12l-7.2 3.2L12 23l-2.8-7.8L2 12l7.2-3.2z" />
        </svg>
      </div>
      <div className="anim-sparkle absolute bottom-[22%] right-[16%] h-5 w-5 text-[#fff7cc]" style={{ animationDelay: '1.5s' }}>
        <svg viewBox="0 0 24 24" className="h-full w-full fill-current">
          <path d="M12 1l2.8 7.8L22 12l-7.2 3.2L12 23l-2.8-7.8L2 12l7.2-3.2z" />
        </svg>
      </div>
    </div>
  );
}
