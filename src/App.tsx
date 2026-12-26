import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Home, Music, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { BoardView } from './components/BoardView';
import { DiceWidget } from './components/DiceWidget';
import { PauseModal, VictoryModal } from './components/Modals';
import { TitleScreen } from './components/TitleScreen';
import { PlayerAvatar } from './components/TokenMark';
import { sound } from './game/audio';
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
const BACKDROP_URL = '/src/assets/images/ulartangga_backdrop_1798298636257.jpg';

const DEFAULT_STATS: SavedStats = {
  gamesPlayed: 0,
  gamesWonByHuman: 0,
  bestTurns: null,
  totalLadders: 0,
  totalSnakes: 0,
  muted: false,
  musicEnabled: true,
};

function loadStats(): SavedStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<SavedStats>;
    return {
      gamesPlayed: Number(parsed.gamesPlayed) || 0,
      gamesWonByHuman: Number(parsed.gamesWonByHuman) || 0,
      bestTurns: typeof parsed.bestTurns === 'number' ? parsed.bestTurns : null,
      totalLadders: Number(parsed.totalLadders) || 0,
      totalSnakes: Number(parsed.totalSnakes) || 0,
      muted: Boolean(parsed.muted),
      musicEnabled: parsed.musicEnabled === undefined ? true : Boolean(parsed.musicEnabled),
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
      const next = { ...prev, muted: !prev.muted };
      sound.setMuted(next.muted);
      if (!next.muted && next.musicEnabled) {
        sound.startMusic();
      }
      saveStats(next);
      return next;
    });
  }, []);

  const toggleMusic = useCallback(() => {
    setStats((prev) => {
      const nextMusic = !prev.musicEnabled;
      const next: SavedStats = {
        ...prev,
        musicEnabled: nextMusic,
        muted: nextMusic ? false : prev.muted,
      };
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
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#18221c] lg:h-screen lg:overflow-hidden">
      {/* Subtle walnut tabletop background */}
      <img
        src={BACKDROP_URL}
        alt=""
        referrerPolicy="no-referrer"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover object-center opacity-42"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-br from-[#121a15]/84 via-[#18221c]/74 to-[#120f0b]/86"
      />

      {/* Slim Perimeter Game Header */}
      <header className="relative z-20 flex h-12 shrink-0 items-center justify-between border-b border-[#d4a44d]/20 bg-[#17211a]/82 px-4 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="font-serif text-lg font-bold tracking-tight text-[#faf2e1] whitespace-nowrap">
            Ular Tangga
          </span>
          <span className="hidden text-xs text-[#cbbd9f] sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden text-xs text-[#cbbd9f] sm:inline whitespace-nowrap">
            {currentBoard.label}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleMusic}
            aria-label={stats.musicEnabled && !stats.muted ? 'Matikan musik latar' : 'Nyalakan musik latar'}
            title={stats.musicEnabled && !stats.muted ? 'Matikan musik' : 'Nyalakan musik'}
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#e3b555] ${
              stats.musicEnabled && !stats.muted
                ? 'text-[#f8e14b]'
                : 'text-[#a39a86]'
            }`}
          >
            <Music className="h-[17px] w-[17px]" />
          </button>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={stats.muted ? 'Nyalakan semua suara' : 'Matikan semua suara'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#e7decb] transition-colors hover:bg-white/10 hover:text-[#f2cb72] focus-visible:outline-2 focus-visible:outline-[#e3b555]"
          >
            {stats.muted ? <VolumeX className="h-[17px] w-[17px]" /> : <Volume2 className="h-[17px] w-[17px]" />}
          </button>
          <button
            type="button"
            onClick={startNewGame}
            aria-label="Ulangi permainan"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#e7decb] transition-colors hover:bg-white/10 hover:text-[#f2cb72] focus-visible:outline-2 focus-visible:outline-[#e3b555]"
          >
            <RotateCcw className="h-[17px] w-[17px]" />
          </button>
          <button
            type="button"
            onClick={() => setGameState('PAUSED')}
            aria-label="Jeda dan aturan"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#e7decb] transition-colors hover:bg-white/10 hover:text-[#f2cb72] focus-visible:outline-2 focus-visible:outline-[#e3b555]"
          >
            <Pause className="h-[17px] w-[17px]" />
          </button>
          <button
            type="button"
            onClick={returnToMenu}
            aria-label="Kembali ke menu utama"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#e7decb] transition-colors hover:bg-white/10 hover:text-[#f2cb72] focus-visible:outline-2 focus-visible:outline-[#e3b555]"
          >
            <Home className="h-[17px] w-[17px]" />
          </button>
        </div>
      </header>

      {/* Main Playfield + Slim Dice Control Column */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center gap-3 p-2 sm:p-3 lg:flex-row lg:items-center lg:gap-4 lg:px-5 lg:py-2.5">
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

        {/* Slim Right Side Dice Panel */}
        <aside className="flex w-full max-w-[min(calc(100vh-4.6rem),840px)] flex-col gap-2.5 rounded-xl bg-[#1e2921]/92 p-3 shadow-[0_14px_38px_rgba(0,0,0,0.45)] ring-1 ring-[#d4a44d]/25 lg:max-h-[calc(100vh-4.2rem)] lg:w-[216px] lg:shrink-0 lg:p-3.5">
          {/* Active Turn Status & Compact Dice */}
          <div className="flex items-center justify-between gap-3 border-b border-[#d4a44d]/20 pb-2.5 lg:flex-col lg:items-center lg:gap-2.5 lg:pb-3 lg:text-center">
            <div className="min-w-0 flex-1 lg:w-full">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#cbbd9f] lg:justify-center">
                <PlayerAvatar player={activePlayer} className="h-6 w-6" />
                <span className="truncate font-semibold text-[#faf2e1]">
                  {activePlayer.isBot ? 'Komputer' : activePlayer.name}
                </span>
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[#d6ccb7] lg:mt-1 lg:whitespace-normal">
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
                className={`min-h-[40px] cursor-pointer whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5d07a] lg:w-full lg:py-2.5 lg:text-[13px] ${
                  canHumanRoll
                    ? 'bg-[#d49a26] text-[#1a1308] shadow-[0_4px_14px_rgba(212,154,38,0.28)] hover:bg-[#e2aa36] active:translate-y-0.5'
                    : 'cursor-not-allowed bg-[#2c392f] text-[#9b9687]'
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
          <div className="space-y-1.5 lg:border-b lg:border-[#d4a44d]/20 lg:pb-2.5">
            <div className="hidden text-[11px] font-medium text-[#cbbd9f] lg:block">Posisi</div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1 lg:gap-1">
              {players.map((p, idx) => {
                const isTurn = idx === activePlayerIndex;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-lg px-2 py-1.5 transition-colors ${
                      isTurn ? 'bg-[#2e3e32] ring-1 ring-[#d4a44d]/45' : 'bg-[#17211a]/70'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      <PlayerAvatar player={p} className="h-6 w-6" />
                      <span className="truncate text-[11px] font-semibold text-[#f5efe2]">
                        {p.name}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#f2cb72]">
                      {p.position}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Compact Move History (desktop only) */}
          <div className="hidden min-h-0 flex-1 flex-col lg:flex">
            <div className="mb-1 text-[11px] font-medium text-[#cbbd9f]">Riwayat</div>
            {logs.length === 0 ? (
              <div className="text-[11px] text-[#9c927d]">Belum ada langkah.</div>
            ) : (
              <ul className="thin-scroll space-y-1 overflow-y-auto pr-0.5 text-[11px]">
                {logs.slice(0, 4).map((entry) => (
                  <li key={entry.id} className="flex items-start gap-1.5 leading-snug text-[#dcd3c0]">
                    <span
                      style={{ backgroundColor: entry.playerColor }}
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-semibold text-[#f5efe2]">{entry.playerName}:</strong>{' '}
                      <span
                        className={
                          entry.kind === 'ladder'
                            ? 'text-[#7cd4a6]'
                            : entry.kind === 'snake'
                              ? 'text-[#f29d8d]'
                              : entry.kind === 'six' || entry.kind === 'win'
                                ? 'text-[#f2cb72]'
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
          <div className="hidden text-[10px] text-[#9e9480] lg:block">
            Spasi Lempar · P Jeda · M Suara
          </div>
        </aside>
      </main>

      {/* Modals */}
      {gameState === 'PAUSED' && (
        <PauseModal
          rules={rules}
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
