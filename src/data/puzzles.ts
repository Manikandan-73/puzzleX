import { AchievementDef, Difficulty, GridSize, PuzzleArtwork } from '../types/puzzle';

export const BUILT_IN_PUZZLES: PuzzleArtwork[] = [
  {
    id: 'autumn-cottage',
    title: 'Autumn Forest Cottage',
    artist: 'Atelier Hearthwood',
    category: 'Cozy',
    imageUrl: '/puzzles/autumn-cottage.jpg',
    description: 'A warm stone-and-timber cottage beside a golden stream and glowing maple trees.',
  },
  {
    id: 'alpine-express',
    title: 'Grand Alpine Express',
    artist: 'Studio Meridian',
    category: 'Travel',
    imageUrl: '/puzzles/alpine-express.jpg',
    description: 'A vintage crimson steam train crossing a stone viaduct over turquoise alpine waters.',
  },
  {
    id: 'coastal-lighthouse',
    title: 'Sunset Cliff Lighthouse',
    artist: 'Clara Vance',
    category: 'Nature',
    imageUrl: '/puzzles/coastal-lighthouse.jpg',
    description: 'A historic red-and-white beacon watching over crashing surf and golden-hour sails.',
  },
  {
    id: 'kyoto-garden',
    title: 'Kyoto Maple Pagoda',
    artist: 'Kenji Takahashi',
    category: 'Architecture',
    imageUrl: '/puzzles/kyoto-garden.jpg',
    description: 'Five-tiered wooden pagoda reflected in a serene koi pond framed by crimson maples.',
  },
  {
    id: 'botanical-conservatory',
    title: 'Victorian Conservatory',
    artist: 'Eleanor Finch',
    category: 'Botanical',
    imageUrl: '/puzzles/botanical-conservatory.jpg',
    description: 'Sunlit glasshouse brimming with exotic orchids, ferns, citrus trees, and butterflies.',
  },
  {
    id: 'starry-harbor',
    title: 'Starry Mediterranean Harbor',
    artist: 'Marco Bellini',
    category: 'Travel',
    imageUrl: '/puzzles/starry-harbor.svg',
    description: 'Cliffside lantern-lit cafes and moored fishing boats shimmering under twilight stars.',
  },
];

export const GRID_OPTIONS: { size: GridSize; label: string; pieces: number; tag: string }[] = [
  { size: 3, label: '3 × 3', pieces: 9, tag: 'Quick Warmup' },
  { size: 4, label: '4 × 4', pieces: 16, tag: 'Classic Casual' },
  { size: 5, label: '5 × 5', pieces: 25, tag: 'Balanced' },
  { size: 6, label: '6 × 6', pieces: 36, tag: 'Challenging' },
  { size: 8, label: '8 × 8', pieces: 64, tag: 'Grand Master' },
];

export const DIFFICULTY_META: Record<
  Difficulty,
  {
    label: string;
    snapRatio: number;
    showGhost: boolean;
    showGrid: boolean;
    rotatePieces: boolean;
    parSecondsPerPiece: number;
    bonusMultiplier: number;
    summary: string;
  }
> = {
  easy: {
    label: 'Easy',
    snapRatio: 0.36,
    showGhost: true,
    showGrid: true,
    rotatePieces: false,
    parSecondsPerPiece: 10,
    bonusMultiplier: 2,
    summary: 'Faint ghost artwork on board, visible grid lines, generous magnetic snap.',
  },
  medium: {
    label: 'Medium',
    snapRatio: 0.27,
    showGhost: false,
    showGrid: true,
    rotatePieces: false,
    parSecondsPerPiece: 12,
    bonusMultiplier: 4,
    summary: 'Clean wooden board with subtle slot grid and balanced snap precision.',
  },
  hard: {
    label: 'Hard',
    snapRatio: 0.20,
    showGhost: false,
    showGrid: false,
    rotatePieces: false,
    parSecondsPerPiece: 15,
    bonusMultiplier: 6,
    summary: 'Pure blank mahogany board with tight snap tolerance and no interior grid.',
  },
  expert: {
    label: 'Expert',
    snapRatio: 0.19,
    showGhost: false,
    showGrid: false,
    rotatePieces: true,
    parSecondsPerPiece: 20,
    bonusMultiplier: 9,
    summary: 'Blank board, tight snap, and 90° rotated pieces (tap or press R to rotate).',
  },
};

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallengePuzzle(): {
  dateKey: string;
  artwork: PuzzleArtwork;
  gridSize: GridSize;
  difficulty: Difficulty;
} {
  const dateKey = getTodayDateKey();
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) | 0;
  }
  const abs = Math.abs(hash);
  const artwork = BUILT_IN_PUZZLES[abs % BUILT_IN_PUZZLES.length];
  const grids: GridSize[] = [4, 5, 6];
  const diffs: Difficulty[] = ['medium', 'hard'];
  return {
    dateKey,
    artwork,
    gridSize: grids[abs % grids.length],
    difficulty: diffs[(abs >> 2) % diffs.length],
  };
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-puzzle',
    title: 'Woodcrafter Apprentice',
    description: 'Complete your very first jigsaw puzzle.',
    icon: '🪵',
    target: 1,
  },
  {
    id: 'five-puzzles',
    title: 'Parlor Regular',
    description: 'Complete 5 puzzles across any difficulty.',
    icon: '🏆',
    target: 5,
  },
  {
    id: 'perfectionist',
    title: 'Flawless Hand',
    description: 'Finish a puzzle with 100% accuracy and zero hints.',
    icon: '✨',
    target: 1,
  },
  {
    id: 'grand-master-8x8',
    title: 'Grand Artisan',
    description: 'Conquer a 64-piece (8 × 8) puzzle.',
    icon: '👑',
    target: 1,
  },
  {
    id: 'expert-rotator',
    title: 'Master of Angles',
    description: 'Complete a puzzle on Expert difficulty.',
    icon: '🧭',
    target: 1,
  },
  {
    id: 'custom-creator',
    title: 'Personal Studio',
    description: 'Upload and complete a custom photo puzzle.',
    icon: '🖼️',
    target: 1,
  },
  {
    id: 'daily-challenger',
    title: 'Daily Ritual',
    description: 'Complete a Daily Challenge puzzle.',
    icon: '📅',
    target: 1,
  },
  {
    id: 'high-scorer',
    title: 'Golden Score',
    description: 'Earn 3,000+ points in a single puzzle.',
    icon: '🌟',
    target: 1,
  },
];
