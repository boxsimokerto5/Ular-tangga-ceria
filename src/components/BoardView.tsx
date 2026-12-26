import { useMemo, useState } from 'react';
import {
  BOARD_SIZE,
  TOTAL_TILES,
  VIEWBOX_SIZE,
  getTokenClusterOffset,
  tileFacingAngle,
  tileToCenter,
} from '../game/boardConfig';
import type { JumpLink, Player, VisualTokenPosition } from '../game/types';
import { BoardSvgOverlay } from './BoardSvgOverlay';
import { TopDownCharacter } from './TokenMark';

interface BoardViewProps {
  links: JumpLink[];
  players: Player[];
  activePlayerIndex: number;
  visualPositions: Record<number, VisualTokenPosition>;
  activeLinkId: string | null;
  highlightedTile: number | null;
  shakeBoard: boolean;
  floatEvent: { id: number; text: string; tile: number; kind: 'ladder' | 'snake' | 'six' | 'bounce' } | null;
}

/**
 * Classic rainbow checkerboard palette inspired by nostalgic children's board games.
 * Adjacent tiles never share the same hue.
 */
const RAINBOW_TILES: Array<{ bg: string; text: string }> = [
  { bg: '#f8e14b', text: '#1b1710' }, // Yellow
  { bg: '#7b53a2', text: '#ffffff' }, // Purple
  { bg: '#4aad5c', text: '#102014' }, // Leaf Green
  { bg: '#32a4de', text: '#ffffff' }, // Sky Blue
  { bg: '#c85592', text: '#ffffff' }, // Berry Pink
  { bg: '#ee9a32', text: '#ffffff' }, // Warm Orange
  { bg: '#dc3532', text: '#ffffff' }, // Bright Red
];

function getTilePalette(row: number, col: number): { bg: string; text: string } {
  const index = (row * 2 + col) % RAINBOW_TILES.length;
  return RAINBOW_TILES[index];
}

export function BoardView({
  links,
  players,
  activePlayerIndex,
  visualPositions,
  activeLinkId,
  highlightedTile,
  shakeBoard,
  floatEvent,
}: BoardViewProps) {
  const [hoveredLinkId, setHoveredLinkId] = useState<string | null>(null);

  const linkByAnyTile = useMemo(() => {
    const map = new Map<number, JumpLink>();
    for (const link of links) {
      map.set(link.from, link);
      map.set(link.to, link);
    }
    return map;
  }, [links]);

  const cells = useMemo(() => {
    const list: Array<{ tile: number; row: number; col: number }> = [];
    for (let row = 0; row < BOARD_SIZE; row++) {
      const indexFromBottom = BOARD_SIZE - 1 - row;
      for (let col = 0; col < BOARD_SIZE; col++) {
        const posInRow = indexFromBottom % 2 === 0 ? col : BOARD_SIZE - 1 - col;
        const tile = indexFromBottom * BOARD_SIZE + posInRow + 1;
        list.push({ tile, row, col });
      }
    }
    return list;
  }, []);

  const clusterOffsetByPlayer = useMemo(() => {
    const groups = new Map<number, number[]>();
    for (const p of players) {
      const arr = groups.get(p.position) ?? [];
      arr.push(p.id);
      groups.set(p.position, arr);
    }
    const result: Record<number, { dx: number; dy: number; scale: number }> = {};
    groups.forEach((ids) => {
      ids.forEach((id, idx) => {
        result[id] = getTokenClusterOffset(idx, ids.length);
      });
    });
    return result;
  }, [players]);

  const hoveredLink = useMemo(
    () => (hoveredLinkId ? links.find((l) => l.id === hoveredLinkId) ?? null : null),
    [hoveredLinkId, links]
  );

  const floatCoords = useMemo(() => {
    if (!floatEvent) return null;
    const c = tileToCenter(floatEvent.tile);
    return {
      leftPct: `${(c.x / VIEWBOX_SIZE) * 100}%`,
      topPct: `${Math.max(8, (c.y / VIEWBOX_SIZE) * 100 - 4)}%`,
    };
  }, [floatEvent]);

  return (
    <div
      className={`relative mx-auto w-full max-w-[min(calc(100vh-4.6rem),840px)] select-none ${
        shakeBoard ? 'animate-board-shake' : ''
      }`}
    >
      {/* Slim warm golden-wood frame matching the cheerful meadow theme */}
      <div className="relative rounded-2xl bg-gradient-to-b from-[#d8a352] via-[#c68f3c] to-[#a97228] p-1.5 sm:p-2 shadow-[0_14px_34px_rgba(32,58,72,0.28)] ring-2 ring-[#8a5b1e]/75">
        <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#1d1d1d] ring-1 ring-[#6f4816]/70">
          {/* 10x10 Colorful Rainbow Grid */}
          <div className="grid h-full w-full grid-cols-10 grid-rows-10">
            {cells.map(({ tile, row, col }) => {
              const palette = getTilePalette(row, col);
              const isFinish = tile === TOTAL_TILES;
              const isStart = tile === 1;
              const isHighlighted = highlightedTile === tile;
              const isHoveredTarget = hoveredLink?.to === tile;
              const isHoveredSource = hoveredLink?.from === tile;

              return (
                <div
                  key={tile}
                  onMouseEnter={() => {
                    const l = linkByAnyTile.get(tile);
                    setHoveredLinkId(l ? l.id : null);
                  }}
                  onMouseLeave={() => setHoveredLinkId(null)}
                  style={{
                    backgroundColor: isFinish ? '#2fa8df' : palette.bg,
                    color: isFinish ? '#ffffff' : palette.text,
                  }}
                  className="relative flex items-center justify-center border border-[#1d1b18]/65 transition-transform duration-150"
                >
                  {/* Active or hovered square outline */}
                  {(isHighlighted || isHoveredTarget || isHoveredSource) && (
                    <span
                      className={`pointer-events-none absolute inset-[2px] z-[5] rounded-[2px] ring-[3px] ${
                        isHoveredTarget
                          ? hoveredLink?.kind === 'ladder'
                            ? 'ring-white bg-white/20'
                            : 'ring-[#1b1b1b] bg-black/15'
                          : isHoveredSource
                            ? 'ring-white bg-white/15'
                            : 'ring-white/95 bg-white/12'
                      }`}
                    />
                  )}

                  {/* Crisp bold centered tile number */}
                  <span
                    className={`relative z-[2] font-sans font-bold leading-none tabular-nums ${
                      isFinish
                        ? 'text-[clamp(10px,1.8vw,22px)] drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]'
                        : 'text-[clamp(11px,2vw,24px)]'
                    }`}
                  >
                    {tile}
                  </span>

                  {/* Subtle corner star on Finish 100 */}
                  {isFinish && (
                    <span className="pointer-events-none absolute top-0.5 right-1 text-[clamp(7px,0.9vw,11px)] text-[#ffe359]">
                      ★
                    </span>
                  )}

                  {/* Quiet start badge inside bottom corner of tile 1 */}
                  {isStart && (
                    <span className="pointer-events-none absolute bottom-[2px] left-1/2 -translate-x-1/2 whitespace-nowrap text-[clamp(5px,0.65vw,8px)] font-bold tracking-wider uppercase opacity-80">
                      Mulai
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Crisp White Ladders & Funny Cartoon Snakes Overlay */}
          <BoardSvgOverlay
            links={links}
            activeLinkId={activeLinkId}
            hoveredLinkId={hoveredLinkId}
          />

          {/* Top-Down Walking Characters Layer */}
          <div className="pointer-events-none absolute inset-0 z-20">
            {players.map((player, idx) => {
              const vis = visualPositions[player.id];
              const base = vis ?? tileToCenter(player.position);
              const isMoving = Boolean(vis);
              const offset = isMoving
                ? { dx: 0, dy: 0, scale: vis.scale }
                : clusterOffsetByPlayer[player.id] ?? { dx: 0, dy: 0, scale: 1 };

              const leftPct = ((base.x + offset.dx) / VIEWBOX_SIZE) * 100;
              const topPct = ((base.y + offset.dy) / VIEWBOX_SIZE) * 100;
              const isCurrent = idx === activePlayerIndex;
              const liftPx = vis?.lift ?? 0;
              const facingAngle = vis ? vis.angle : tileFacingAngle(player.position);
              const pose = vis ? vis.pose : 'idle';

              return (
                <div
                  key={player.id}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    transform: `translate(-50%, calc(-50% - ${liftPx}px)) scale(${offset.scale})`,
                    transition: isMoving
                      ? 'left 92ms linear, top 92ms linear, transform 95ms ease-out'
                      : 'left 220ms cubic-bezier(0.16, 1, 0.3, 1), top 220ms cubic-bezier(0.16, 1, 0.3, 1), transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
                    zIndex: isCurrent ? 30 : 20 + idx,
                  }}
                  className="absolute flex h-[9.2%] w-[9.2%] min-h-[26px] min-w-[26px] max-h-[58px] max-w-[58px] items-center justify-center"
                >
                  {/* Active turn ring glowing crisp white & player color */}
                  {isCurrent && (
                    <span
                      style={{ borderColor: '#ffffff', boxShadow: `0 0 0 2px ${player.color}` }}
                      className="animate-token-ring pointer-events-none absolute inset-[5%] rounded-full border-2"
                    />
                  )}
                  {/* High-contrast white halo backing so top-down character stands out cleanly on rainbow tiles */}
                  {!isMoving && (
                    <span
                      style={{ borderColor: player.color }}
                      className="pointer-events-none absolute inset-[11%] rounded-full border-2 bg-white/80 shadow-sm"
                    />
                  )}
                  {/* Ground contact shadow */}
                  <span
                    className="pointer-events-none absolute bottom-[12%] h-[42%] w-[58%] rounded-full bg-black/32 blur-[2.5px]"
                    style={{
                      transform: `scale(${Math.max(0.65, 1 - liftPx / 48)})`,
                      opacity: Math.max(0.16, 0.34 - liftPx / 90),
                    }}
                  />
                  {/* Top-Down Walking Character */}
                  <div
                    className="relative h-full w-full drop-shadow-[0_2px_3px_rgba(0,0,0,0.34)]"
                    title={`${player.name} — Kotak ${player.position}`}
                  >
                    <TopDownCharacter player={player} pose={pose} angle={facingAngle} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Floating Event Toast */}
          {floatEvent && floatCoords && (
            <div
              key={floatEvent.id}
              style={{ left: floatCoords.leftPct, top: floatCoords.topPct }}
              className={`animate-float-badge pointer-events-none absolute z-40 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-bold shadow-lg ${
                floatEvent.kind === 'ladder'
                  ? 'bg-[#196543] text-[#fef3d0] ring-1 ring-white/75'
                  : floatEvent.kind === 'snake'
                    ? 'bg-[#c92a2a] text-white ring-1 ring-white/75'
                    : floatEvent.kind === 'six'
                      ? 'bg-[#d99316] text-white ring-1 ring-white/75'
                      : 'bg-[#212529] text-white ring-1 ring-white/60'
              }`}
            >
              {floatEvent.text}
            </div>
          )}

          {/* Hover preview badge */}
          {hoveredLink && (
            <div className="pointer-events-none absolute bottom-2 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#1c1f24]/92 px-2.5 py-1 text-xs font-medium text-white shadow-md ring-1 ring-white/30">
              {hoveredLink.kind === 'ladder' ? 'Tangga' : 'Ular'}{' '}
              <span className="font-mono font-semibold tabular-nums text-[#ffe066]">
                {hoveredLink.from} → {hoveredLink.to}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
