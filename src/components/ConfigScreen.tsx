import React from 'react';
import { motion } from 'framer-motion';
import { Clock, Eye, Grid, Play, RotateCw, ShieldCheck } from 'lucide-react';
import { Difficulty, GridSize, PuzzleArtwork, PuzzleConfig, WoodTheme } from '../types/puzzle';
import { DIFFICULTY_META, GRID_OPTIONS } from '../data/puzzles';
import { BrassButton, WoodPanel } from './WoodUI';

interface ConfigScreenProps {
  woodTheme: WoodTheme;
  artwork: PuzzleArtwork;
  gridSize: GridSize;
  difficulty: Difficulty;
  timerEnabled: boolean;
  previewEnabled: boolean;
  isDailyChallenge?: boolean;
  onChangeGrid: (size: GridSize) => void;
  onChangeDifficulty: (diff: Difficulty) => void;
  onToggleTimer: (v: boolean) => void;
  onTogglePreview: (v: boolean) => void;
  onStart: (config: PuzzleConfig) => void;
  onBack: () => void;
}

export const ConfigScreen: React.FC<ConfigScreenProps> = ({
  woodTheme,
  artwork,
  gridSize,
  difficulty,
  timerEnabled,
  previewEnabled,
  isDailyChallenge,
  onChangeGrid,
  onChangeDifficulty,
  onToggleTimer,
  onTogglePreview,
  onStart,
  onBack,
}) => {
  const diffMeta = DIFFICULTY_META[difficulty];

  const handleLaunch = () => {
    onStart({
      artwork,
      gridSize,
      difficulty,
      timerEnabled,
      previewEnabled,
      isDailyChallenge,
    });
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 md:pb-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#fbf0dc]">
            Configure Jigsaw
          </h1>
          <p className="text-sm text-[#d9bfa9]">
            Select piece count, difficulty rules, and board assists before starting.
          </p>
        </div>
        <BrassButton variant="wood" onClick={onBack} className="px-4 py-2 text-xs">
          Back
        </BrassButton>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Visual Preview of Selected Difficulty & Grid */}
        <WoodPanel theme={woodTheme} className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#f3d38b]">
              Board &amp; Difficulty Preview
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-black/40 text-[#fbf0dc] border border-[#d4a853]/30">
              {gridSize * gridSize} Pieces
            </span>
          </div>

          {/* Interactive Miniature Board Simulation */}
          <div className="relative aspect-square w-full max-w-[320px] mx-auto rounded-xl overflow-hidden wood-board-well border-2 border-[#d4a853]/45 p-2 shadow-2xl">
            <div className="relative w-full h-full rounded-lg overflow-hidden bg-[#1e0b08]">
              {/* Ghost image vs blank wood board depending on difficulty */}
              <img
                src={artwork.imageUrl}
                alt={artwork.title}
                className={`w-full h-full object-cover transition-opacity duration-300 ${
                  diffMeta.showGhost ? 'opacity-30' : 'opacity-10'
                }`}
              />

              {/* Show one sample placed corner cluster so user sees the crisp artwork */}
              <div
                style={{
                  width: `${(2 / gridSize) * 100}%`,
                  height: `${(2 / gridSize) * 100}%`,
                }}
                className="absolute top-0 left-0 overflow-hidden shadow-md border-r border-b border-[#f3d38b]/60"
              >
                <img
                  src={artwork.imageUrl}
                  alt=""
                  style={{
                    width: `${(gridSize / 2) * 100}%`,
                    height: `${(gridSize / 2) * 100}%`,
                    maxWidth: 'none',
                  }}
                  className="object-cover"
                />
              </div>

              {/* Grid Lines when Easy or Medium */}
              {diffMeta.showGrid && (
                <div
                  style={{
                    gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
                    gridTemplateRows: `repeat(${gridSize}, 1fr)`,
                  }}
                  className="absolute inset-0 grid pointer-events-none"
                >
                  {Array.from({ length: gridSize * gridSize }).map((_, idx) => (
                    <div key={idx} className="border border-[#f3d38b]/25" />
                  ))}
                </div>
              )}

              {/* Expert Rotation Indicator */}
              {diffMeta.rotatePieces && (
                <motion.div
                  animate={{ rotate: [0, 90, 180, 270, 360] }}
                  transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                  className="absolute bottom-3 right-3 w-10 h-10 rounded-xl metallic-btn-gold flex items-center justify-center shadow-lg"
                >
                  <RotateCw className="w-5 h-5 text-[#230c05]" />
                </motion.div>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-black/30 border border-[#d4a853]/20 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-base text-[#fbf0dc]">
                {artwork.title}
              </span>
              <span className="text-xs font-semibold text-[#f3d38b]">{diffMeta.label}</span>
            </div>
            <p className="text-xs text-[#cbb09b] leading-relaxed">{diffMeta.summary}</p>
          </div>
        </WoodPanel>

        {/* Configuration Controls */}
        <WoodPanel theme={woodTheme} className="lg:col-span-7 p-5 sm:p-6 space-y-6">
          {/* Grid Size */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#f3d38b]">
              <Grid className="w-4 h-4" />
              <span>Puzzle Grid Size</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {GRID_OPTIONS.map((opt) => {
                const selected = gridSize === opt.size;
                return (
                  <button
                    key={opt.size}
                    type="button"
                    onClick={() => onChangeGrid(opt.size)}
                    className={`p-3 rounded-xl text-center transition-all cursor-pointer border ${
                      selected
                        ? 'metallic-btn-gold text-[#230c05] border-[#fff1c9] shadow-lg scale-[1.02]'
                        : 'bg-black/30 text-[#f5e7d3] border-[#d4a853]/25 hover:border-[#f3d38b]/60'
                    }`}
                  >
                    <div className="font-display font-extrabold text-base">{opt.label}</div>
                    <div
                      className={`text-[11px] font-semibold ${
                        selected ? 'text-[#3b1a09]' : 'text-[#b89f8d]'
                      }`}
                    >
                      {opt.pieces} pcs
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#f3d38b]">
              <ShieldCheck className="w-4 h-4" />
              <span>Difficulty Level</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(['easy', 'medium', 'hard', 'expert'] as Difficulty[]).map((d) => {
                const selected = difficulty === d;
                const m = DIFFICULTY_META[d];
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onChangeDifficulty(d)}
                    className={`p-3 rounded-xl text-left transition-all cursor-pointer border ${
                      selected
                        ? 'metallic-btn-gold text-[#230c05] border-[#fff1c9] shadow-lg'
                        : 'bg-black/30 text-[#f5e7d3] border-[#d4a853]/25 hover:border-[#f3d38b]/60'
                    }`}
                  >
                    <div className="font-display font-bold text-sm">{m.label}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        selected ? 'text-[#3b1a09] font-semibold' : 'text-[#b89f8d]'
                      }`}
                    >
                      {d === 'easy'
                        ? 'Ghost Guide'
                        : d === 'medium'
                          ? 'Slot Grid'
                          : d === 'hard'
                            ? 'Blank Board'
                            : '90° Rotation'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggles: Timer & Original Image Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onToggleTimer(!timerEnabled)}
              className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                timerEnabled
                  ? 'bg-[#d4a853]/15 border-[#f3d38b]/55'
                  : 'bg-black/30 border-[#d4a853]/20'
              }`}
            >
              <div className="flex items-center gap-3 text-left">
                <Clock className="w-5 h-5 text-[#f3d38b]" />
                <div>
                  <div className="text-sm font-bold text-[#fbf0dc]">Game Timer</div>
                  <div className="text-[11px] text-[#cbb09b]">Track solve time &amp; bonus</div>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  timerEnabled
                    ? 'bg-[#f3d38b] text-[#230c05]'
                    : 'bg-black/50 text-[#9c8170]'
                }`}
              >
                {timerEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onTogglePreview(!previewEnabled)}
              className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                previewEnabled
                  ? 'bg-[#d4a853]/15 border-[#f3d38b]/55'
                  : 'bg-black/30 border-[#d4a853]/20'
              }`}
            >
              <div className="flex items-center gap-3 text-left">
                <Eye className="w-5 h-5 text-[#f3d38b]" />
                <div>
                  <div className="text-sm font-bold text-[#fbf0dc]">Original Preview</div>
                  <div className="text-[11px] text-[#cbb09b]">Allow reference peek button</div>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  previewEnabled
                    ? 'bg-[#f3d38b] text-[#230c05]'
                    : 'bg-black/50 text-[#9c8170]'
                }`}
              >
                {previewEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          <BrassButton onClick={handleLaunch} className="w-full py-3.5 text-base">
            <Play className="w-5 h-5 fill-current" />
            Begin Jigsaw Puzzle
          </BrassButton>
        </WoodPanel>
      </div>
    </div>
  );
};
