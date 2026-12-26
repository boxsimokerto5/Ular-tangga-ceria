import type { CharacterPose, Player, TokenShape } from '../game/types';

interface TopDownCharacterProps {
  player: Pick<Player, 'color' | 'accentColor' | 'darkColor' | 'shape'>;
  pose?: CharacterPose;
  angle?: number;
  className?: string;
}

const CHARACTER_STYLE: Record<
  TokenShape,
  { skin: string; skinShade: string; hair: string; shoe: string; pack: string }
> = {
  diamond: {
    skin: '#e8b996',
    skinShade: '#c7926d',
    hair: '#2a1d17',
    shoe: '#4a2b1d',
    pack: '#8a5a32',
  },
  triangle: {
    skin: '#efc7a5',
    skinShade: '#d09f79',
    hair: '#3a291f',
    shoe: '#263342',
    pack: '#3a5469',
  },
  circle: {
    skin: '#dfac82',
    skinShade: '#bc845a',
    hair: '#2d2119',
    shoe: '#5c3c16',
    pack: '#7c5d2a',
  },
  hexagon: {
    skin: '#b87d56',
    skinShade: '#915b39',
    hair: '#1f1613',
    shoe: '#3d2438',
    pack: '#69405f',
  },
};

/**
 * Illustrated top-down walking character viewed directly from above.
 * Default heading inside viewBox is +X (right), rotated dynamically via `angle`.
 */
export function TopDownCharacter({
  player,
  pose = 'idle',
  angle = 0,
  className = 'h-full w-full',
}: TopDownCharacterProps) {
  const st = CHARACTER_STYLE[player.shape];
  const poseClass =
    pose === 'walk'
      ? 'char-walk'
      : pose === 'climb'
        ? 'char-climb'
        : pose === 'slide'
          ? 'char-slide'
          : 'char-idle';

  // Arms stretch wide during snake slide or reach forward during climb
  const isSlide = pose === 'slide';
  const isClimb = pose === 'climb';

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} overflow-visible`}
      style={{
        transform: `rotate(${angle}deg)`,
        transition: pose === 'idle' ? 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)' : 'transform 110ms linear',
      }}
      aria-hidden="true"
    >
      <g className={poseClass}>
        {/* Ground contact shadow under character */}
        <ellipse cx="30" cy="34" rx="16" ry="20" fill="#18120c" opacity="0.22" />

        {/* Feet / Shoes (underneath torso) */}
        <g className="char-foot-l">
          <ellipse
            cx={isSlide ? 24 : 33}
            cy={isSlide ? 26 : 22}
            rx="6.8"
            ry="3.9"
            fill={st.shoe}
            stroke="#1b120d"
            strokeWidth="1.2"
          />
          <ellipse cx={isSlide ? 27 : 36.2} cy={isSlide ? 26 : 22} rx="2.4" ry="2.2" fill="#ffffff" opacity="0.16" />
        </g>
        <g className="char-foot-r">
          <ellipse
            cx={isSlide ? 24 : 33}
            cy={isSlide ? 38 : 42}
            rx="6.8"
            ry="3.9"
            fill={st.shoe}
            stroke="#1b120d"
            strokeWidth="1.2"
          />
          <ellipse cx={isSlide ? 27 : 36.2} cy={isSlide ? 38 : 42} rx="2.4" ry="2.2" fill="#ffffff" opacity="0.16" />
        </g>

        {/* Torso + Arms + Traveler Backpack */}
        <g className="char-torso">
          {/* Small woven traveler backpack at the back so front/back reads instantly */}
          <rect
            x="16.5"
            y="22.5"
            width="10.5"
            height="19"
            rx="4.2"
            fill={st.pack}
            stroke="#1c140e"
            strokeWidth="1.4"
          />
          <line x1="21.5" y1="24" x2="21.5" y2="40" stroke="#f0d9a8" strokeWidth="1.2" opacity="0.55" />

          {/* Left Arm & Hand */}
          <g className="char-arm-l">
            {isSlide ? (
              <>
                <ellipse cx="30" cy="10.5" rx="4.2" ry="7.2" fill={player.color} stroke={player.darkColor} strokeWidth="1.3" />
                <circle cx="31" cy="4.8" r="3.4" fill={st.skin} stroke={st.skinShade} strokeWidth="1.1" />
              </>
            ) : isClimb ? (
              <>
                <ellipse cx="42" cy="15.5" rx="7.6" ry="3.8" fill={player.color} stroke={player.darkColor} strokeWidth="1.3" />
                <circle cx="48.5" cy="15.5" r="3.5" fill={st.skin} stroke={st.skinShade} strokeWidth="1.1" />
              </>
            ) : (
              <>
                <ellipse cx="31.5" cy="15.2" rx="6.2" ry="4.1" fill={player.color} stroke={player.darkColor} strokeWidth="1.3" />
                <circle cx="37.2" cy="15.4" r="3.3" fill={st.skin} stroke={st.skinShade} strokeWidth="1.1" />
              </>
            )}
          </g>

          {/* Right Arm & Hand */}
          <g className="char-arm-r">
            {isSlide ? (
              <>
                <ellipse cx="30" cy="53.5" rx="4.2" ry="7.2" fill={player.color} stroke={player.darkColor} strokeWidth="1.3" />
                <circle cx="31" cy="59.2" r="3.4" fill={st.skin} stroke={st.skinShade} strokeWidth="1.1" />
              </>
            ) : isClimb ? (
              <>
                <ellipse cx="42" cy="48.5" rx="7.6" ry="3.8" fill={player.color} stroke={player.darkColor} strokeWidth="1.3" />
                <circle cx="48.5" cy="48.5" r="3.5" fill={st.skin} stroke={st.skinShade} strokeWidth="1.1" />
              </>
            ) : (
              <>
                <ellipse cx="31.5" cy="48.8" rx="6.2" ry="4.1" fill={player.color} stroke={player.darkColor} strokeWidth="1.3" />
                <circle cx="37.2" cy="48.6" r="3.3" fill={st.skin} stroke={st.skinShade} strokeWidth="1.1" />
              </>
            )}
          </g>

          {/* Broad rounded shoulders / tunic */}
          <ellipse
            cx="30.5"
            cy="32"
            rx="10.2"
            ry="15.8"
            fill={player.color}
            stroke={player.darkColor}
            strokeWidth="1.8"
          />
          {/* Subtle woven collar / shoulder trim */}
          <path
            d="M27 20.5 C34 21, 36.5 26, 36.5 32 C36.5 38, 34 43, 27 43.5"
            fill="none"
            stroke={player.accentColor}
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.88"
          />

          {/* Tiny backpack shoulder straps */}
          <line x1="23.5" y1="24" x2="31" y2="23.5" stroke="#d8b97a" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          <line x1="23.5" y1="40" x2="31" y2="40.5" stroke="#d8b97a" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        </g>

        {/* Head (slightly forward so direction reads cleanly) */}
        <g>
          {/* Ears */}
          <circle cx="33" cy="21" r="2.7" fill={st.skin} stroke={st.skinShade} strokeWidth="1" />
          <circle cx="33" cy="43" r="2.7" fill={st.skin} stroke={st.skinShade} strokeWidth="1" />
          {/* Nose tip pointing forward (+X) */}
          <circle cx="44.2" cy="32" r="2.2" fill={st.skin} stroke={st.skinShade} strokeWidth="0.9" />
          {/* Main head sphere */}
          <circle
            cx="33.5"
            cy="32"
            r="10.8"
            fill={st.skin}
            stroke={st.skinShade}
            strokeWidth="1.4"
          />

          {/* Distinct top-down hairstyles & headwear per character */}
          {player.shape === 'diamond' && (
            /* Merah Delima: sleek dark hair + tied back bun (konde) with red-gold band */
            <g>
              <path
                d="M22.8 32 C22.8 25.4, 27.9 21.1, 34.8 21.2 C38.5 21.3, 41 24.1, 41.2 26.8 C38.6 25.4, 35.8 26.6, 35.8 32 C35.8 37.4, 38.6 38.6, 41.2 37.2 C41 39.9, 38.5 42.7, 34.8 42.8 C27.9 42.9, 22.8 38.6, 22.8 32 Z"
                fill={st.hair}
                stroke="#140d0a"
                strokeWidth="1.1"
              />
              {/* Tied bun */}
              <circle cx="22.8" cy="32" r="5" fill={st.hair} stroke="#140d0a" strokeWidth="1.1" />
              <path d="M25.8 27.8 Q27.8 32 25.8 36.2" fill="none" stroke="#f5d27a" strokeWidth="2.1" strokeLinecap="round" />
              {/* Gloss highlight */}
              <path d="M28 26.5 C31 24.6, 34.6 24.8, 37.5 26" fill="none" stroke="#ffffff" strokeWidth="1.3" opacity="0.22" strokeLinecap="round" />
            </g>
          )}

          {player.shape === 'triangle' && (
            /* Biru Samudra: explorer cap with forward brim & golden button */
            <g>
              {/* Forward-pointing cap brim */}
              <path
                d="M39.5 23.6 C46.8 25.4, 49.6 28.6, 49.6 32 C49.6 35.4, 46.8 38.6, 39.5 40.4 Z"
                fill={player.darkColor}
                stroke="#0c263b"
                strokeWidth="1.2"
              />
              {/* Cap dome */}
              <circle
                cx="32.6"
                cy="32"
                r="10.7"
                fill={player.color}
                stroke={player.darkColor}
                strokeWidth="1.5"
              />
              {/* Panel seam lines */}
              <path d="M32.6 21.6 L32.6 42.4 M22.4 32 L43 32" stroke={player.accentColor} strokeWidth="0.9" opacity="0.45" />
              {/* Top golden button */}
              <circle cx="32.6" cy="32" r="2.2" fill="#f3c65e" stroke="#6b4a07" strokeWidth="0.8" />
            </g>
          )}

          {player.shape === 'circle' && (
            /* Emas Kenari: adventurer dark hair + golden woven headband */
            <g>
              <path
                d="M22.8 32 C22.8 25.2, 28 21, 34.8 21.1 C39.5 21.2, 42.2 24.7, 42.4 27.6 C39 26.2, 36.6 27.6, 36.6 32 C36.6 36.4, 39 37.8, 42.4 36.4 C42.2 39.3, 39.5 42.8, 34.8 42.9 C28 43, 22.8 38.8, 22.8 32 Z"
                fill={st.hair}
                stroke="#140e0a"
                strokeWidth="1.1"
              />
              {/* Braided amber-gold headband */}
              <path
                d="M35.5 22.2 C38.5 27.5, 38.5 36.5, 35.5 41.8"
                fill="none"
                stroke="#f5c95d"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M22.5 29.8 L16.2 26.2 M22.5 34.2 L16.2 37.8"
                stroke="#d99b26"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>
          )}

          {player.shape === 'hexagon' && (
            /* Ungu Anggrek: sleek purple headscarf wrap with golden pin */
            <g>
              <path
                d="M22.2 32 C22.2 24.8, 27.8 20.6, 34.6 20.8 C38.6 20.9, 41.4 23.6, 41.8 26.2 C38.8 24.8, 36.4 26.4, 36.4 32 C36.4 37.6, 38.8 39.2, 41.8 37.8 C41.4 40.4, 38.6 43.1, 34.6 43.2 C27.8 43.4, 22.2 39.2, 22.2 32 Z"
                fill={player.color}
                stroke={player.darkColor}
                strokeWidth="1.4"
              />
              <path
                d="M24.8 26.5 C28.5 28.5, 31.8 28.5, 35.2 26.2"
                fill="none"
                stroke={player.accentColor}
                strokeWidth="1.4"
                opacity="0.7"
                strokeLinecap="round"
              />
              <circle cx="34.5" cy="24.5" r="2.2" fill="#f3c65e" stroke="#5e3e08" strokeWidth="0.8" />
            </g>
          )}
        </g>

        {/* Subtle motion lines behind heels during snake slide */}
        {isSlide && (
          <g stroke="#fff8e7" strokeWidth="1.8" strokeLinecap="round" opacity="0.72">
            <line x1="12" y1="26" x2="6" y2="26" />
            <line x1="13" y1="32" x2="4" y2="32" />
            <line x1="12" y1="38" x2="6" y2="38" />
          </g>
        )}
      </g>
    </svg>
  );
}

interface PlayerAvatarProps {
  player: Pick<Player, 'color' | 'accentColor' | 'darkColor' | 'shape'>;
  className?: string;
}

/**
 * Compact circular medallion framing the matching top-down character for HUD & modals.
 */
export function PlayerAvatar({ player, className = 'h-6 w-6' }: PlayerAvatarProps) {
  return (
    <span
      style={{
        backgroundColor: '#f6efe0',
        borderColor: player.color,
      }}
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 shadow-sm ${className}`}
    >
      <TopDownCharacter player={player} pose="idle" angle={-90} className="h-[115%] w-[115%]" />
    </span>
  );
}

/**
 * Kept for minimal icon badges if needed.
 */
export function TokenGlyph({ shape, className = 'w-3 h-3' }: { shape: TokenShape; className?: string }) {
  switch (shape) {
    case 'diamond':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 2.5 21 12l-9 9.5L3 12z" fill="currentColor" />
        </svg>
      );
    case 'triangle':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3.5 21 19.5H3z" fill="currentColor" />
        </svg>
      );
    case 'hexagon':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 2.5 20.5 7.25v9.5L12 21.5 3.5 16.75v-9.5z" fill="currentColor" />
        </svg>
      );
    case 'circle':
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 2.8 14.9 8.7l6.5.9-4.7 4.6 1.1 6.4L12 17.6 6.2 20.6l1.1-6.4-4.7-4.6 6.5-.9z" fill="currentColor" />
        </svg>
      );
  }
}
