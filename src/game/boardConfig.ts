import type { BoardPreset, BoardPresetId, GameMode, JumpLink, Player } from './types';

export const BOARD_SIZE = 10;
export const TOTAL_TILES = 100;
export const VIEWBOX_SIZE = 1000;
export const CELL_SIZE = VIEWBOX_SIZE / BOARD_SIZE;

/**
 * Convert a 1..100 boustrophedon tile number to 0-indexed (row, col)
 * where row 0 is the TOP row (91..100) and row 9 is the BOTTOM row (1..10).
 */
export function tileToRowCol(tile: number): { row: number; col: number } {
  const clamped = Math.max(1, Math.min(TOTAL_TILES, Math.round(tile)));
  const indexFromBottom = Math.floor((clamped - 1) / BOARD_SIZE); // 0..9
  const posInRow = (clamped - 1) % BOARD_SIZE; // 0..9
  const col = indexFromBottom % 2 === 0 ? posInRow : BOARD_SIZE - 1 - posInRow;
  const row = BOARD_SIZE - 1 - indexFromBottom;
  return { row, col };
}

/**
 * Return center (x, y) in 0..1000 SVG coordinate space for a given tile.
 */
export function tileToCenter(tile: number): { x: number; y: number } {
  const { row, col } = tileToRowCol(tile);
  return {
    x: col * CELL_SIZE + CELL_SIZE / 2,
    y: row * CELL_SIZE + CELL_SIZE / 2,
  };
}

/**
 * Compute natural forward heading angle (in degrees, 0 = right, -90 = up, 180 = left)
 * for a stationary character standing on `tile`, facing the next square on the path.
 */
export function tileFacingAngle(tile: number): number {
  if (tile >= TOTAL_TILES) return 90; // Facing players in celebration at Finish
  const from = tileToCenter(tile);
  const to = tileToCenter(tile + 1);
  return (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
}

/**
 * Generate smooth cubic Bezier / polyline points for a sinuous snake body
 * running from head (`from`) to tail (`to`) in 0..1000 coordinates.
 */
export function sampleSnakePoints(link: JumpLink, segments = 40): Array<{ x: number; y: number }> {
  const start = tileToCenter(link.from);
  const end = tileToCenter(link.to);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dist = Math.hypot(dx, dy) || 1;
  // Unit perpendicular vector
  const nx = -dy / dist;
  const ny = dx / dist;

  const bend = link.bend ?? 1;
  const waves = link.waves ?? 2.2;
  const amplitude = Math.min(64, Math.max(24, dist * 0.14)) * (bend >= 0 ? 1 : -1);

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    // Smoothly taper wave amplitude near head and tail
    const envelope = Math.sin(t * Math.PI);
    const wave = Math.sin(t * Math.PI * waves) * amplitude * (0.35 + 0.65 * envelope);
    const drift = Math.sin(t * Math.PI) * 14 * (bend >= 0 ? 1 : -1);
    pts.push({
      x: start.x + dx * t + nx * (wave + drift),
      y: start.y + dy * t + ny * (wave + drift),
    });
  }
  return pts;
}

/**
 * Generate an SVG smooth path string from sampled points.
 */
export function pointsToSvgPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
  }
  return d;
}

export const BOARD_PRESETS: Record<BoardPresetId, BoardPreset> = {
  klasik: {
    id: 'klasik',
    label: 'Klasik',
    subtitle: '8 tangga · 8 ular',
    links: [
      // Tangga bambu (from < to)
      { id: 'L1', from: 3, to: 22, kind: 'ladder' },
      { id: 'L2', from: 8, to: 30, kind: 'ladder' },
      { id: 'L3', from: 20, to: 41, kind: 'ladder' },
      { id: 'L4', from: 28, to: 84, kind: 'ladder' },
      { id: 'L5', from: 36, to: 57, kind: 'ladder' },
      { id: 'L6', from: 51, to: 67, kind: 'ladder' },
      { id: 'L7', from: 71, to: 92, kind: 'ladder' },
      { id: 'L8', from: 79, to: 99, kind: 'ladder' },

      // Ular kartun (from > to)
      { id: 'S1', from: 32, to: 10, kind: 'snake', bend: 1, waves: 2.3, palette: 'gold' },
      { id: 'S2', from: 38, to: 18, kind: 'snake', bend: -1, waves: 2.1, palette: 'pink' },
      { id: 'S3', from: 48, to: 26, kind: 'snake', bend: 1, waves: 2.4, palette: 'orange' },
      { id: 'S4', from: 62, to: 19, kind: 'snake', bend: -1, waves: 3.1, palette: 'pink' },
      { id: 'S5', from: 64, to: 44, kind: 'snake', bend: 1, waves: 2.0, palette: 'purple' },
      { id: 'S6', from: 87, to: 53, kind: 'snake', bend: -1, waves: 2.6, palette: 'purple' },
      { id: 'S7', from: 95, to: 75, kind: 'snake', bend: 1, waves: 2.2, palette: 'teal' },
      { id: 'S8', from: 98, to: 77, kind: 'snake', bend: -1, waves: 2.3, palette: 'lime' },
    ],
  },
  cepat: {
    id: 'cepat',
    label: 'Cepat',
    subtitle: '9 tangga · 5 ular',
    links: [
      // Tangga putih
      { id: 'CL1', from: 2, to: 23, kind: 'ladder' },
      { id: 'CL2', from: 7, to: 34, kind: 'ladder' },
      { id: 'CL3', from: 15, to: 37, kind: 'ladder' },
      { id: 'CL4', from: 25, to: 65, kind: 'ladder' },
      { id: 'CL5', from: 39, to: 60, kind: 'ladder' },
      { id: 'CL6', from: 46, to: 85, kind: 'ladder' },
      { id: 'CL7', from: 54, to: 74, kind: 'ladder' },
      { id: 'CL8', from: 68, to: 90, kind: 'ladder' },
      { id: 'CL9', from: 78, to: 98, kind: 'ladder' },

      // Ular kartun
      { id: 'CS1', from: 31, to: 11, kind: 'snake', bend: 1, waves: 2.1, palette: 'gold' },
      { id: 'CS2', from: 49, to: 29, kind: 'snake', bend: -1, waves: 2.2, palette: 'pink' },
      { id: 'CS3', from: 73, to: 42, kind: 'snake', bend: 1, waves: 2.6, palette: 'orange' },
      { id: 'CS4', from: 88, to: 57, kind: 'snake', bend: -1, waves: 2.5, palette: 'purple' },
      { id: 'CS5', from: 97, to: 76, kind: 'snake', bend: 1, waves: 2.1, palette: 'lime' },
    ],
  },
};

export const PLAYER_TEMPLATES: Omit<Player, 'position' | 'rolls' | 'laddersClimbed' | 'snakesHit' | 'sixesRolled' | 'isBot' | 'name'>[] = [
  {
    id: 0,
    color: '#c83e2b', // Merah Delima
    accentColor: '#f6d4cc',
    darkColor: '#7a2015',
    shape: 'diamond',
  },
  {
    id: 1,
    color: '#1d6fa5', // Biru Samudra
    accentColor: '#cfe6f7',
    darkColor: '#0e3f61',
    shape: 'triangle',
  },
  {
    id: 2,
    color: '#d49a1a', // Emas Kenari
    accentColor: '#faeac0',
    darkColor: '#7c5607',
    shape: 'circle',
  },
  {
    id: 3,
    color: '#73429c', // Ungu Anggrek
    accentColor: '#e4d6f0',
    darkColor: '#432061',
    shape: 'hexagon',
  },
];

export const DEFAULT_MODE_LABELS: Record<GameMode, { title: string; detail: string }> = {
  ai: { title: 'vs Komputer', detail: '1 Pemain · 1 Bot' },
  p2: { title: '2 Pemain', detail: 'Main bergantian' },
  p3: { title: '3 Pemain', detail: 'Main bergantian' },
  p4: { title: '4 Pemain', detail: 'Main bergantian' },
};

export function createPlayersForMode(mode: GameMode): Player[] {
  const configs: Array<{ name: string; isBot: boolean }> =
    mode === 'ai'
      ? [
          { name: 'Kamu', isBot: false },
          { name: 'Komputer', isBot: true },
        ]
      : mode === 'p2'
        ? [
            { name: 'Pemain 1', isBot: false },
            { name: 'Pemain 2', isBot: false },
          ]
        : mode === 'p3'
          ? [
              { name: 'Pemain 1', isBot: false },
              { name: 'Pemain 2', isBot: false },
              { name: 'Pemain 3', isBot: false },
            ]
          : [
              { name: 'Pemain 1', isBot: false },
              { name: 'Pemain 2', isBot: false },
              { name: 'Pemain 3', isBot: false },
              { name: 'Pemain 4', isBot: false },
            ];

  return configs.map((cfg, idx) => ({
    ...PLAYER_TEMPLATES[idx],
    name: cfg.name,
    isBot: cfg.isBot,
    position: 1,
    rolls: 0,
    laddersClimbed: 0,
    snakesHit: 0,
    sixesRolled: 0,
  }));
}

/**
 * Compute neat sub-cell offsets when multiple tokens share the same tile.
 */
export function getTokenClusterOffset(indexInTile: number, totalInTile: number): { dx: number; dy: number; scale: number } {
  if (totalInTile <= 1) return { dx: 0, dy: 0, scale: 1 };
  if (totalInTile === 2) {
    return indexInTile === 0
      ? { dx: -16, dy: -6, scale: 0.82 }
      : { dx: 16, dy: 6, scale: 0.82 };
  }
  if (totalInTile === 3) {
    const pts = [
      { dx: -16, dy: -12 },
      { dx: 16, dy: -12 },
      { dx: 0, dy: 14 },
    ];
    return { ...pts[indexInTile % 3], scale: 0.74 };
  }
  const pts = [
    { dx: -16, dy: -14 },
    { dx: 16, dy: -14 },
    { dx: -16, dy: 14 },
    { dx: 16, dy: 14 },
  ];
  return { ...pts[indexInTile % 4], scale: 0.7 };
}
