export type GridSize = 3 | 4 | 5 | 6 | 8;

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export type WoodTheme = 'mahogany' | 'ebony' | 'oak';

export type ScreenId =
  | 'home'
  | 'gallery'
  | 'create'
  | 'config'
  | 'play'
  | 'my-puzzles'
  | 'achievements';

export interface PuzzleArtwork {
  id: string;
  title: string;
  artist: string;
  category: 'Nature' | 'Travel' | 'Cozy' | 'Architecture' | 'Botanical' | 'Custom';
  imageUrl: string;
  description: string;
  isCustom?: boolean;
  createdAt?: number;
}

export interface PuzzleConfig {
  artwork: PuzzleArtwork;
  gridSize: GridSize;
  difficulty: Difficulty;
  timerEnabled: boolean;
  previewEnabled: boolean;
  isDailyChallenge?: boolean;
  dailyDateKey?: string;
}

export interface PieceEdges {
  top: -1 | 0 | 1;
  right: -1 | 0 | 1;
  bottom: -1 | 0 | 1;
  left: -1 | 0 | 1;
}

export interface GeneratedPiece {
  id: string;
  index: number;
  row: number;
  col: number;
  edges: PieceEdges;
  /** Data URL of the die-cut piece image including tab padding */
  imageDataUrl: string;
  /** Base cell width in master coordinate space */
  cellWidth: number;
  /** Base cell height in master coordinate space */
  cellHeight: number;
  /** Padding on each side of the piece canvas for outward tabs */
  pad: number;
  /** Full canvas width (cellWidth + 2 * pad) */
  canvasWidth: number;
  /** Full canvas height (cellHeight + 2 * pad) */
  canvasHeight: number;
}

export interface GeneratedPuzzleSet {
  masterImageUrl: string;
  boardWidth: number;
  boardHeight: number;
  cellWidth: number;
  cellHeight: number;
  pad: number;
  gridSize: GridSize;
  pieces: GeneratedPiece[];
}

export interface PiecePlayState {
  pieceId: string;
  placed: boolean;
  /** Rotation in degrees (0, 90, 180, 270). Used in Expert difficulty. */
  rotation: 0 | 90 | 180 | 270;
}

export interface SavedGameState {
  id: string;
  config: PuzzleConfig;
  /** Seed used to deterministically regenerate piece shapes */
  seed: number;
  /** Cropped master image data URL (stored in IndexedDB or inline) */
  masterImageDataUrl: string;
  trayOrder: string[];
  placedIds: string[];
  rotations: Record<string, 0 | 90 | 180 | 270>;
  score: number;
  elapsedSeconds: number;
  correctCount: number;
  incorrectAttempts: number;
  hintsUsed: number;
  updatedAt: number;
}

export interface CompletedGameRecord {
  id: string;
  artworkId: string;
  artworkTitle: string;
  thumbnailUrl: string;
  gridSize: GridSize;
  difficulty: Difficulty;
  score: number;
  timeBonus: number;
  perfectBonus: number;
  elapsedSeconds: number;
  correctCount: number;
  incorrectAttempts: number;
  hintsUsed: number;
  accuracy: number;
  stars: 1 | 2 | 3;
  isDailyChallenge?: boolean;
  dailyDateKey?: string;
  completedAt: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  target: number;
}

export interface AchievementProgress {
  id: string;
  current: number;
  unlocked: boolean;
  unlockedAt?: number;
}

export interface AppSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  woodTheme: WoodTheme;
  defaultTimer: boolean;
  defaultPreview: boolean;
  reducedMotion: boolean;
}
