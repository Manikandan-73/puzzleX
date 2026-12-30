import {
  AchievementProgress,
  AppSettings,
  CompletedGameRecord,
  PuzzleArtwork,
  SavedGameState,
} from '../types/puzzle';

const KEYS = {
  SETTINGS: 'puzzlex_settings_v1',
  SAVED_GAMES: 'puzzlex_saved_games_v1',
  HISTORY: 'puzzlex_history_v1',
  CUSTOM_ARTWORKS: 'puzzlex_custom_artworks_v1',
  ACHIEVEMENTS: 'puzzlex_achievements_v1',
  DAILY_STREAK: 'puzzlex_daily_streak_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  sfxEnabled: true,
  musicEnabled: false,
  woodTheme: 'mahogany',
  defaultTimer: true,
  defaultPreview: true,
  reducedMotion: false,
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSave(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Handle storage quota limits gracefully by trimming old history or saved custom data
    return false;
  }
}

export function loadSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS, ...safeParse<Partial<AppSettings>>(localStorage.getItem(KEYS.SETTINGS), {}) };
}

export function saveSettings(settings: AppSettings): void {
  safeSave(KEYS.SETTINGS, settings);
}

export function loadSavedGames(): SavedGameState[] {
  const games = safeParse<SavedGameState[]>(localStorage.getItem(KEYS.SAVED_GAMES), []);
  return games.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveGameState(game: SavedGameState): void {
  const existing = loadSavedGames().filter((g) => g.id !== game.id);
  const next = [game, ...existing].slice(0, 6); // Keep up to 6 active saves
  if (!safeSave(KEYS.SAVED_GAMES, next)) {
    // Fallback: keep only the 2 most recent saves if images are large
    safeSave(KEYS.SAVED_GAMES, [game, ...existing].slice(0, 2));
  }
}

export function deleteSavedGame(id: string): void {
  const next = loadSavedGames().filter((g) => g.id !== id);
  safeSave(KEYS.SAVED_GAMES, next);
}

export function loadHistory(): CompletedGameRecord[] {
  const records = safeParse<CompletedGameRecord[]>(localStorage.getItem(KEYS.HISTORY), []);
  return records.sort((a, b) => b.completedAt - a.completedAt);
}

export function addHistoryRecord(record: CompletedGameRecord): void {
  const existing = loadHistory();
  const next = [record, ...existing].slice(0, 40);
  if (!safeSave(KEYS.HISTORY, next)) {
    safeSave(KEYS.HISTORY, next.slice(0, 15));
  }
}

export function loadCustomArtworks(): PuzzleArtwork[] {
  return safeParse<PuzzleArtwork[]>(localStorage.getItem(KEYS.CUSTOM_ARTWORKS), []);
}

export function saveCustomArtwork(artwork: PuzzleArtwork): void {
  const existing = loadCustomArtworks().filter((a) => a.id !== artwork.id);
  const next = [artwork, ...existing].slice(0, 10);
  if (!safeSave(KEYS.CUSTOM_ARTWORKS, next)) {
    safeSave(KEYS.CUSTOM_ARTWORKS, [artwork, ...existing].slice(0, 4));
  }
}

export function deleteCustomArtwork(id: string): void {
  const next = loadCustomArtworks().filter((a) => a.id !== id);
  safeSave(KEYS.CUSTOM_ARTWORKS, next);
}

export function loadAchievements(): Record<string, AchievementProgress> {
  return safeParse<Record<string, AchievementProgress>>(localStorage.getItem(KEYS.ACHIEVEMENTS), {});
}

export function saveAchievements(map: Record<string, AchievementProgress>): void {
  safeSave(KEYS.ACHIEVEMENTS, map);
}

export interface DailyStreakState {
  streak: number;
  lastCompletedDate: string | null;
  completedDates: string[];
}

export function loadDailyStreak(): DailyStreakState {
  return safeParse<DailyStreakState>(localStorage.getItem(KEYS.DAILY_STREAK), {
    streak: 0,
    lastCompletedDate: null,
    completedDates: [],
  });
}

export function recordDailyCompletion(dateKey: string): DailyStreakState {
  const current = loadDailyStreak();
  if (current.completedDates.includes(dateKey)) {
    return current;
  }
  const prevDate = new Date(dateKey + 'T00:00:00');
  prevDate.setDate(prevDate.getDate() - 1);
  const yesterdayKey = prevDate.toISOString().slice(0, 10);

  const nextStreak = current.lastCompletedDate === yesterdayKey ? current.streak + 1 : 1;
  const next: DailyStreakState = {
    streak: nextStreak,
    lastCompletedDate: dateKey,
    completedDates: [...current.completedDates, dateKey].slice(-60),
  };
  safeSave(KEYS.DAILY_STREAK, next);
  return next;
}

export function clearAllPuzzleData(): void {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}
