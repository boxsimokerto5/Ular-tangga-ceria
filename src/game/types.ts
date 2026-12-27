export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type GameMode = 'ai' | 'p2' | 'p3' | 'p4';

export type BoardPresetId = 'klasik' | 'cepat';

export type TokenShape = 'diamond' | 'triangle' | 'circle' | 'hexagon';

export interface Player {
  id: number;
  name: string;
  isBot: boolean;
  color: string;
  accentColor: string;
  darkColor: string;
  shape: TokenShape;
  position: number;
  rolls: number;
  laddersClimbed: number;
  snakesHit: number;
  sixesRolled: number;
}

export interface JumpLink {
  id: string;
  from: number;
  to: number;
  kind: 'ladder' | 'snake';
  /** Normalized curve bend factor for snakes (-1..1) */
  bend?: number;
  /** Number of sinuous waves for snakes */
  waves?: number;
  /** Color variant for playful cartoon snake variety */
  palette?: 'lime' | 'teal' | 'purple' | 'pink' | 'orange' | 'gold';
}

export interface GameRules {
  bonusOnSix: boolean;
  exactFinish: boolean;
}

export interface BoardPreset {
  id: BoardPresetId;
  label: string;
  subtitle: string;
  links: JumpLink[];
}

export interface GameLogEntry {
  id: number;
  playerName: string;
  playerColor: string;
  text: string;
  kind: 'move' | 'ladder' | 'snake' | 'six' | 'bounce' | 'win';
}

export type CharacterPose = 'idle' | 'walk' | 'climb' | 'slide';

export interface VisualTokenPosition {
  x: number; // 0..1000 board coordinate space
  y: number; // 0..1000 board coordinate space
  scale: number;
  lift: number; // vertical lift px for hop arc
  angle: number; // facing angle in degrees (0 = right, -90 = up, 180 = left, 90 = down)
  pose: CharacterPose;
}

export interface SavedStats {
  gamesPlayed: number;
  gamesWonByHuman: number;
  bestTurns: number | null;
  totalLadders: number;
  totalSnakes: number;
  muted: boolean;
  musicEnabled: boolean;
  volume: number;
}
