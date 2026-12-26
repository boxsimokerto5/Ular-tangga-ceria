import { useMemo } from 'react';
import {
  VIEWBOX_SIZE,
  pointsToSvgPath,
  sampleSnakePoints,
  tileToCenter,
} from '../game/boardConfig';
import type { JumpLink } from '../game/types';

interface BoardSvgOverlayProps {
  links: JumpLink[];
  activeLinkId: string | null;
  hoveredLinkId: string | null;
}

interface SnakeStyle {
  body: string;
  mark: string;
  outline: string;
  pattern: 'spots' | 'stripes';
  tongue: string;
}

const SNAKE_PALETTES: Record<NonNullable<JumpLink['palette']>, SnakeStyle> = {
  lime: {
    body: '#76c947',
    mark: '#3d8f29',
    outline: '#1a2e14',
    pattern: 'spots',
    tongue: '#e03131',
  },
  teal: {
    body: '#3cb371',
    mark: '#1f6fb2',
    outline: '#102933',
    pattern: 'stripes',
    tongue: '#e03131',
  },
  purple: {
    body: '#9b59b6',
    mark: '#5e2b7a',
    outline: '#241133',
    pattern: 'stripes',
    tongue: '#e03131',
  },
  pink: {
    body: '#f28bb2',
    mark: '#b83c73',
    outline: '#361322',
    pattern: 'spots',
    tongue: '#d92638',
  },
  orange: {
    body: '#f59c42',
    mark: '#ffd166',
    outline: '#38200d',
    pattern: 'spots',
    tongue: '#d92638',
  },
  gold: {
    body: '#ffd43b',
    mark: '#e67e22',
    outline: '#38260c',
    pattern: 'stripes',
    tongue: '#d92638',
  },
};

export function BoardSvgOverlay({
  links,
  activeLinkId,
  hoveredLinkId,
}: BoardSvgOverlayProps) {
  const ladders = useMemo(() => links.filter((l) => l.kind === 'ladder'), [links]);
  const snakes = useMemo(() => links.filter((l) => l.kind === 'snake'), [links]);

  const snakeGeometry = useMemo(() => {
    return snakes.map((link) => {
      const pts = sampleSnakePoints(link, 44);
      const pathD = pointsToSvgPath(pts);

      const leftSide: Array<{ x: number; y: number }> = [];
      const rightSide: Array<{ x: number; y: number }> = [];

      for (let i = 0; i < pts.length; i++) {
        const t = i / (pts.length - 1);
        const prev = pts[Math.max(0, i - 1)];
        const next = pts[Math.min(pts.length - 1, i + 1)];
        const tx = next.x - prev.x;
        const ty = next.y - prev.y;
        const len = Math.hypot(tx, ty) || 1;
        const nx = -ty / len;
        const ny = tx / len;

        // Playful plump cartoon snake body tapering smoothly to a rounded tail
        const halfWidth =
          i === 0
            ? 12.5
            : Math.max(2.6, 15.8 * Math.pow(1 - t, 0.7) + Math.sin(t * Math.PI) * 3.5);

        leftSide.push({ x: pts[i].x + nx * halfWidth, y: pts[i].y + ny * halfWidth });
        rightSide.push({ x: pts[i].x - nx * halfWidth, y: pts[i].y - ny * halfWidth });
      }

      const bodyPolygonD =
        `M ${leftSide[0].x.toFixed(1)} ${leftSide[0].y.toFixed(1)} ` +
        leftSide.slice(1).map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
        ' ' +
        rightSide
          .slice()
          .reverse()
          .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ') +
        ' Z';

      // Spots or playful stripes along the snake body
      const marks: Array<{
        x: number;
        y: number;
        angle: number;
        r: number;
        halfW: number;
        alt: number;
      }> = [];

      for (let i = 4; i < pts.length - 5; i += 4) {
        const t = i / (pts.length - 1);
        const prev = pts[i - 1];
        const next = pts[i + 1];
        const angle = (Math.atan2(next.y - prev.y, next.x - prev.x) * 180) / Math.PI;
        const halfW = Math.max(3, 14.5 * Math.pow(1 - t, 0.7) + Math.sin(t * Math.PI) * 3.0);
        marks.push({
          x: pts[i].x,
          y: pts[i].y,
          angle,
          r: Math.max(2.5, 6.2 * (1 - t * 0.65)),
          halfW,
          alt: (i / 4) % 2 === 0 ? 1 : -1,
        });
      }

      const head = pts[0];
      const neck = pts[2];
      const headAngle = (Math.atan2(head.y - neck.y, head.x - neck.x) * 180) / Math.PI;

      return {
        link,
        pathD,
        bodyPolygonD,
        marks,
        head,
        headAngle,
        palette: SNAKE_PALETTES[link.palette ?? 'lime'],
      };
    });
  }, [snakes]);

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
      className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <filter id="cartoon-shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="1.5" dy="3" stdDeviation="2.5" floodColor="#141414" floodOpacity="0.28" />
        </filter>
        <filter id="cartoon-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#ffffff" floodOpacity="0.92" />
        </filter>
      </defs>

      {/* Classic Crisp White Ladders */}
      <g>
        {ladders.map((link) => {
          const start = tileToCenter(link.from);
          const end = tileToCenter(link.to);
          const dx = end.x - start.x;
          const dy = end.y - start.y;
          const dist = Math.hypot(dx, dy) || 1;
          const ux = dx / dist;
          const uy = dy / dist;
          const nx = -uy;
          const ny = ux;
          const railOffset = 20;

          const s1 = { x: start.x + nx * railOffset, y: start.y + ny * railOffset };
          const e1 = { x: end.x + nx * railOffset, y: end.y + ny * railOffset };
          const s2 = { x: start.x - nx * railOffset, y: start.y - ny * railOffset };
          const e2 = { x: end.x - nx * railOffset, y: end.y - ny * railOffset };

          const rungCount = Math.max(3, Math.floor(dist / 42));
          const isHighlighted = activeLinkId === link.id || hoveredLinkId === link.id;

          return (
            <g
              key={link.id}
              filter={isHighlighted ? 'url(#cartoon-glow)' : 'url(#cartoon-shadow)'}
              opacity={hoveredLinkId && !isHighlighted ? 0.52 : 0.98}
              style={{ transition: 'opacity 180ms ease' }}
            >
              {/* Crisp dark outline behind rungs */}
              {Array.from({ length: rungCount }).map((_, idx) => {
                const t = (idx + 0.5) / rungCount;
                const rx1 = s1.x + (e1.x - s1.x) * t;
                const ry1 = s1.y + (e1.y - s1.y) * t;
                const rx2 = s2.x + (e2.x - s2.x) * t;
                const ry2 = s2.y + (e2.y - s2.y) * t;
                return (
                  <g key={idx}>
                    <line
                      x1={rx1}
                      y1={ry1}
                      x2={rx2}
                      y2={ry2}
                      stroke="#2a2d34"
                      strokeWidth="11.5"
                      strokeLinecap="butt"
                    />
                    <line
                      x1={rx1}
                      y1={ry1}
                      x2={rx2}
                      y2={ry2}
                      stroke="#ffffff"
                      strokeWidth="7.5"
                      strokeLinecap="butt"
                    />
                  </g>
                );
              })}

              {/* Crisp dark outline behind white rails */}
              <line x1={s1.x} y1={s1.y} x2={e1.x} y2={e1.y} stroke="#2a2d34" strokeWidth="14" strokeLinecap="square" />
              <line x1={s2.x} y1={s2.y} x2={e2.x} y2={e2.y} stroke="#2a2d34" strokeWidth="14" strokeLinecap="square" />

              {/* Pure flat white ladder rails */}
              <line x1={s1.x} y1={s1.y} x2={e1.x} y2={e1.y} stroke="#ffffff" strokeWidth="9.5" strokeLinecap="square" />
              <line x1={s2.x} y1={s2.y} x2={e2.x} y2={e2.y} stroke="#ffffff" strokeWidth="9.5" strokeLinecap="square" />
            </g>
          );
        })}
      </g>

      {/* Funny Cartoon Snakes */}
      <g>
        {snakeGeometry.map(({ link, bodyPolygonD, marks, head, headAngle, palette }) => {
          const isHighlighted = activeLinkId === link.id || hoveredLinkId === link.id;
          return (
            <g
              key={link.id}
              filter={isHighlighted ? 'url(#cartoon-glow)' : 'url(#cartoon-shadow)'}
              opacity={hoveredLinkId && !isHighlighted ? 0.54 : 1}
              style={{ transition: 'opacity 180ms ease' }}
            >
              {/* Tapered cartoon body with crisp dark outline */}
              <path
                d={bodyPolygonD}
                fill={palette.body}
                stroke={palette.outline}
                strokeWidth="3.4"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* Playful stripes or polka-dot spots */}
              {marks.map((mk, i) => (
                <g
                  key={i}
                  transform={`translate(${mk.x.toFixed(1)}, ${mk.y.toFixed(1)}) rotate(${mk.angle.toFixed(1)})`}
                >
                  {palette.pattern === 'stripes' ? (
                    <rect
                      x={-mk.r * 0.72}
                      y={-mk.halfW + 1.5}
                      width={mk.r * 1.44}
                      height={Math.max(2, (mk.halfW - 1.5) * 2)}
                      rx={3}
                      fill={palette.mark}
                      opacity="0.88"
                    />
                  ) : (
                    <>
                      <circle
                        cx={0}
                        cy={mk.alt * mk.halfW * 0.25}
                        r={mk.r}
                        fill={palette.mark}
                        stroke={palette.outline}
                        strokeWidth="1.2"
                        opacity="0.92"
                      />
                      <circle
                        cx={mk.r * 0.9}
                        cy={-mk.alt * mk.halfW * 0.42}
                        r={mk.r * 0.45}
                        fill={palette.mark}
                        opacity="0.8"
                      />
                    </>
                  )}
                </g>
              ))}

              {/* Funny Cartoon Snake Head with Oversized Googly Eyes */}
              <g transform={`translate(${head.x.toFixed(1)}, ${head.y.toFixed(1)}) rotate(${headAngle.toFixed(1)})`}>
                {/* Silly forked tongue */}
                <path
                  d="M 18 0 L 29 0 M 29 0 L 35 -5 M 29 0 L 35 5"
                  fill="none"
                  stroke={palette.tongue}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Cute bulbous cartoon head */}
                <ellipse
                  cx="5"
                  cy="0"
                  rx="19"
                  ry="16.5"
                  fill={palette.body}
                  stroke={palette.outline}
                  strokeWidth="3.4"
                />
                {/* Happy/silly open smile */}
                <path
                  d="M 12 -6.5 Q 19 0 12 6.5"
                  fill="none"
                  stroke={palette.outline}
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
                {/* Tiny nostrils */}
                <circle cx="15.5" cy="-2.8" r="1.3" fill={palette.outline} />
                <circle cx="15.5" cy="2.8" r="1.3" fill={palette.outline} />
                {/* Big round goofy white eyes popping slightly outward */}
                <circle cx="2.5" cy="-12" r="8.2" fill="#ffffff" stroke={palette.outline} strokeWidth="2.8" />
                <circle cx="5.2" cy="-10.8" r="3.4" fill="#171717" />
                <circle cx="6.2" cy="-12" r="1.2" fill="#ffffff" />

                <circle cx="2.5" cy="12" r="8.2" fill="#ffffff" stroke={palette.outline} strokeWidth="2.8" />
                <circle cx="5.2" cy="10.8" r="3.4" fill="#171717" />
                <circle cx="6.2" cy="9.6" r="1.2" fill="#ffffff" />
              </g>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
