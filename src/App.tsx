import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award } from 'lucide-react';
import {
  AchievementProgress,
  AppSettings,
  CompletedGameRecord,
  Difficulty,
  GridSize,
  PuzzleArtwork,
  PuzzleConfig,
  SavedGameState,
  ScreenId,
} from './types/puzzle';
import { BUILT_IN_PUZZLES, getDailyChallengePuzzle } from './data/puzzles';
import { soundEngine } from './utils/audio';
import {
  addHistoryRecord,
  clearAllPuzzleData,
  deleteCustomArtwork,
  deleteSavedGame,
  loadAchievements,
  loadCustomArtworks,
  loadDailyStreak,
  loadHistory,
  loadSavedGames,
  loadSettings,
  recordDailyCompletion,
  saveAchievements,
  saveCustomArtwork,
  saveGameState,
  saveSettings,
} from './utils/storage';
import { NavigationSidebar } from './components/NavigationSidebar';
import { HomeScreen } from './components/HomeScreen';
import { GalleryScreen } from './components/GalleryScreen';
import { CreatePuzzleScreen } from './components/CreatePuzzleScreen';
import { ConfigScreen } from './components/ConfigScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { CompletionModal } from './components/CompletionModal';
import { MyPuzzlesScreen } from './components/MyPuzzlesScreen';
import { AchievementsScreen } from './components/AchievementsScreen';
import { SettingsModal } from './components/SettingsModal';

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [screen, setScreen] = useState<ScreenId>('home');
  const [showSettings, setShowSettings] = useState(false);

  const [savedGames, setSavedGames] = useState<SavedGameState[]>(() => loadSavedGames());
  const [history, setHistory] = useState<CompletedGameRecord[]>(() => loadHistory());
  const [customArtworks, setCustomArtworks] = useState<PuzzleArtwork[]>(() => loadCustomArtworks());
  const [achievements, setAchievements] = useState<Record<string, AchievementProgress>>(() =>
    loadAchievements()
  );
  const [dailyStreak, setDailyStreak] = useState(() => loadDailyStreak());

  // Configuration draft state
  const [selectedArtwork, setSelectedArtwork] = useState<PuzzleArtwork>(BUILT_IN_PUZZLES[0]);
  const [configGrid, setConfigGrid] = useState<GridSize>(4);
  const [configDiff, setConfigDiff] = useState<Difficulty>('medium');
  const [configTimer, setConfigTimer] = useState<boolean>(settings.defaultTimer);
  const [configPreview, setConfigPreview] = useState<boolean>(settings.defaultPreview);
  const [isDailyDraft, setIsDailyDraft] = useState<boolean>(false);

  // Active gameplay session
  const [activeConfig, setActiveConfig] = useState<PuzzleConfig | null>(null);
  const [activeSave, setActiveSave] = useState<SavedGameState | null>(null);
  const [playSessionKey, setPlaySessionKey] = useState(0);

  // Completion modal & achievement toast
  const [completedModalData, setCompletedModalData] = useState<{
    record: CompletedGameRecord;
    masterImageUrl: string;
  } | null>(null);
  const [unlockedToast, setUnlockedToast] = useState<string | null>(null);

  useEffect(() => {
    soundEngine.setSfxEnabled(settings.sfxEnabled);
    soundEngine.setMusicEnabled(settings.musicEnabled);
  }, [settings.sfxEnabled, settings.musicEnabled]);

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleToggleSfx = () => {
    const next = { ...settings, sfxEnabled: !settings.sfxEnabled };
    handleUpdateSettings(next);
  };

  const navigateTo = (target: ScreenId) => {
    soundEngine.playClick();
    setScreen(target);
  };

  const handleSelectArtworkForConfig = (artwork: PuzzleArtwork, daily = false) => {
    soundEngine.playClick();
    setSelectedArtwork(artwork);
    setIsDailyDraft(daily);
    setConfigTimer(settings.defaultTimer);
    setConfigPreview(settings.defaultPreview);
    setScreen('config');
  };

  const handleStartDailyChallenge = () => {
    const daily = getDailyChallengePuzzle();
    soundEngine.playClick();
    setSelectedArtwork(daily.artwork);
    setConfigGrid(daily.gridSize);
    setConfigDiff(daily.difficulty);
    setConfigTimer(true);
    setConfigPreview(settings.defaultPreview);
    setIsDailyDraft(true);
    setActiveSave(null);
    setActiveConfig({
      artwork: daily.artwork,
      gridSize: daily.gridSize,
      difficulty: daily.difficulty,
      timerEnabled: true,
      previewEnabled: settings.defaultPreview,
      isDailyChallenge: true,
      dailyDateKey: daily.dateKey,
    });
    setPlaySessionKey((k) => k + 1);
    setScreen('play');
  };

  const handleConfirmCreatedArtwork = (artwork: PuzzleArtwork, saveToCustom: boolean) => {
    if (saveToCustom) {
      saveCustomArtwork(artwork);
      setCustomArtworks(loadCustomArtworks());
    }
    handleSelectArtworkForConfig(artwork, false);
  };

  const handleStartGame = (cfg: PuzzleConfig) => {
    soundEngine.playClick();
    setActiveSave(null);
    setActiveConfig({
      ...cfg,
      dailyDateKey: cfg.isDailyChallenge ? getDailyChallengePuzzle().dateKey : undefined,
    });
    setPlaySessionKey((k) => k + 1);
    setScreen('play');
  };

  const handleResumeSavedGame = (save: SavedGameState) => {
    soundEngine.playClick();
    setActiveConfig(save.config);
    setActiveSave(save);
    setPlaySessionKey((k) => k + 1);
    setScreen('play');
  };

  const handleSaveProgress = useCallback((save: SavedGameState) => {
    saveGameState(save);
    setSavedGames(loadSavedGames());
  }, []);

  const evaluateAchievements = useCallback(
    (rec: CompletedGameRecord, nextHistory: CompletedGameRecord[]) => {
      const currentMap = { ...achievements };
      let newlyUnlockedTitle: string | null = null;

      const bump = (id: string, value: number, title: string, target: number) => {
        const prev = currentMap[id] ?? { id, current: 0, unlocked: false };
        const nextVal = Math.max(prev.current, value);
        const nowUnlocked = nextVal >= target;
        if (nowUnlocked && !prev.unlocked) {
          newlyUnlockedTitle = title;
        }
        currentMap[id] = {
          id,
          current: nextVal,
          unlocked: prev.unlocked || nowUnlocked,
          unlockedAt: prev.unlockedAt ?? (nowUnlocked ? Date.now() : undefined),
        };
      };

      bump('first-puzzle', nextHistory.length, 'Woodcrafter Apprentice', 1);
      bump('five-puzzles', nextHistory.length, 'Parlor Regular', 5);
      if (rec.accuracy === 100 && rec.hintsUsed === 0) {
        bump('perfectionist', 1, 'Flawless Hand', 1);
      }
      if (rec.gridSize === 8) {
        bump('grand-master-8x8', 1, 'Grand Artisan', 1);
      }
      if (rec.difficulty === 'expert') {
        bump('expert-rotator', 1, 'Master of Angles', 1);
      }
      if (activeConfig?.artwork.isCustom) {
        bump('custom-creator', 1, 'Personal Studio', 1);
      }
      if (rec.isDailyChallenge) {
        bump('daily-challenger', 1, 'Daily Ritual', 1);
      }
      if (rec.score >= 3000) {
        bump('high-scorer', 1, 'Golden Score', 1);
      }

      saveAchievements(currentMap);
      setAchievements(currentMap);
      if (newlyUnlockedTitle) {
        setUnlockedToast(newlyUnlockedTitle);
        setTimeout(() => setUnlockedToast(null), 4000);
      }
    },
    [achievements, activeConfig]
  );

  const handleCompleteGame = useCallback(
    (record: CompletedGameRecord, masterImageUrl: string, saveId: string) => {
      deleteSavedGame(saveId);
      setSavedGames(loadSavedGames());

      addHistoryRecord(record);
      const nextHistory = loadHistory();
      setHistory(nextHistory);

      if (record.isDailyChallenge && record.dailyDateKey) {
        const nextStreak = recordDailyCompletion(record.dailyDateKey);
        setDailyStreak(nextStreak);
      }

      evaluateAchievements(record, nextHistory);
      setCompletedModalData({ record, masterImageUrl });
    },
    [evaluateAchievements]
  );

  const handleClearAll = () => {
    clearAllPuzzleData();
    setSavedGames([]);
    setHistory([]);
    setCustomArtworks([]);
    setAchievements({});
    setDailyStreak({ streak: 0, lastCompletedDate: null, completedDates: [] });
  };

  return (
    <div
      className={`${
        screen === 'play' ? 'h-dvh overflow-hidden' : 'min-h-dvh overflow-x-hidden'
      } w-full bg-burgundy-parlor text-[#f5e9d6] flex flex-col md:flex-row`}
    >
      {/* Persistent Navigation Sidebar (Desktop) & Bottom Bar (Mobile non-play) */}
      <NavigationSidebar
        currentScreen={screen}
        onNavigate={navigateTo}
        onOpenDaily={handleStartDailyChallenge}
        onOpenSettings={() => {
          soundEngine.playClick();
          setShowSettings(true);
        }}
        sfxEnabled={settings.sfxEnabled}
        onToggleSfx={handleToggleSfx}
        hasSavedGame={savedGames.length > 0}
      />

      {/* Main Content Area */}
      <main className={`flex-1 min-w-0 flex flex-col ${screen === 'play' ? 'min-h-0 h-full overflow-hidden' : ''}`}>
        <AnimatePresence mode="wait">
          {screen === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1"
            >
              <HomeScreen
                woodTheme={settings.woodTheme}
                savedGames={savedGames}
                history={history}
                achievements={achievements}
                dailyStreak={dailyStreak}
                onNavigate={navigateTo}
                onResumeGame={handleResumeSavedGame}
                onSelectArtwork={(art) => handleSelectArtworkForConfig(art, false)}
                onStartDaily={handleStartDailyChallenge}
                onOpenSettings={() => setShowSettings(true)}
              />
            </motion.div>
          )}

          {screen === 'gallery' && (
            <motion.div
              key="gallery"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1"
            >
              <GalleryScreen
                woodTheme={settings.woodTheme}
                customArtworks={customArtworks}
                history={history}
                onSelectArtwork={(art) => handleSelectArtworkForConfig(art, false)}
                onStartDaily={handleStartDailyChallenge}
                onGoCreate={() => navigateTo('create')}
              />
            </motion.div>
          )}

          {screen === 'create' && (
            <motion.div
              key="create"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1"
            >
              <CreatePuzzleScreen
                woodTheme={settings.woodTheme}
                onConfirmArtwork={handleConfirmCreatedArtwork}
                onBack={() => navigateTo('home')}
              />
            </motion.div>
          )}

          {screen === 'config' && (
            <motion.div
              key="config"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1"
            >
              <ConfigScreen
                woodTheme={settings.woodTheme}
                artwork={selectedArtwork}
                gridSize={configGrid}
                difficulty={configDiff}
                timerEnabled={configTimer}
                previewEnabled={configPreview}
                isDailyChallenge={isDailyDraft}
                onChangeGrid={(g) => {
                  soundEngine.playClick();
                  setConfigGrid(g);
                }}
                onChangeDifficulty={(d) => {
                  soundEngine.playClick();
                  setConfigDiff(d);
                }}
                onToggleTimer={(v) => {
                  soundEngine.playClick();
                  setConfigTimer(v);
                }}
                onTogglePreview={(v) => {
                  soundEngine.playClick();
                  setConfigPreview(v);
                }}
                onStart={handleStartGame}
                onBack={() => navigateTo('gallery')}
              />
            </motion.div>
          )}

          {screen === 'play' && activeConfig && (
            <motion.div
              key={`play-${playSessionKey}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 min-h-0 h-full flex flex-col overflow-hidden"
            >
              <GameplayScreen
                config={activeConfig}
                woodTheme={settings.woodTheme}
                initialSave={activeSave}
                sfxEnabled={settings.sfxEnabled}
                onToggleSfx={handleToggleSfx}
                onOpenSettings={() => setShowSettings(true)}
                onSaveProgress={handleSaveProgress}
                onCompleteGame={handleCompleteGame}
                onExit={() => {
                  setCompletedModalData(null);
                  navigateTo('home');
                }}
              />
            </motion.div>
          )}

          {screen === 'my-puzzles' && (
            <motion.div
              key="my-puzzles"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1"
            >
              <MyPuzzlesScreen
                woodTheme={settings.woodTheme}
                savedGames={savedGames}
                customArtworks={customArtworks}
                history={history}
                onResumeGame={handleResumeSavedGame}
                onDeleteSave={(id) => {
                  deleteSavedGame(id);
                  setSavedGames(loadSavedGames());
                }}
                onSelectCustomArtwork={(art) => handleSelectArtworkForConfig(art, false)}
                onDeleteCustomArtwork={(id) => {
                  deleteCustomArtwork(id);
                  setCustomArtworks(loadCustomArtworks());
                }}
                onGoCreate={() => navigateTo('create')}
              />
            </motion.div>
          )}

          {screen === 'achievements' && (
            <motion.div
              key="achievements"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1"
            >
              <AchievementsScreen woodTheme={settings.woodTheme} progressMap={achievements} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Completion Celebration Modal */}
      {completedModalData && activeConfig && (
        <CompletionModal
          woodTheme={settings.woodTheme}
          record={completedModalData.record}
          masterImageUrl={completedModalData.masterImageUrl}
          onPlayAgain={() => {
            setCompletedModalData(null);
            setActiveSave(null);
            setPlaySessionKey((k) => k + 1);
          }}
          onGoHome={() => {
            setCompletedModalData(null);
            navigateTo('home');
          }}
        />
      )}

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <SettingsModal
            settings={settings}
            onUpdate={handleUpdateSettings}
            onClearAllData={handleClearAll}
            onClose={() => setShowSettings(false)}
          />
        )}
      </AnimatePresence>

      {/* Achievement Unlocked Toast */}
      <AnimatePresence>
        {unlockedToast && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 wood-ebony border border-[#f3d38b]/70 rounded-2xl px-4 py-3 shadow-2xl flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-xl metallic-btn-gold flex items-center justify-center">
              <Award className="w-5 h-5 text-[#230c05]" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#f3d38b]">
                Achievement Unlocked
              </div>
              <div className="font-display font-bold text-sm text-[#fbf0dc]">
                {unlockedToast}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
