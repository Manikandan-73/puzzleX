import React from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Calendar,
  Flame,
  FolderHeart,
  ImagePlus,
  LayoutGrid,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
} from 'lucide-react';
import {
  AchievementProgress,
  CompletedGameRecord,
  PuzzleArtwork,
  SavedGameState,
  ScreenId,
  WoodTheme,
} from '../types/puzzle';
import { ACHIEVEMENTS, BUILT_IN_PUZZLES, getDailyChallengePuzzle } from '../data/puzzles';
import { BrassButton, PuzzleLogoEmblem, WoodPanel, formatTime } from './WoodUI';

interface HomeScreenProps {
  woodTheme: WoodTheme;
  savedGames: SavedGameState[];
  history: CompletedGameRecord[];
  achievements: Record<string, AchievementProgress>;
  dailyStreak: { streak: number; completedDates: string[] };
  onNavigate: (screen: ScreenId) => void;
  onResumeGame: (save: SavedGameState) => void;
  onSelectArtwork: (artwork: PuzzleArtwork) => void;
  onStartDaily: () => void;
  onOpenSettings: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  woodTheme,
  savedGames,
  history,
  achievements,
  dailyStreak,
  onNavigate,
  onResumeGame,
  onSelectArtwork,
  onStartDaily,
  onOpenSettings,
}) => {
  const latestSave = savedGames[0] ?? null;
  const daily = getDailyChallengePuzzle();
  const isDailyDone = dailyStreak.completedDates.includes(daily.dateKey);
  const unlockedCount = Object.values(achievements).filter((a) => a.unlocked).length;
  const bestScore = history.reduce((max, r) => Math.max(max, r.score), 0);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-24 md:pb-10 space-y-6">
      {/* Classic Brand Header */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <motion.div
            animate={{ rotate: [0, -3, 3, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <PuzzleLogoEmblem size={56} />
          </motion.div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-wide text-[#f6dfb0] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                PuzzleX
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-[#d4a853]/20 text-[#f3d38b] border border-[#d4a853]/40">
                Studio
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#d9bfa9]">
              Artisanal Wooden Jigsaw Parlor • Craft, Snap &amp; Unwind
            </p>
          </div>
        </div>

        {/* Quick Stats Plaque */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div className="wood-ebony border border-[#d4a853]/25 rounded-xl px-3.5 py-2 flex items-center gap-2 shadow-inner">
            <Flame className="w-4 h-4 text-[#f59e0b]" />
            <div className="text-xs">
              <span className="text-[#a88e7c] block leading-none">Streak</span>
              <span className="font-mono-num font-bold text-[#f6e8d2]">{dailyStreak.streak}d</span>
            </div>
          </div>
          <div className="wood-ebony border border-[#d4a853]/25 rounded-xl px-3.5 py-2 flex items-center gap-2 shadow-inner">
            <Sparkles className="w-4 h-4 text-[#f3d38b]" />
            <div className="text-xs">
              <span className="text-[#a88e7c] block leading-none">Best</span>
              <span className="font-mono-num font-bold text-[#f6e8d2]">
                {bestScore.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Continue Playing Banner (when an unfinished game exists) */}
      {latestSave && (
        <motion.section
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <WoodPanel
            theme={woodTheme}
            className="p-4 sm:p-5 relative overflow-hidden border-[#f3d38b]/45"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 border-[#d4a853]/60 shadow-lg shrink-0">
                  <img
                    src={latestSave.masterImageDataUrl || latestSave.config.artwork.imageUrl}
                    alt={latestSave.config.artwork.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#f3d38b] mb-0.5">
                    <RotateCcw className="w-3.5 h-3.5" />
                    Continue Playing
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#fbf0dc]">
                    {latestSave.config.artwork.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#d9bfa9] flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                    <span>
                      {latestSave.config.gridSize}×{latestSave.config.gridSize} •{' '}
                      <span className="capitalize">{latestSave.config.difficulty}</span>
                    </span>
                    <span className="font-mono-num text-[#f3d38b]">
                      {latestSave.placedIds.length}/
                      {latestSave.config.gridSize * latestSave.config.gridSize} pieces
                    </span>
                    <span className="font-mono-num">{formatTime(latestSave.elapsedSeconds)}</span>
                  </p>
                </div>
              </div>

              <BrassButton
                onClick={() => onResumeGame(latestSave)}
                className="w-full sm:w-auto py-3 px-6 text-sm"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume Puzzle
              </BrassButton>
            </div>
          </WoodPanel>
        </motion.section>
      )}

      {/* Primary Hero Cards: Play Now & Create Your Own */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Featured Play Now Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="lg:col-span-7"
        >
          <WoodPanel theme={woodTheme} className="p-5 h-full flex flex-col justify-between gap-5">
            <div className="flex flex-col sm:flex-row gap-5 items-center">
              <div className="relative w-full sm:w-48 aspect-square rounded-xl overflow-hidden border-2 border-[#d4a853]/45 shadow-2xl shrink-0 group">
                <img
                  src={BUILT_IN_PUZZLES[0].imageUrl}
                  alt={BUILT_IN_PUZZLES[0].title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {/* Subtle Jigsaw Grid Motif Overlay */}
                <svg
                  viewBox="0 0 100 100"
                  className="absolute inset-0 w-full h-full opacity-35 pointer-events-none"
                >
                  <path
                    d="M33 0 V100 M66 0 V100 M0 33 H100 M0 66 H100"
                    stroke="#f3d38b"
                    strokeWidth="0.9"
                    fill="none"
                  />
                </svg>
                <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-[10px] font-semibold text-[#f3d38b] border border-[#d4a853]/30">
                  Featured Artwork
                </div>
              </div>

              <div className="flex-1 space-y-3 text-center sm:text-left">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#f3d38b]/15 text-[#f3d38b] border border-[#d4a853]/30">
                  Ready to Assemble
                </span>
                <h2 className="font-display text-2xl font-bold text-[#fbf0dc]">
                  Play Classic Jigsaw
                </h2>
                <p className="text-sm text-[#d9bfa9] leading-relaxed">
                  Dive straight into handcrafted illustrated scenes with tactile wooden interlocking
                  pieces, authentic snap physics, and progressive scoring.
                </p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
                  <BrassButton onClick={() => onSelectArtwork(BUILT_IN_PUZZLES[0])}>
                    <Play className="w-4 h-4 fill-current" />
                    Play Now
                  </BrassButton>
                  <BrassButton variant="wood" onClick={() => onNavigate('gallery')}>
                    <LayoutGrid className="w-4 h-4" />
                    Browse Gallery
                  </BrassButton>
                </div>
              </div>
            </div>
          </WoodPanel>
        </motion.div>

        {/* Create Your Own Puzzle Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-5"
        >
          <WoodPanel
            theme={woodTheme}
            className="p-5 h-full flex flex-col justify-between gap-4 relative overflow-hidden"
          >
            <div className="space-y-2.5">
              <div className="w-11 h-11 rounded-xl metallic-btn-gold flex items-center justify-center shadow-md">
                <ImagePlus className="w-5 h-5 text-[#230c05]" />
              </div>
              <h2 className="font-display text-xl font-bold text-[#fbf0dc]">
                Create Your Own Puzzle
              </h2>
              <p className="text-sm text-[#d9bfa9] leading-relaxed">
                Upload any JPG, PNG, or WebP photo from your device. Crop, zoom, rotate, and slice
                your own memories into up to 64 interlocking pieces.
              </p>
            </div>
            <BrassButton onClick={() => onNavigate('create')} className="w-full py-3">
              <ImagePlus className="w-4 h-4" />
              Upload &amp; Craft Puzzle
            </BrassButton>
          </WoodPanel>
        </motion.div>
      </div>

      {/* Action Tiles Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Daily Challenge */}
        <motion.button
          type="button"
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.98 }}
          onClick={onStartDaily}
          className="text-left wood-mahogany wood-frame-border rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer hover:border-[#f3d38b]/60 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-10 h-10 rounded-xl metallic-btn flex items-center justify-center">
              <Calendar className="w-5 h-5 text-[#f3d38b]" />
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                isDailyDone
                  ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40'
                  : 'bg-amber-900/50 text-[#f3d38b] border border-[#d4a853]/40'
              }`}
            >
              {isDailyDone ? 'Solved ✓' : 'Today'}
            </span>
          </div>
          <div>
            <h3 className="font-display font-bold text-base text-[#fbf0dc]">Daily Challenge</h3>
            <p className="text-xs text-[#cbb09b] mt-0.5">
              {daily.artwork.title} ({daily.gridSize}×{daily.gridSize})
            </p>
          </div>
        </motion.button>

        {/* Puzzle Store / Gallery */}
        <motion.button
          type="button"
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onNavigate('gallery')}
          className="text-left wood-mahogany wood-frame-border rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer hover:border-[#f3d38b]/60 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-10 h-10 rounded-xl metallic-btn flex items-center justify-center">
              <LayoutGrid className="w-5 h-5 text-[#f3d38b]" />
            </div>
            <span className="text-xs font-mono-num text-[#d9bfa9]">
              {BUILT_IN_PUZZLES.length} Artworks
            </span>
          </div>
          <div>
            <h3 className="font-display font-bold text-base text-[#fbf0dc]">Puzzle Gallery</h3>
            <p className="text-xs text-[#cbb09b] mt-0.5">
              Illustrated landscapes, cottages &amp; harbor scenes
            </p>
          </div>
        </motion.button>

        {/* My Puzzles */}
        <motion.button
          type="button"
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onNavigate('my-puzzles')}
          className="text-left wood-mahogany wood-frame-border rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer hover:border-[#f3d38b]/60 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-10 h-10 rounded-xl metallic-btn flex items-center justify-center">
              <FolderHeart className="w-5 h-5 text-[#f3d38b]" />
            </div>
            <span className="text-xs font-mono-num text-[#d9bfa9]">
              {savedGames.length} Saved • {history.length} Done
            </span>
          </div>
          <div>
            <h3 className="font-display font-bold text-base text-[#fbf0dc]">My Puzzles</h3>
            <p className="text-xs text-[#cbb09b] mt-0.5">
              In-progress boards, custom photos &amp; scores
            </p>
          </div>
        </motion.button>

        {/* Achievements & Settings */}
        <div className="grid grid-cols-2 sm:grid-cols-1 gap-3">
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onNavigate('achievements')}
            className="text-left wood-mahogany wood-frame-border rounded-2xl p-3.5 flex items-center justify-between gap-2 cursor-pointer hover:border-[#f3d38b]/60 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg metallic-btn flex items-center justify-center">
                <Award className="w-4 h-4 text-[#f3d38b]" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-[#fbf0dc]">Badges</h3>
                <p className="text-[11px] text-[#cbb09b]">
                  {unlockedCount}/{ACHIEVEMENTS.length} Unlocked
                </p>
              </div>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={onOpenSettings}
            className="text-left wood-mahogany wood-frame-border rounded-2xl p-3.5 flex items-center justify-between gap-2 cursor-pointer hover:border-[#f3d38b]/60 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg metallic-btn flex items-center justify-center">
                <Settings className="w-4 h-4 text-[#f3d38b]" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-[#fbf0dc]">Settings</h3>
                <p className="text-[11px] text-[#cbb09b]">Audio, Wood &amp; Rules</p>
              </div>
            </div>
          </motion.button>
        </div>
      </div>
    </div>
  );
};
