import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Home, Music, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { BoardView } from './components/BoardView';
import { CheerfulBackdrop } from './components/CheerfulBackdrop';
import { DiceWidget } from './components/DiceWidget';
import { PauseModal, VictoryModal } from './components/Modals';
import { TitleScreen } from './components/TitleScreen';
import { PlayerAvatar } from './components/TokenMark';
import { VolumeSlider } from './components/VolumeControl';
import { DEFAULT_VOLUME, sound } from './game/audio';
import {
  BOARD_PRESETS,
  TOTAL_TILES,
  createPlayersForMode,
  sampleSnakePoints,
  tileFacingAngle,
  tileToCenter,
} from './game/boardConfig';
import type {
  BoardPresetId,
  GameLogEntry,
  GameMode,
  GameRules,
  GameState,
  JumpLink,
  Player,
  SavedStats,
  VisualTokenPosition,
} from './game/types';

const STORAGE_KEY = 'ular_tangga_stats_v1';

const DEFAULT_STATS: SavedStats = {
  gamesPlayed: 0,
  gamesWonByHuman: 0,
  bestTurns: null,
  totalLadders: 0,
  totalSnakes: 0,
  muted: false,
  musicEnabled: true,
  volume: DEFAULT_VOLUME,
};

function loadStats(): SavedStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<SavedStats>;
    const rawVolume = typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
      ? Math.min(1, Math.max(0, parsed.volume))
      : DEFAULT_VOLUME;
    return {
      gamesPlayed: Number(parsed.gamesPlayed) || 0,
      gamesWonByHuman: Number(parsed.gamesWonByHuman) || 0,
      bestTurns: typeof parsed.bestTurns === 'number' ? parsed.bestTurns : null,
      totalLadders: Number(parsed.totalLadders) || 0,
      totalSnakes: Number(parsed.totalSnakes) || 0,
      muted: Boolean(parsed.muted),
      musicEnabled: parsed.musicEnabled === undefined ? true : Boolean(parsed.musicEnabled),
      volume: rawVolume,
    };
  } catch {
    return DEFAULT_STATS;
  }
}

function saveStats(stats: SavedStats) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function unwrapAngle(prev: number, next: number): number {
  let delta = ((next - prev + 540) % 360) - 180;
  if (delta < -180) delta += 360;
  return prev + delta;
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('ai');
  const [preset, setPreset] = useState<BoardPresetId>('klasik');
  const [rules, setRules] = useState<GameRules>({
    bonusOnSix: true,
    exactFinish: true,
  });

  const [stats, setStats] = useState<SavedStats>(() => {
    const loaded = loadStats();
    sound.setVolume(loaded.volume);
    sound.setMuted(loaded.muted);
    sound.setMusicEnabled(loaded.musicEnabled);
    return loaded;
  });

  const [players, setPlayers] = useState<Player[]>(() => createPlayersForMode('ai'));
  const [activePlayerIndex, setActivePlayerIndex] = useState(0);
  const [diceValue, setDiceValue] = useState(1);
  const [isRolling, setIsRolling] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [visualPositions, setVisualPositions] = useState<Record<number, VisualTokenPosition>>({});
  const [activeLinkId, setActiveLinkId] = useState<string | null>(null);
  const [highlightedTile, setHighlightedTile] = useState<number | null>(null);
  const [shakeBoard, setShakeBoard] = useState(false);
  const [floatEvent, setFloatEvent] = useState<{
    id: number;
    text: string;
    tile: number;
    kind: 'ladder' | 'snake' | 'six' | 'bounce';
  } | null>(null);
  const [logs, setLogs] = useState<GameLogEntry[]>([]);
  const [winner, setWinner] = useState<Player | null>(null);
  const [statusMessage, setStatusMessage] = useState('Giliranmu — lempar dadu!');

  const runIdRef = useRef(0);
  const logIdRef = useRef(1);
  const floatIdRef = useRef(1);
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const currentBoard = BOARD_PRESETS[preset];
  const linkMap = useMemo(() => {
    const map = new Map<number, JumpLink>();
    for (const l of currentBoard.links) {
      map.set(l.from, l);
    }
    return map;
  }, [currentBoard]);

  const activePlayer = players[activePlayerIndex] ?? players[0];

  const pushLog = useCallback(
    (player: Player, text: string, kind: GameLogEntry['kind']) => {
      const entry: GameLogEntry = {
        id: logIdRef.current++,
        playerName: player.name,
        playerColor: player.color,
        text,
        kind,
      };
      setLogs((prev) => [entry, ...prev].slice(0, 6));
    },
    []
  );

  const showFloat = useCallback(
    (tile: number, text: string, kind: 'ladder' | 'snake' | 'six' | 'bounce') => {
      const id = floatIdRef.current++;
      setFloatEvent({ id, text, tile, kind });
      setTimeout(() => {
        setFloatEvent((prev) => (prev && prev.id === id ? null : prev));
      }, 1300);
    },
    []
  );

  const toggleMute = useCallback(() => {
    setStats((prev) => {
      const nextMuted = !(prev.muted || prev.volume === 0);
      const nextVolume = !nextMuted && prev.volume === 0 ? DEFAULT_VOLUME : prev.volume;
      const next = { ...prev, muted: nextMuted, volume: nextVolume };
      sound.setVolume(next.volume);
      sound.setMuted(next.muted);
      if (!next.muted && next.musicEnabled) {
        sound.startMusic();
      }
      saveStats(next);
      return next;
    });
  }, []);

  const handleVolumeChange = useCallback((rawVolume: number) => {
    const clamped = Math.min(1, Math.max(0, rawVolume));
    setStats((prev) => {
      const next: SavedStats = {
        ...prev,
        volume: clamped,
        muted: clamped === 0 ? true : false,
      };
      sound.setVolume(next.volume);
      sound.setMuted(next.muted);
      if (!next.muted && next.musicEnabled) {
        sound.startMusic();
      }
      saveStats(next);
      return next;
    });
  }, []);

  const handleVolumePreview = useCallback(() => {
    sound.playVolumePreview();
  }, []);

  const toggleMusic = useCallback(() => {
    setStats((prev) => {
      const nextMusic = !prev.musicEnabled;
      const nextVolume = nextMusic && prev.volume === 0 ? DEFAULT_VOLUME : prev.volume;
      const next: SavedStats = {
        ...prev,
        musicEnabled: nextMusic,
        muted: nextMusic ? false : prev.muted,
        volume: nextVolume,
      };
      sound.setVolume(next.volume);
      sound.setMuted(next.muted);
      sound.setMusicEnabled(next.musicEnabled);
      if (next.musicEnabled) {
        sound.startMusic();
      }
      saveStats(next);
      return next;
    });
  }, []);

  // Softly duck background music when paused, and clean up on unmount
  useEffect(() => {
    sound.setMusicPaused(gameState === 'PAUSED');
  }, [gameState]);

  useEffect(() => {
    return () => {
      sound.stopMusic();
    };
  }, []);

  // Unlock & begin cheerful music on the very first user click if enabled
  useEffect(() => {
    const handleFirstGesture = () => {
      if (sound.isMusicEnabled() && !sound.isMuted()) {
        sound.startMusic();
      }
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    return () => window.removeEventListener('pointerdown', handleFirstGesture);
  }, []);

  const resetMatchState = useCallback((nextMode: GameMode) => {
    runIdRef.current += 1;
    const freshPlayers = createPlayersForMode(nextMode);
    setPlayers(freshPlayers);
    setActivePlayerIndex(0);
    setDiceValue(1);
    setIsRolling(false);
    setIsAnimating(false);
    setVisualPositions({});
    setActiveLinkId(null);
    setHighlightedTile(null);
    setShakeBoard(false);
    setFloatEvent(null);
    setLogs([]);
    setWinner(null);
    setStatusMessage(`Giliran ${freshPlayers[0].name} — lempar dadu`);
  }, []);

  const startNewGame = useCallback(() => {
    if (sound.isMusicEnabled() && !sound.isMuted()) {
      sound.startMusic();
    }
    resetMatchState(mode);
    setGameState('PLAYING');
  }, [mode, resetMatchState]);

  const returnToMenu = useCallback(() => {
    runIdRef.current += 1;
    setIsRolling(false);
    setIsAnimating(false);
    setVisualPositions({});
    setActiveLinkId(null);
    setHighlightedTile(null);
    setGameState('TITLE_MENU');
  }, []);

  /**
   * Animate a top-down character walking tile-by-tile, automatically facing the travel direction.
   */
  const animateHops = useCallback(
    async (
      runId: number,
      playerId: number,
      startTile: number,
      pathTiles: number[],
      isBounce = false
    ) => {
      let prevCenter = tileToCenter(startTile);
      let prevAngle = tileFacingAngle(startTile);

      for (let i = 0; i < pathTiles.length; i++) {
        if (runId !== runIdRef.current) return false;
        const targetTile = pathTiles[i];
        const center = tileToCenter(targetTile);
        const dx = center.x - prevCenter.x;
        const dy = center.y - prevCenter.y;
        const rawHeading =
          Math.hypot(dx, dy) > 1 ? (Math.atan2(dy, dx) * 180) / Math.PI : prevAngle;
        const heading = unwrapAngle(prevAngle, rawHeading);

        setHighlightedTile(targetTile);
        setVisualPositions((prev) => ({
          ...prev,
          [playerId]: {
            x: center.x,
            y: center.y,
            scale: 1.12,
            lift: 6,
            angle: heading,
            pose: 'walk',
          },
        }));
        if (isBounce && i === 0) sound.playBounce();
        else sound.playStepHop(i);

        await delay(105);
        if (runId !== runIdRef.current) return false;

        setVisualPositions((prev) => ({
          ...prev,
          [playerId]: {
            x: center.x,
            y: center.y,
            scale: 1.04,
            lift: 1,
            angle: heading,
            pose: 'walk',
          },
        }));

        await delay(95);
        prevCenter = center;
        prevAngle = heading;
      }
      return runId === runIdRef.current;
    },
    []
  );

  /**
   * Animate a top-down character climbing a bamboo ladder or sliding down a sinuous snake curve.
   */
  const animateJumpLink = useCallback(
    async (runId: number, playerId: number, link: JumpLink) => {
      setActiveLinkId(link.id);
      if (link.kind === 'ladder') {
        sound.playLadderClimb();
        showFloat(link.from, `Naik ke ${link.to}!`, 'ladder');
        const start = tileToCenter(link.from);
        const end = tileToCenter(link.to);
        const climbAngle = (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI;
        const steps = 18;
        for (let i = 0; i <= steps; i++) {
          if (runId !== runIdRef.current) return false;
          const t = i / steps;
          const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          setVisualPositions((prev) => ({
            ...prev,
            [playerId]: {
              x: start.x + (end.x - start.x) * eased,
              y: start.y + (end.y - start.y) * eased,
              scale: 1.15,
              lift: Math.sin(t * Math.PI) * 12,
              angle: climbAngle,
              pose: 'climb',
            },
          }));
          await delay(38);
        }
      } else {
        sound.playSnakeSlide();
        setShakeBoard(true);
        setTimeout(() => setShakeBoard(false), 360);
        showFloat(link.from, `Turun ke ${link.to}!`, 'snake');
        const curve = sampleSnakePoints(link, 26);
        let prevSlideAngle = 90;
        for (let i = 0; i < curve.length; i++) {
          if (runId !== runIdRef.current) return false;
          const pt = curve[i];
          const prevPt = curve[Math.max(0, i - 1)];
          const nextPt = curve[Math.min(curve.length - 1, i + 1)];
          const rawSlideAngle =
            (Math.atan2(nextPt.y - prevPt.y, nextPt.x - prevPt.x) * 180) / Math.PI;
          const slideAngle = i === 0 ? rawSlideAngle : unwrapAngle(prevSlideAngle, rawSlideAngle);
          prevSlideAngle = slideAngle;
          setVisualPositions((prev) => ({
            ...prev,
            [playerId]: {
              x: pt.x,
              y: pt.y,
              scale: 1.08,
              lift: 5,
              angle: slideAngle,
              pose: 'slide',
            },
          }));
          await delay(32);
        }
      }
      setActiveLinkId(null);
      return runId === runIdRef.current;
    },
    [showFloat]
  );

  const performRoll = useCallback(async () => {
    if (gameStateRef.current !== 'PLAYING' || isRolling || isAnimating || winner) return;
    const player = players[activePlayerIndex];
    if (!player) return;

    const runId = runIdRef.current;
    setIsRolling(true);
    setStatusMessage(`${player.name} melempar dadu...`);

    // Dice tumble ticks
    const tumbleSteps = 8;
    let rolled = 1;
    for (let i = 0; i < tumbleSteps; i++) {
      if (runId !== runIdRef.current) return;
      rolled = Math.floor(Math.random() * 6) + 1;
      setDiceValue(rolled);
      sound.playDiceTick();
      await delay(55 + i * 10);
    }

    if (runId !== runIdRef.current) return;
    sound.playDiceLand();
    setIsRolling(false);
    setIsAnimating(true);

    const startPos = player.position;
    let finalPos = startPos + rolled;
    const forwardTiles: number[] = [];
    const bounceTiles: number[] = [];
    let bounced = false;

    if (finalPos > TOTAL_TILES) {
      if (rules.exactFinish) {
        bounced = true;
        const overshoot = finalPos - TOTAL_TILES;
        for (let t = startPos + 1; t <= TOTAL_TILES; t++) forwardTiles.push(t);
        for (let t = TOTAL_TILES - 1; t >= TOTAL_TILES - overshoot; t--) bounceTiles.push(t);
        finalPos = TOTAL_TILES - overshoot;
      } else {
        for (let t = startPos + 1; t <= TOTAL_TILES; t++) forwardTiles.push(t);
        finalPos = TOTAL_TILES;
      }
    } else {
      for (let t = startPos + 1; t <= finalPos; t++) forwardTiles.push(t);
    }

    // Update roll count immediately
    let updatedLadders = player.laddersClimbed;
    let updatedSnakes = player.snakesHit;
    const updatedRolls = player.rolls + 1;
    const updatedSixes = player.sixesRolled + (rolled === 6 ? 1 : 0);

    // Step 1: Forward walk
    setStatusMessage(`${player.name} dapat ${rolled} — berjalan...`);
    const okForward = await animateHops(runId, player.id, startPos, forwardTiles);
    if (!okForward) return;

    // Step 2: Optional bounce-back from 100
    if (bounced && bounceTiles.length > 0) {
      showFloat(TOTAL_TILES, `Memantul ke ${finalPos}`, 'bounce');
      pushLog(player, `Dapat ${rolled}, memantul kembali ke ${finalPos}`, 'bounce');
      const okBounce = await animateHops(runId, player.id, TOTAL_TILES, bounceTiles, true);
      if (!okBounce) return;
    }

    // Step 3: Check ladder / snake at landed tile
    const link = finalPos < TOTAL_TILES ? linkMap.get(finalPos) : undefined;
    if (link) {
      await delay(140);
      if (runId !== runIdRef.current) return;
      const okLink = await animateJumpLink(runId, player.id, link);
      if (!okLink) return;
      if (link.kind === 'ladder') {
        updatedLadders += 1;
        pushLog(player, `Dapat ${rolled}, naik tangga ${link.from} → ${link.to}`, 'ladder');
      } else {
        updatedSnakes += 1;
        pushLog(player, `Dapat ${rolled}, turun ular ${link.from} → ${link.to}`, 'snake');
      }
      finalPos = link.to;
    } else if (!bounced) {
      pushLog(player, `Dapat ${rolled}, maju ke kotak ${finalPos}`, rolled === 6 ? 'six' : 'move');
    }

    // Clear temporary animated position and commit final state
    setVisualPositions((prev) => {
      const next = { ...prev };
      delete next[player.id];
      return next;
    });
    setHighlightedTile(finalPos);

    const updatedPlayer: Player = {
      ...player,
      position: finalPos,
      rolls: updatedRolls,
      laddersClimbed: updatedLadders,
      snakesHit: updatedSnakes,
      sixesRolled: updatedSixes,
    };

    const nextPlayers = players.map((p) => (p.id === player.id ? updatedPlayer : p));
    setPlayers(nextPlayers);

    // Step 4: Check Victory
    if (finalPos === TOTAL_TILES) {
      sound.playVictory();
      pushLog(updatedPlayer, 'Berhasil mencapai kotak 100!', 'win');
      setWinner(updatedPlayer);
      setIsAnimating(false);
      setStatusMessage(`${updatedPlayer.name} menang!`);

      const totalLaddersMatch = nextPlayers.reduce((sum, p) => sum + p.laddersClimbed, 0);
      const totalSnakesMatch = nextPlayers.reduce((sum, p) => sum + p.snakesHit, 0);
      const humanWon = !updatedPlayer.isBot;

      setStats((prev) => {
        const next: SavedStats = {
          ...prev,
          gamesPlayed: prev.gamesPlayed + 1,
          gamesWonByHuman: prev.gamesWonByHuman + (humanWon ? 1 : 0),
          bestTurns:
            humanWon && (prev.bestTurns === null || updatedPlayer.rolls < prev.bestTurns)
              ? updatedPlayer.rolls
              : prev.bestTurns,
          totalLadders: prev.totalLadders + totalLaddersMatch,
          totalSnakes: prev.totalSnakes + totalSnakesMatch,
        };
        saveStats(next);
        return next;
      });

      setGameState('GAME_OVER');
      return;
    }

    // Step 5: Bonus roll on 6 or pass turn
    if (rules.bonusOnSix && rolled === 6) {
      sound.playBonusSix();
      showFloat(finalPos, 'Dadu 6! Lempar lagi', 'six');
      setStatusMessage(`${updatedPlayer.name} dapat 6 — lempar lagi!`);
      setIsAnimating(false);
    } else {
      const nextIdx = (activePlayerIndex + 1) % players.length;
      setActivePlayerIndex(nextIdx);
      setStatusMessage(`Giliran ${nextPlayers[nextIdx].name}`);
      setIsAnimating(false);
    }
  }, [
    activePlayerIndex,
    animateHops,
    animateJumpLink,
    isAnimating,
    isRolling,
    linkMap,
    players,
    pushLog,
    rules.bonusOnSix,
    rules.exactFinish,
    showFloat,
    winner,
  ]);

  // Trigger AI opponent turn cleanly after a short natural pause
  useEffect(() => {
    if (gameState !== 'PLAYING' || winner || isRolling || isAnimating) return;
    if (!activePlayer?.isBot) return;

    const timer = window.setTimeout(() => {
      performRoll();
    }, 680);

    return () => window.clearTimeout(timer);
  }, [activePlayer, gameState, isAnimating, isRolling, performRoll, winner]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();

      if (key === 'm') {
        e.preventDefault();
        toggleMute();
        return;
      }

      if (gameState === 'TITLE_MENU') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          startNewGame();
        }
        return;
      }

      if (gameState === 'GAME_OVER') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          startNewGame();
        }
        return;
      }

      if (key === 'p' || key === 'escape') {
        e.preventDefault();
        setGameState((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
        return;
      }

      if (gameState === 'PLAYING' && (key === ' ' || key === 'r')) {
        e.preventDefault();
        if (!activePlayer?.isBot && !isRolling && !isAnimating) {
          performRoll();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePlayer, gameState, isAnimating, isRolling, performRoll, startNewGame, toggleMute]);

  if (gameState === 'TITLE_MENU') {
    return (
      <TitleScreen
        mode={mode}
        onModeChange={setMode}
        preset={preset}
        onPresetChange={setPreset}
        rules={rules}
        onRulesChange={setRules}
        stats={stats}
        muted={stats.muted}
        volume={stats.volume}
        onVolumeChange={handleVolumeChange}
        onVolumePreview={handleVolumePreview}
        onToggleMute={toggleMute}
        musicEnabled={stats.musicEnabled}
        onToggleMusic={toggleMusic}
        onStart={startNewGame}
      />
    );
  }

  const canHumanRoll =
    gameState === 'PLAYING' && !activePlayer?.isBot && !isRolling && !isAnimating && !winner;

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#a9dff5] text-[#2d2316] lg:h-screen lg:overflow-hidden">
      {/* Animated sunny sky, meadow, bunting flags & floating balloons */}
      <CheerfulBackdrop />

      {/* Cheerful Sky-Blue Game Header */}
      <header className="relative z-20 flex h-12 shrink-0 items-center justify-between border-b-2 border-[#1f7db0] bg-gradient-to-b from-[#39b1e6] to-[#2896cc] px-4 text-white shadow-[0_3px_10px_rgba(25,75,110,0.2)] sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="font-serif text-lg font-bold tracking-tight text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)] whitespace-nowrap">
            Ular Tangga
          </span>
          <span className="hidden text-xs text-white/75 sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden text-xs font-medium text-white/90 sm:inline whitespace-nowrap">
            {currentBoard.label}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleMusic}
            aria-label={stats.musicEnabled && !stats.muted && stats.volume > 0 ? 'Matikan musik latar' : 'Nyalakan musik latar'}
            title={stats.musicEnabled && !stats.muted && stats.volume > 0 ? 'Matikan musik' : 'Nyalakan musik'}
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white ${
              stats.musicEnabled && !stats.muted && stats.volume > 0
                ? 'text-[#ffe666] drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]'
                : 'text-white/60'
            }`}
          >
            <Music className="h-[18px] w-[18px]" />
          </button>
          <div className="hidden items-center rounded-lg bg-white/15 px-1.5 py-0.5 sm:flex">
            <VolumeSlider
              volume={stats.volume}
              muted={stats.muted}
              onVolumeChange={handleVolumeChange}
              onPreview={handleVolumePreview}
              onToggleMute={toggleMute}
              variant="sky"
              className="w-32"
            />
          </div>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={stats.muted || stats.volume === 0 ? 'Nyalakan semua suara' : 'Matikan semua suara'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white sm:hidden"
          >
            {stats.muted || stats.volume === 0 ? (
              <VolumeX className="h-[18px] w-[18px]" />
            ) : (
              <Volume2 className="h-[18px] w-[18px]" />
            )}
          </button>
          <button
            type="button"
            onClick={startNewGame}
            aria-label="Ulangi permainan"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
          >
            <RotateCcw className="h-[17px] w-[17px]" />
          </button>
          <button
            type="button"
            onClick={() => setGameState('PAUSED')}
            aria-label="Jeda dan aturan"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
          >
            <Pause className="h-[17px] w-[17px]" />
          </button>
          <button
            type="button"
            onClick={returnToMenu}
            aria-label="Kembali ke menu utama"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
          >
            <Home className="h-[18px] w-[18px]" />
          </button>
        </div>
      </header>

      {/* Main Playfield + Slim Warm Honey-Cream Dice Panel */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center gap-3 p-2.5 sm:p-3.5 lg:flex-row lg:items-center lg:gap-5 lg:px-6 lg:py-2.5">
        {/* Centerpiece: Expansive Rainbow 10x10 Board */}
        <div className="flex w-full items-center justify-center lg:flex-1">
          <BoardView
            links={currentBoard.links}
            players={players}
            activePlayerIndex={activePlayerIndex}
            visualPositions={visualPositions}
            activeLinkId={activeLinkId}
            highlightedTile={highlightedTile}
            shakeBoard={shakeBoard}
            floatEvent={floatEvent}
          />
        </div>

        {/* Slim Warm Honey-Cream Dice Panel matching the sunny mockup */}
        <aside className="flex w-full max-w-[min(calc(100vh-4.6rem),840px)] flex-col gap-2.5 rounded-2xl border-2 border-[#d4a44d] bg-gradient-to-b from-[#fff2c2]/95 to-[#f6de94]/95 p-3 shadow-[0_12px_28px_rgba(62,48,18,0.2)] lg:max-h-[calc(100vh-4.2rem)] lg:w-[218px] lg:shrink-0 lg:p-3.5">
          {/* Active Turn Status & Compact Dice */}
          <div className="flex items-center justify-between gap-3 border-b border-[#cfa24a]/45 pb-2.5 lg:flex-col lg:items-center lg:gap-2.5 lg:pb-3 lg:text-center">
            <div className="min-w-0 flex-1 lg:w-full">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5a421f] lg:justify-center">
                <PlayerAvatar player={activePlayer} className="h-7 w-7" />
                <span className="truncate text-[13px] font-bold text-[#352410]">
                  {activePlayer.isBot ? 'Komputer' : activePlayer.name}
                </span>
              </div>
              <div className="mt-0.5 truncate text-[11px] font-medium text-[#5e4826] lg:mt-1 lg:whitespace-normal">
                {statusMessage}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 lg:w-full lg:flex-col lg:gap-2.5">
              <DiceWidget
                value={diceValue}
                rolling={isRolling}
                canRoll={canHumanRoll}
                onRoll={performRoll}
                disabledReason={activePlayer.isBot ? 'Komputer sedang melangkah' : 'Sedang bergerak'}
              />

              <button
                type="button"
                onClick={performRoll}
                disabled={!canHumanRoll}
                className={`min-h-[42px] cursor-pointer whitespace-nowrap rounded-xl border-2 px-4 py-2 text-xs font-bold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2896cc] lg:w-full lg:py-2.5 lg:text-[13px] ${
                  canHumanRoll
                    ? 'border-[#b97714] bg-gradient-to-b from-[#ffdd64] to-[#f4b632] text-[#3a2508] shadow-[0_3px_0_#b97714] hover:from-[#ffe57d] hover:to-[#f9c142] active:translate-y-0.5 active:shadow-[0_1px_0_#b97714]'
                    : 'cursor-not-allowed border-[#cbb47b] bg-[#ebdcae] text-[#8a764c]'
                }`}
              >
                {activePlayer.isBot
                  ? 'Komputer...'
                  : isRolling
                    ? 'Mengocok...'
                    : isAnimating
                      ? 'Berjalan...'
                      : 'Lempar Dadu'}
              </button>
            </div>
          </div>

          {/* Slim Player Progress List */}
          <div className="space-y-1.5 lg:border-b lg:border-[#cfa24a]/45 lg:pb-2.5">
            <div className="hidden text-[11px] font-bold text-[#634822] lg:block">Posisi</div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1 lg:gap-1.5">
              {players.map((p, idx) => {
                const isTurn = idx === activePlayerIndex;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-xl px-2 py-1.5 transition-colors ${
                      isTurn
                        ? 'bg-[#fffaf0] ring-2 ring-[#cf9226] shadow-sm'
                        : 'bg-[#fff7df]/75 ring-1 ring-[#d7b56a]/70'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      <PlayerAvatar player={p} className="h-6 w-6" />
                      <span className="truncate text-[11px] font-bold text-[#352410]">
                        {p.name}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#a6610c]">
                      {p.position}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Compact Move History (desktop only) */}
          <div className="hidden min-h-0 flex-1 flex-col lg:flex">
            <div className="mb-1 text-[11px] font-bold text-[#634822]">Riwayat</div>
            {logs.length === 0 ? (
              <div className="text-[11px] text-[#755b33]">Belum ada langkah.</div>
            ) : (
              <ul className="thin-scroll space-y-1 overflow-y-auto pr-0.5 text-[11px]">
                {logs.slice(0, 4).map((entry) => (
                  <li key={entry.id} className="flex items-start gap-1.5 leading-snug text-[#463318]">
                    <span
                      style={{ backgroundColor: entry.playerColor }}
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-bold text-[#2b1d0d]">{entry.playerName}:</strong>{' '}
                      <span
                        className={
                          entry.kind === 'ladder'
                            ? 'font-semibold text-[#1b6e3a]'
                            : entry.kind === 'snake'
                              ? 'font-semibold text-[#b2291e]'
                              : entry.kind === 'six' || entry.kind === 'win'
                                ? 'font-semibold text-[#9a5c05]'
                                : ''
                        }
                      >
                        {entry.text}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Compact Keyboard Hint */}
          <div className="hidden text-[10px] font-medium text-[#6f5730] lg:block">
            Spasi Lempar · P Jeda · M Suara
          </div>
        </aside>
      </main>

      {/* Modals */}
      {gameState === 'PAUSED' && (
        <PauseModal
          rules={rules}
          volume={stats.volume}
          muted={stats.muted}
          musicEnabled={stats.musicEnabled}
          onVolumeChange={handleVolumeChange}
          onVolumePreview={handleVolumePreview}
          onToggleMute={toggleMute}
          onToggleMusic={toggleMusic}
          onResume={() => setGameState('PLAYING')}
          onRestart={startNewGame}
          onMenu={returnToMenu}
        />
      )}

      {gameState === 'GAME_OVER' && winner && (
        <VictoryModal
          winner={winner}
          players={players}
          stats={stats}
          onPlayAgain={startNewGame}
          onMenu={returnToMenu}
        />
      )}
    </div>
  );
}
