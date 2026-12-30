import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Eye,
  Filter,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CompletedGameRecord,
  GeneratedPiece,
  GeneratedPuzzleSet,
  PuzzleConfig,
  SavedGameState,
  WoodTheme,
} from '../types/puzzle';
import { DIFFICULTY_META } from '../data/puzzles';
import { generateJigsawPuzzle } from '../utils/jigsawEngine';
import { soundEngine } from '../utils/audio';
import { BrassButton, MetallicIconButton, WoodPanel, formatTime, getWoodSurfaceClass } from './WoodUI';

interface GameplayScreenProps {
  config: PuzzleConfig;
  woodTheme: WoodTheme;
  initialSave?: SavedGameState | null;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  onOpenSettings: () => void;
  onSaveProgress: (save: SavedGameState) => void;
  onCompleteGame: (record: CompletedGameRecord, masterImageUrl: string, saveId: string) => void;
  onExit: () => void;
}

interface ActiveDragState {
  piece: GeneratedPiece;
  pointerX: number;
  pointerY: number;
  isTouch: boolean;
  hoverCorrect: boolean;
}

interface FloatingBadge {
  id: number;
  text: string;
  tone: 'good' | 'bad' | 'hint';
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  config,
  woodTheme,
  initialSave,
  sfxEnabled,
  onToggleSfx,
  onOpenSettings,
  onSaveProgress,
  onCompleteGame,
  onExit,
}) => {
  const saveIdRef = useRef<string>(initialSave?.id ?? `save-${Date.now()}`);
  const seedRef = useRef<number>(
    initialSave?.seed ?? Math.floor(Math.random() * 900000) + 100000
  );

  const [puzzleSet, setPuzzleSet] = useState<GeneratedPuzzleSet | null>(null);
  const [loadingPct, setLoadingPct] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [placedIds, setPlacedIds] = useState<string[]>(initialSave?.placedIds ?? []);
  const [trayOrder, setTrayOrder] = useState<string[]>(initialSave?.trayOrder ?? []);
  const [rotations, setRotations] = useState<Record<string, 0 | 90 | 180 | 270>>(
    initialSave?.rotations ?? {}
  );

  const [score, setScore] = useState<number>(initialSave?.score ?? 0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(initialSave?.elapsedSeconds ?? 0);
  const [correctCount, setCorrectCount] = useState<number>(initialSave?.correctCount ?? 0);
  const [incorrectAttempts, setIncorrectAttempts] = useState<number>(
    initialSave?.incorrectAttempts ?? 0
  );
  const [hintsUsed, setHintsUsed] = useState<number>(initialSave?.hintsUsed ?? 0);

  const [isPaused, setIsPaused] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [edgesOnlyFilter, setEdgesOnlyFilter] = useState(false);
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [hintPieceId, setHintPieceId] = useState<string | null>(null);
  const [recentSnapId, setRecentSnapId] = useState<string | null>(null);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [floatingBadges, setFloatingBadges] = useState<FloatingBadge[]>([]);
  const [activeDrag, setActiveDrag] = useState<ActiveDragState | null>(null);
  const [isFinished, setIsFinished] = useState(false);

  const boardStageRef = useRef<HTMLDivElement | null>(null);
  const boardInnerRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 400, height: 400 });

  const diffMeta = DIFFICULTY_META[config.difficulty];
  const totalPieces = config.gridSize * config.gridSize;
  const placedSet = useMemo(() => new Set(placedIds), [placedIds]);

  const pushBadge = useCallback((text: string, tone: 'good' | 'bad' | 'hint') => {
    const id = Date.now() + Math.random();
    setFloatingBadges((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setFloatingBadges((prev) => prev.filter((b) => b.id !== id));
    }, 1150);
  }, []);

  // Generate interlocking jigsaw pieces asynchronously
  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    setPuzzleSet(null);
    setLoadingPct(0);

    const src = initialSave?.masterImageDataUrl || config.artwork.imageUrl;

    generateJigsawPuzzle(src, config.gridSize, seedRef.current, (pct) => {
      if (!cancelled) setLoadingPct(pct);
    })
      .then((result) => {
        if (cancelled) return;
        setPuzzleSet(result);

        if (!initialSave) {
          const allIds = result.pieces.map((p) => p.id);
          setTrayOrder(shuffleArray(allIds));
          const initRot: Record<string, 0 | 90 | 180 | 270> = {};
          const angles: (0 | 90 | 180 | 270)[] = [0, 90, 180, 270];
          for (const p of result.pieces) {
            initRot[p.id] = diffMeta.rotatePieces
              ? angles[Math.floor(Math.random() * angles.length)]
              : 0;
          }
          setRotations(initRot);
        } else if (initialSave.trayOrder.length === 0) {
          const remaining = result.pieces
            .filter((p) => !initialSave.placedIds.includes(p.id))
            .map((p) => p.id);
          setTrayOrder(shuffleArray(remaining));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Failed to slice puzzle image. Please go back and try another image.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [config.artwork.imageUrl, config.gridSize, diffMeta.rotatePieces, initialSave]);

  // Measure board container dynamically on resize / orientation change
  useEffect(() => {
    const el = boardStageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setStageSize({ width, height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [puzzleSet]);

  // Compute responsive display dimensions for the wooden puzzle board
  const boardMetrics = useMemo(() => {
    if (!puzzleSet) {
      return { width: 300, height: 300, scale: 1 };
    }
    const padX = 52;
    const padY = 52;
    const availW = Math.max(180, stageSize.width - padX);
    const availH = Math.max(180, stageSize.height - padY);
    const ratio = puzzleSet.boardWidth / puzzleSet.boardHeight;

    let displayW = availW;
    let displayH = displayW / ratio;
    if (displayH > availH) {
      displayH = availH;
      displayW = displayH * ratio;
    }
    const scale = displayW / puzzleSet.boardWidth;
    return {
      width: Math.floor(displayW),
      height: Math.floor(displayH),
      scale,
    };
  }, [puzzleSet, stageSize]);

  // Game timer tick
  useEffect(() => {
    if (!puzzleSet || isPaused || isFinished || !config.timerEnabled) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [puzzleSet, isPaused, isFinished, config.timerEnabled]);

  // Auto-save progress whenever meaningful game state updates
  useEffect(() => {
    if (!puzzleSet || isFinished || placedIds.length === 0) return;
    const snapshot: SavedGameState = {
      id: saveIdRef.current,
      config,
      seed: seedRef.current,
      masterImageDataUrl: puzzleSet.masterImageUrl,
      trayOrder,
      placedIds,
      rotations,
      score,
      elapsedSeconds,
      correctCount,
      incorrectAttempts,
      hintsUsed,
      updatedAt: Date.now(),
    };
    onSaveProgress(snapshot);
  }, [
    puzzleSet,
    isFinished,
    placedIds,
    trayOrder,
    rotations,
    score,
    elapsedSeconds,
    correctCount,
    incorrectAttempts,
    hintsUsed,
    config,
    onSaveProgress,
  ]);

  const pieceMap = useMemo(() => {
    const map: Record<string, GeneratedPiece> = {};
    if (puzzleSet) {
      for (const p of puzzleSet.pieces) map[p.id] = p;
    }
    return map;
  }, [puzzleSet]);

  const trayPieces = useMemo(() => {
    if (!puzzleSet) return [];
    return trayOrder
      .filter((id) => !placedSet.has(id) && pieceMap[id])
      .map((id) => pieceMap[id])
      .filter((p) => {
        if (!edgesOnlyFilter) return true;
        return p.edges.top === 0 || p.edges.right === 0 || p.edges.bottom === 0 || p.edges.left === 0;
      });
  }, [puzzleSet, trayOrder, placedSet, pieceMap, edgesOnlyFilter]);

  const rotatePiece = useCallback(
    (pieceId: string) => {
      if (!diffMeta.rotatePieces || isPaused || isFinished) return;
      soundEngine.playRotate();
      setRotations((prev) => ({
        ...prev,
        [pieceId]: (((prev[pieceId] ?? 0) + 90) % 360) as 0 | 90 | 180 | 270,
      }));
    },
    [diffMeta.rotatePieces, isPaused, isFinished]
  );

  // Keyboard 'R' shortcut to rotate selected piece in Expert mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'r' || e.key === 'R') && selectedPieceId && diffMeta.rotatePieces) {
        rotatePiece(selectedPieceId);
      }
      if (e.key === 'Escape') {
        setShowPreviewModal(false);
        setSelectedPieceId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPieceId, diffMeta.rotatePieces, rotatePiece]);

  const triggerCompletion = useCallback(
    (
      finalPlacedCount: number,
      finalScoreBase: number,
      finalCorrect: number,
      finalIncorrect: number,
      finalHints: number
    ) => {
      if (!puzzleSet || finalPlacedCount < totalPieces) return;
      setIsFinished(true);
      soundEngine.playComplete();

      const totalAttempts = finalCorrect + finalIncorrect;
      const accuracy =
        totalAttempts > 0 ? Math.round((finalCorrect / totalAttempts) * 100) : 100;
      const parSeconds = totalPieces * diffMeta.parSecondsPerPiece;
      const timeBonus = config.timerEnabled
        ? Math.max(0, Math.round((parSeconds - elapsedSeconds) * diffMeta.bonusMultiplier))
        : 0;
      const perfectBonus =
        finalIncorrect === 0 && finalHints === 0 ? 500 : finalIncorrect === 0 ? 250 : 0;
      const totalScore = finalScoreBase + timeBonus + perfectBonus;

      const stars: 1 | 2 | 3 =
        accuracy >= 92 && finalHints <= 1 ? 3 : accuracy >= 75 ? 2 : 1;

      const record: CompletedGameRecord = {
        id: `rec-${Date.now()}`,
        artworkId: config.artwork.id,
        artworkTitle: config.artwork.title,
        thumbnailUrl: puzzleSet.masterImageUrl,
        gridSize: config.gridSize,
        difficulty: config.difficulty,
        score: totalScore,
        timeBonus,
        perfectBonus,
        elapsedSeconds,
        correctCount: finalCorrect,
        incorrectAttempts: finalIncorrect,
        hintsUsed: finalHints,
        accuracy,
        stars,
        isDailyChallenge: config.isDailyChallenge,
        dailyDateKey: config.dailyDateKey,
        completedAt: Date.now(),
      };

      setTimeout(() => {
        onCompleteGame(record, puzzleSet.masterImageUrl, saveIdRef.current);
      }, 650);
    },
    [puzzleSet, totalPieces, diffMeta, config, elapsedSeconds, onCompleteGame]
  );

  const attemptCorrectPlacement = useCallback(
    (piece: GeneratedPiece) => {
      soundEngine.playSnap();
      setPlacedIds((prev) => {
        if (prev.includes(piece.id)) return prev;
        const nextPlaced = [...prev, piece.id];
        const nextCorrect = correctCount + 1;
        const nextScore = Math.max(0, nextCorrect * 100 - incorrectAttempts * 10 - hintsUsed * 25);

        setScore(nextScore);
        setCorrectCount(nextCorrect);
        setTrayOrder((t) => t.filter((id) => id !== piece.id));
        setSelectedPieceId(null);
        if (hintPieceId === piece.id) setHintPieceId(null);
        setRecentSnapId(piece.id);
        setTimeout(() => setRecentSnapId((cur) => (cur === piece.id ? null : cur)), 600);
        pushBadge('+100', 'good');

        if (nextPlaced.length === totalPieces) {
          triggerCompletion(nextPlaced.length, nextScore, nextCorrect, incorrectAttempts, hintsUsed);
        }
        return nextPlaced;
      });
    },
    [
      correctCount,
      hintPieceId,
      pushBadge,
      totalPieces,
      triggerCompletion,
      incorrectAttempts,
      hintsUsed,
    ]
  );

  const recordWrongAttempt = useCallback(() => {
    soundEngine.playWrong();
    const nextIncorrect = incorrectAttempts + 1;
    setIncorrectAttempts(nextIncorrect);
    setScore(Math.max(0, correctCount * 100 - nextIncorrect * 10 - hintsUsed * 25));
    setWrongFlash(true);
    pushBadge('-10', 'bad');
    setTimeout(() => setWrongFlash(false), 380);
  }, [pushBadge, incorrectAttempts, correctCount, hintsUsed]);

  const checkPieceMatchesSlot = useCallback(
    (piece: GeneratedPiece, clientX: number, clientY: number, isTouch: boolean): 'correct' | 'wrong' | 'outside' => {
      const rect = boardInnerRef.current?.getBoundingClientRect();
      if (!rect || !puzzleSet) return 'outside';

      const visualY = isTouch ? clientY - 34 : clientY;
      const toleranceOutside = Math.max(18, piece.cellWidth * boardMetrics.scale * 0.3);
      const insideBoard =
        clientX >= rect.left - toleranceOutside &&
        clientX <= rect.right + toleranceOutside &&
        visualY >= rect.top - toleranceOutside &&
        visualY <= rect.bottom + toleranceOutside;

      if (!insideBoard) return 'outside';

      const targetCenterX =
        rect.left + (piece.col + 0.5) * piece.cellWidth * boardMetrics.scale;
      const targetCenterY =
        rect.top + (piece.row + 0.5) * piece.cellHeight * boardMetrics.scale;

      const dist = Math.hypot(clientX - targetCenterX, visualY - targetCenterY);
      const snapRadius = Math.max(
        22,
        Math.min(piece.cellWidth, piece.cellHeight) * boardMetrics.scale * diffMeta.snapRatio
      );
      const rot = rotations[piece.id] ?? 0;

      if (dist <= snapRadius && rot === 0) {
        return 'correct';
      }
      return 'wrong';
    },
    [puzzleSet, boardMetrics.scale, diffMeta.snapRatio, rotations]
  );

  // Unified Pointer Drag Controller (supports both mouse and mobile touch smoothly)
  const dragSessionRef = useRef<{
    piece: GeneratedPiece;
    startX: number;
    startY: number;
    isTouch: boolean;
    dragging: boolean;
  } | null>(null);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session) return;

      const dx = e.clientX - session.startX;
      const dy = e.clientY - session.startY;
      const dist = Math.hypot(dx, dy);

      if (!session.dragging) {
        // On touch inside horizontal tray, allow horizontal scrolling if user swipes sideways
        if (session.isTouch && dist > 8 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          dragSessionRef.current = null;
          return;
        }
        if (dist > 6) {
          session.dragging = true;
          soundEngine.playPickup();
          setSelectedPieceId(session.piece.id);
        } else {
          return;
        }
      }

      if (e.cancelable) e.preventDefault();
      const match = checkPieceMatchesSlot(session.piece, e.clientX, e.clientY, session.isTouch);
      setActiveDrag({
        piece: session.piece,
        pointerX: e.clientX,
        pointerY: e.clientY,
        isTouch: session.isTouch,
        hoverCorrect: match === 'correct',
      });
    };

    const onPointerUp = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session) return;
      dragSessionRef.current = null;

      if (!session.dragging) {
        // Clean tap: select piece (and rotate if Expert & already selected)
        if (selectedPieceId === session.piece.id && diffMeta.rotatePieces) {
          rotatePiece(session.piece.id);
        } else {
          soundEngine.playClick();
          setSelectedPieceId(session.piece.id);
        }
        return;
      }

      setActiveDrag(null);
      const result = checkPieceMatchesSlot(session.piece, e.clientX, e.clientY, session.isTouch);
      if (result === 'correct') {
        attemptCorrectPlacement(session.piece);
      } else if (result === 'wrong') {
        recordWrongAttempt();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [
    checkPieceMatchesSlot,
    attemptCorrectPlacement,
    recordWrongAttempt,
    selectedPieceId,
    diffMeta.rotatePieces,
    rotatePiece,
  ]);

  const handleTrayPiecePointerDown = (e: React.PointerEvent, piece: GeneratedPiece) => {
    if (isPaused || isFinished) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    dragSessionRef.current = {
      piece,
      startX: e.clientX,
      startY: e.clientY,
      isTouch: e.pointerType !== 'mouse',
      dragging: false,
    };
  };

  // Tap-to-Place Accessibility: if a piece is selected and user taps a board slot
  const handleBoardTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedPieceId || !puzzleSet || isPaused || isFinished || activeDrag) return;
    const piece = pieceMap[selectedPieceId];
    if (!piece || placedSet.has(piece.id)) return;

    const rect = boardInnerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const tappedCol = Math.floor(x / (piece.cellWidth * boardMetrics.scale));
    const tappedRow = Math.floor(y / (piece.cellHeight * boardMetrics.scale));

    if (tappedRow === piece.row && tappedCol === piece.col && (rotations[piece.id] ?? 0) === 0) {
      attemptCorrectPlacement(piece);
    } else if (
      tappedRow >= 0 &&
      tappedRow < config.gridSize &&
      tappedCol >= 0 &&
      tappedCol < config.gridSize
    ) {
      recordWrongAttempt();
    }
  };

  const handleHint = () => {
    if (!puzzleSet || isPaused || isFinished) return;
    const remaining = puzzleSet.pieces.filter((p) => !placedSet.has(p.id));
    if (remaining.length === 0) return;

    const chosen =
      (selectedPieceId && !placedSet.has(selectedPieceId) ? pieceMap[selectedPieceId] : null) ??
      remaining[Math.floor(Math.random() * remaining.length)];

    soundEngine.playHint();
    const nextHints = hintsUsed + 1;
    setHintsUsed(nextHints);
    setScore(Math.max(0, correctCount * 100 - incorrectAttempts * 10 - nextHints * 25));
    setHintPieceId(chosen.id);
    setSelectedPieceId(chosen.id);
    // Bring hinted piece to front of tray so user sees it immediately
    setTrayOrder((prev) => [chosen.id, ...prev.filter((id) => id !== chosen.id)]);
    pushBadge('-25 Hint', 'hint');

    setTimeout(() => {
      setHintPieceId((cur) => (cur === chosen.id ? null : cur));
    }, 3500);
  };

  const handleRestart = () => {
    if (!puzzleSet) return;
    soundEngine.playClick();
    const allIds = puzzleSet.pieces.map((p) => p.id);
    setPlacedIds([]);
    setTrayOrder(shuffleArray(allIds));
    const resetRot: Record<string, 0 | 90 | 180 | 270> = {};
    const angles: (0 | 90 | 180 | 270)[] = [0, 90, 180, 270];
    for (const p of puzzleSet.pieces) {
      resetRot[p.id] = diffMeta.rotatePieces
        ? angles[Math.floor(Math.random() * angles.length)]
        : 0;
    }
    setRotations(resetRot);
    setScore(0);
    setElapsedSeconds(0);
    setCorrectCount(0);
    setIncorrectAttempts(0);
    setHintsUsed(0);
    setSelectedPieceId(null);
    setHintPieceId(null);
    setIsPaused(false);
    setIsFinished(false);
  };

  const progressPct = Math.round((placedIds.length / totalPieces) * 100);

  if (loadError) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <WoodPanel theme={woodTheme} className="max-w-md p-6 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-[#fbf0dc]">Image Error</h2>
          <p className="text-sm text-[#e5cbb3]">{loadError}</p>
          <BrassButton onClick={onExit}>Back to Gallery</BrassButton>
        </WoodPanel>
      </div>
    );
  }

  if (!puzzleSet) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <WoodPanel theme={woodTheme} className="w-full max-w-sm p-6 text-center space-y-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
            className="w-12 h-12 mx-auto rounded-xl metallic-btn-gold flex items-center justify-center"
          >
            <Sparkles className="w-6 h-6 text-[#230c05]" />
          </motion.div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#fbf0dc]">
              Crafting Wooden Pieces...
            </h2>
            <p className="text-xs text-[#cbb09b] mt-1">
              Slicing {totalPieces} interlocking jigsaw tiles
            </p>
          </div>
          <div className="w-full h-3 rounded-full bg-black/50 border border-[#d4a853]/30 overflow-hidden">
            <div
              style={{ width: `${loadingPct}%` }}
              className="h-full bg-gradient-to-r from-[#b8862d] to-[#f3d38b] transition-all duration-150"
            />
          </div>
          <span className="text-xs font-mono-num text-[#f3d38b]">{loadingPct}%</span>
        </WoodPanel>
      </div>
    );
  }

  const hintPiece = hintPieceId ? pieceMap[hintPieceId] : null;
  const dragRotation = activeDrag ? rotations[activeDrag.piece.id] ?? 0 : 0;

  return (
    <div className="flex-1 min-h-0 h-full flex flex-col overflow-hidden select-none">
      {/* Top Wooden Control & HUD Bar */}
      <header className="wood-ebony border-b border-[#d4a853]/25 px-3 sm:px-5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 z-20 shrink-0 shadow-lg">
        {/* Row 1: Exit, Title & Action Buttons */}
        <div className="flex items-center justify-between gap-2 min-w-0 flex-1">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <MetallicIconButton label="Exit Puzzle" size="sm" onClick={onExit}>
              <ArrowLeft className="w-4 h-4" />
            </MetallicIconButton>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-sm sm:text-base text-[#fbf0dc] truncate">
                {config.artwork.title}
              </h1>
              <div className="hidden sm:flex items-center gap-2 text-[11px] text-[#cbb09b]">
                <span>
                  {config.gridSize}×{config.gridSize} •{' '}
                  <span className="capitalize">{config.difficulty}</span>
                </span>
                <span className="font-mono-num text-[#f3d38b] whitespace-nowrap">
                  {placedIds.length}/{totalPieces} ({progressPct}%)
                </span>
              </div>
            </div>
          </div>

          {/* Center Progress + Score + Timer (Tablet/Desktop) */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <div className="w-24 lg:w-32 h-2.5 rounded-full bg-black/50 border border-[#d4a853]/30 overflow-hidden">
              <motion.div
                animate={{ width: `${progressPct}%` }}
                className="h-full bg-gradient-to-r from-[#c49238] to-[#f7dc94]"
              />
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-black/40 border border-[#d4a853]/25 text-xs font-mono-num text-[#f3d38b] whitespace-nowrap">
              {score.toLocaleString()} pts
            </div>
            {config.timerEnabled && (
              <div className="px-2.5 py-1 rounded-lg bg-black/40 border border-[#d4a853]/25 text-xs font-mono-num text-[#fbf0dc] whitespace-nowrap">
                {formatTime(elapsedSeconds)}
              </div>
            )}
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {config.previewEnabled && (
              <MetallicIconButton
                label="Preview Original Image"
                size="sm"
                active={showPreviewModal}
                onClick={() => {
                  soundEngine.playClick();
                  setShowPreviewModal((v) => !v);
                }}
              >
                <Eye className="w-4 h-4" />
              </MetallicIconButton>
            )}

            <MetallicIconButton label="Use Hint (-25 pts)" size="sm" onClick={handleHint}>
              <Lightbulb className="w-4 h-4 text-[#f3d38b]" />
            </MetallicIconButton>

            <MetallicIconButton
              label={isPaused ? 'Resume Game' : 'Pause Game'}
              size="sm"
              active={isPaused}
              onClick={() => {
                soundEngine.playClick();
                setIsPaused((p) => !p);
              }}
            >
              {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </MetallicIconButton>

            <div className="hidden sm:flex items-center gap-1.5">
              <MetallicIconButton
                label={sfxEnabled ? 'Mute Sound' : 'Unmute Sound'}
                size="sm"
                onClick={onToggleSfx}
              >
                {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </MetallicIconButton>
            </div>

            <MetallicIconButton label="Restart Puzzle" size="sm" onClick={handleRestart}>
              <RotateCcw className="w-4 h-4" />
            </MetallicIconButton>

            <div className="hidden sm:flex items-center">
              <MetallicIconButton label="Settings" size="sm" onClick={onOpenSettings}>
                <Settings className="w-4 h-4" />
              </MetallicIconButton>
            </div>
          </div>
        </div>

        {/* Row 2 (Mobile < sm only): Clean non-overlapping status strip */}
        <div className="flex sm:hidden items-center justify-between gap-2 pt-1 border-t border-[#d4a853]/15 text-[11px]">
          <span className="text-[#cbb09b] whitespace-nowrap">
            {config.gridSize}×{config.gridSize} •{' '}
            <span className="capitalize">{config.difficulty}</span>
          </span>
          <div className="flex items-center gap-2 flex-1 max-w-[110px]">
            <div className="flex-1 h-1.5 rounded-full bg-black/50 border border-[#d4a853]/25 overflow-hidden">
              <div style={{ width: `${progressPct}%` }} className="h-full bg-[#f3d38b]" />
            </div>
            <span className="font-mono-num text-[#f3d38b] whitespace-nowrap">
              {placedIds.length}/{totalPieces}
            </span>
          </div>
          <div className="px-2 py-0.5 rounded bg-black/45 border border-[#d4a853]/25 font-mono-num text-[#f3d38b] whitespace-nowrap">
            {score} pts{config.timerEnabled ? ` • ${formatTime(elapsedSeconds)}` : ''}
          </div>
        </div>
      </header>

      {/* Main Play Workspace: Center Wooden Board + Side/Bottom Shuffled Piece Tray */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
        {/* Center Wooden Board Stage */}
        <div
          ref={boardStageRef}
          className="relative flex-1 min-h-0 flex items-center justify-center p-2 sm:p-4 overflow-hidden"
        >
          {/* Floating Score Toasts */}
          <div className="pointer-events-none fixed top-16 right-4 sm:right-8 z-50 flex flex-col items-end gap-1.5">
            <AnimatePresence>
              {floatingBadges.map((b) => (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, y: 10, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16 }}
                  className={`px-3 py-1 rounded-full font-mono-num text-xs font-bold shadow-lg border ${
                    b.tone === 'good'
                      ? 'bg-emerald-900/90 text-emerald-200 border-emerald-400/50'
                      : b.tone === 'hint'
                        ? 'bg-amber-900/90 text-[#fde68a] border-[#f3d38b]/60'
                        : 'bg-rose-950/90 text-rose-200 border-rose-500/50'
                  }`}
                >
                  {b.text}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Outer Mahogany Wooden Puzzle Frame */}
          <motion.div
            animate={wrongFlash ? { x: [-5, 5, -4, 4, 0] } : { x: 0 }}
            transition={{ duration: 0.3 }}
            className={`${getWoodSurfaceClass(woodTheme)} wood-frame-border rounded-2xl p-2.5 sm:p-4 shadow-2xl relative`}
          >
            {/* Brass Corner Studs */}
            <span className="absolute top-1.5 left-1.5 w-2 h-2 rounded-full bg-[#d4a853]/70" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#d4a853]/70" />
            <span className="absolute bottom-1.5 left-1.5 w-2 h-2 rounded-full bg-[#d4a853]/70" />
            <span className="absolute bottom-1.5 right-1.5 w-2 h-2 rounded-full bg-[#d4a853]/70" />

            {/* Recessed Board Well (exact aspect ratio of master puzzle) */}
            <div
              ref={boardInnerRef}
              onClick={handleBoardTap}
              style={{
                width: boardMetrics.width,
                height: boardMetrics.height,
              }}
              className={`relative wood-board-well rounded-lg overflow-visible ${
                wrongFlash ? 'ring-2 ring-rose-500/80' : ''
              }`}
            >
              {/* Easy Mode Ghost Guide */}
              {diffMeta.showGhost && !isFinished && (
                <img
                  src={puzzleSet.masterImageUrl}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-cover opacity-[0.18] rounded-lg pointer-events-none"
                />
              )}

              {/* Grid Lines for Easy & Medium */}
              {diffMeta.showGrid && !isFinished && (
                <div
                  style={{
                    gridTemplateColumns: `repeat(${config.gridSize}, 1fr)`,
                    gridTemplateRows: `repeat(${config.gridSize}, 1fr)`,
                  }}
                  className="absolute inset-0 grid pointer-events-none"
                >
                  {Array.from({ length: totalPieces }).map((_, i) => (
                    <div key={i} className="border border-[#d4a853]/18" />
                  ))}
                </div>
              )}

              {/* Locked Placed Pieces */}
              {puzzleSet.pieces.map((piece) => {
                if (!placedSet.has(piece.id)) return null;
                const left = (piece.col * piece.cellWidth - piece.pad) * boardMetrics.scale;
                const top = (piece.row * piece.cellHeight - piece.pad) * boardMetrics.scale;
                const w = piece.canvasWidth * boardMetrics.scale;
                const h = piece.canvasHeight * boardMetrics.scale;
                const justSnapped = recentSnapId === piece.id;

                return (
                  <motion.img
                    key={piece.id}
                    src={piece.imageDataUrl}
                    alt=""
                    draggable={false}
                    initial={justSnapped ? { scale: 1.09 } : false}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    style={{
                      position: 'absolute',
                      left,
                      top,
                      width: w,
                      height: h,
                      pointerEvents: 'none',
                      filter: justSnapped
                        ? 'drop-shadow(0 0 10px rgba(243,211,139,0.85))'
                        : 'none',
                    }}
                  />
                );
              })}

              {/* Seamless Master Image Reveal when 100% Complete (zero seams) */}
              {isFinished && (
                <motion.img
                  src={puzzleSet.masterImageUrl}
                  alt={config.artwork.title}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.45 }}
                  className="absolute inset-0 w-full h-full object-cover rounded-lg pointer-events-none shadow-2xl"
                />
              )}

              {/* Hover Magnetic Target Glow while dragging */}
              {activeDrag?.hoverCorrect && (
                <div
                  style={{
                    left: activeDrag.piece.col * activeDrag.piece.cellWidth * boardMetrics.scale,
                    top: activeDrag.piece.row * activeDrag.piece.cellHeight * boardMetrics.scale,
                    width: activeDrag.piece.cellWidth * boardMetrics.scale,
                    height: activeDrag.piece.cellHeight * boardMetrics.scale,
                  }}
                  className="absolute rounded bg-[#f3d38b]/25 border-2 border-[#f3d38b] pointer-events-none shadow-[0_0_16px_rgba(243,211,139,0.65)]"
                />
              )}

              {/* Hint Target Pulse */}
              {hintPiece && !placedSet.has(hintPiece.id) && (
                <div
                  style={{
                    left: hintPiece.col * hintPiece.cellWidth * boardMetrics.scale,
                    top: hintPiece.row * hintPiece.cellHeight * boardMetrics.scale,
                    width: hintPiece.cellWidth * boardMetrics.scale,
                    height: hintPiece.cellHeight * boardMetrics.scale,
                  }}
                  className="absolute rounded bg-[#f3d38b]/25 border-2 border-[#fde68a] animate-pulse-gold pointer-events-none z-10"
                />
              )}
            </div>
          </motion.div>

          {/* Pause Overlay */}
          {isPaused && (
            <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <WoodPanel theme={woodTheme} className="w-full max-w-xs p-6 text-center space-y-4">
                <h2 className="font-display text-2xl font-bold text-[#fbf0dc]">Game Paused</h2>
                <p className="text-xs text-[#cbb09b]">
                  Pieces are hidden while paused. Take a breather!
                </p>
                <div className="flex flex-col gap-2.5">
                  <BrassButton onClick={() => setIsPaused(false)}>
                    <Play className="w-4 h-4 fill-current" />
                    Resume Puzzle
                  </BrassButton>
                  <BrassButton variant="wood" onClick={handleRestart}>
                    <RotateCcw className="w-4 h-4" />
                    Restart
                  </BrassButton>
                  <BrassButton variant="danger" onClick={onExit}>
                    Exit to Menu
                  </BrassButton>
                </div>
              </WoodPanel>
            </div>
          )}
        </div>

        {/* Wooden Shuffled Piece Tray (Right Sidebar on Tablet/Desktop, Scrollable Bottom Tray on Mobile) */}
        <aside
          className={`${getWoodSurfaceClass(woodTheme)} border-t md:border-t-0 md:border-l border-[#d4a853]/30 flex flex-col shrink-0 md:w-[240px] lg:w-[290px] xl:w-[330px] shadow-[0_-8px_24px_rgba(0,0,0,0.65)] md:shadow-[-8px_0_24px_rgba(0,0,0,0.65)] z-20`}
        >
          {/* Tray Header & Filters */}
          <div className="px-3 py-2 bg-black/35 border-b border-[#d4a853]/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-[#f3d38b]">
                Pieces ({totalPieces - placedIds.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setEdgesOnlyFilter((v) => !v);
                }}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                  edgesOnlyFilter
                    ? 'metallic-btn-gold text-[#230c05]'
                    : 'bg-black/40 text-[#d9bfa9] border border-[#d4a853]/25'
                }`}
              >
                <Filter className="w-3 h-3" />
                Edges
              </button>
            </div>

            {diffMeta.rotatePieces && (
              <button
                type="button"
                disabled={!selectedPieceId}
                onClick={() => selectedPieceId && rotatePiece(selectedPieceId)}
                className="px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 metallic-btn-gold disabled:opacity-40 cursor-pointer"
                title="Rotate selected piece 90° (Shortcut: R)"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Rotate
              </button>
            )}
          </div>

          {/* Scrollable Piece Container */}
          <div className="wooden-scroll flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-2.5 p-2.5 sm:p-3 overflow-x-auto md:overflow-x-hidden md:overflow-y-auto items-center md:items-start md:content-start h-[118px] sm:h-[132px] md:h-auto md:flex-1">
            {trayPieces.length === 0 ? (
              <div className="w-full text-center py-6 text-xs text-[#cbb09b] md:col-span-2 lg:col-span-3">
                {placedIds.length === totalPieces
                  ? 'All pieces snapped into place!'
                  : 'No edge pieces left. Switch off Edges filter!'}
              </div>
            ) : (
              trayPieces.map((piece) => {
                const isSelected = selectedPieceId === piece.id;
                const isHinted = hintPieceId === piece.id;
                const isBeingDragged = activeDrag?.piece.id === piece.id;
                const rot = rotations[piece.id] ?? 0;

                return (
                  <div
                    key={piece.id}
                    onPointerDown={(e) => handleTrayPiecePointerDown(e, piece)}
                    className={`relative shrink-0 w-[82px] h-[82px] sm:w-[92px] sm:h-[92px] md:w-full md:aspect-square rounded-xl flex items-center justify-center p-1.5 cursor-grab active:cursor-grabbing transition-all ${
                      isSelected
                        ? 'bg-[#f3d38b]/20 ring-2 ring-[#f3d38b] shadow-lg'
                        : 'bg-black/30 hover:bg-black/45 border border-[#d4a853]/15'
                    } ${isHinted ? 'animate-pulse-gold' : ''} ${
                      isBeingDragged ? 'opacity-25 scale-90' : ''
                    }`}
                  >
                    <img
                      src={piece.imageDataUrl}
                      alt={`Piece ${piece.row + 1}-${piece.col + 1}`}
                      draggable={false}
                      style={{ transform: `rotate(${rot}deg)` }}
                      className="max-w-full max-h-full object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.7)] pointer-events-none transition-transform duration-150"
                    />
                    {diffMeta.rotatePieces && rot !== 0 && (
                      <span className="absolute bottom-1 right-1 px-1 rounded bg-black/70 text-[9px] font-mono-num text-[#f3d38b]">
                        {rot}°
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden md:block px-3 py-2 bg-black/30 border-t border-[#d4a853]/15 text-[11px] text-[#b89f8d] text-center">
            {diffMeta.rotatePieces
              ? 'Drag to board • Tap or press R to rotate 90°'
              : 'Drag a piece onto its matching slot on the board'}
          </div>
        </aside>
      </div>

      {/* Floating 1:1 Scale Drag Layer */}
      {activeDrag && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <img
            src={activeDrag.piece.imageDataUrl}
            alt=""
            draggable={false}
            style={{
              position: 'fixed',
              width: activeDrag.piece.canvasWidth * boardMetrics.scale,
              height: activeDrag.piece.canvasHeight * boardMetrics.scale,
              left:
                activeDrag.pointerX -
                (activeDrag.piece.canvasWidth * boardMetrics.scale) / 2,
              top:
                (activeDrag.isTouch ? activeDrag.pointerY - 34 : activeDrag.pointerY) -
                (activeDrag.piece.canvasHeight * boardMetrics.scale) / 2,
              transform: `rotate(${dragRotation}deg) scale(1.04)`,
              filter: activeDrag.hoverCorrect
                ? 'drop-shadow(0 0 14px rgba(243,211,139,0.9))'
                : 'drop-shadow(0 14px 18px rgba(0,0,0,0.75))',
            }}
          />
        </div>
      )}

      {/* Original Image Reference Preview Modal */}
      <AnimatePresence>
        {showPreviewModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowPreviewModal(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.92 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md"
            >
              <WoodPanel theme={woodTheme} className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-base text-[#fbf0dc]">
                    Reference Artwork
                  </span>
                  <BrassButton
                    variant="wood"
                    onClick={() => setShowPreviewModal(false)}
                    className="px-3 py-1 text-xs"
                  >
                    Close
                  </BrassButton>
                </div>
                <div className="rounded-xl overflow-hidden border border-[#d4a853]/40 shadow-xl">
                  <img
                    src={puzzleSet.masterImageUrl}
                    alt={config.artwork.title}
                    className="w-full h-auto object-contain max-h-[65vh]"
                  />
                </div>
              </WoodPanel>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
