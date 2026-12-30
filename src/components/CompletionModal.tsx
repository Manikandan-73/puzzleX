import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import { Home, RotateCcw, Star, Trophy } from 'lucide-react';
import { CompletedGameRecord, WoodTheme } from '../types/puzzle';
import { BrassButton, WoodPanel, formatTime } from './WoodUI';

interface CompletionModalProps {
  woodTheme: WoodTheme;
  record: CompletedGameRecord;
  masterImageUrl: string;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

export const CompletionModal: React.FC<CompletionModalProps> = ({
  woodTheme,
  record,
  masterImageUrl,
  onPlayAgain,
  onGoHome,
}) => {
  useEffect(() => {
    const fire = () => {
      confetti({
        particleCount: 85,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#f3d38b', '#d4a853', '#ef4444', '#10b981', '#fff3c7'],
      });
    };
    fire();
    const timer = window.setTimeout(fire, 420);
    return () => clearTimeout(timer);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.88, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="w-full max-w-lg my-auto"
      >
        <WoodPanel theme={woodTheme} className="p-5 sm:p-7 space-y-5 border-[#f3d38b]/60">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f3d38b]/15 border border-[#d4a853]/40 text-xs font-bold uppercase tracking-wider text-[#f3d38b]">
              <Trophy className="w-3.5 h-3.5" />
              Puzzle Complete!
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#fbf0dc]">
              {record.artworkTitle}
            </h2>

            {/* Animated Stars */}
            <div className="flex items-center justify-center gap-2 pt-1">
              {[1, 2, 3].map((n) => (
                <motion.div
                  key={n}
                  initial={{ scale: 0, rotate: -30 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.15 * n, type: 'spring', stiffness: 300 }}
                >
                  <Star
                    className={`w-9 h-9 ${
                      n <= record.stars
                        ? 'text-[#f3d38b] fill-[#f3d38b] drop-shadow-[0_0_10px_rgba(243,211,139,0.75)]'
                        : 'text-[#4e3528]'
                    }`}
                  />
                </motion.div>
              ))}
            </div>
          </div>

          {/* Assembled Artwork Showcase */}
          <div className="relative max-w-[220px] mx-auto rounded-xl overflow-hidden border-2 border-[#f3d38b]/70 shadow-2xl">
            <img src={masterImageUrl} alt={record.artworkTitle} className="w-full h-auto block" />
          </div>

          {/* Score & Performance Breakdown */}
          <div className="rounded-xl bg-black/35 border border-[#d4a853]/25 p-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between pb-2 border-b border-[#d4a853]/20">
              <span className="font-display font-bold text-[#f3d38b] text-base">Total Score</span>
              <span className="font-mono-num text-2xl font-extrabold text-[#fbf0dc]">
                {record.score.toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#cbb09b]">Time Taken</span>
                <span className="font-mono-num font-bold text-[#fbf0dc]">
                  {formatTime(record.elapsedSeconds)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cbb09b]">Accuracy</span>
                <span className="font-mono-num font-bold text-emerald-300">{record.accuracy}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cbb09b]">Correct Pieces</span>
                <span className="font-mono-num font-bold text-[#fbf0dc]">
                  +{record.correctCount * 100} ({record.correctCount})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cbb09b]">Mistakes</span>
                <span className="font-mono-num font-bold text-rose-300">
                  {record.incorrectAttempts} (-{record.incorrectAttempts * 10})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cbb09b]">Hints Used</span>
                <span className="font-mono-num font-bold text-amber-200">
                  {record.hintsUsed} (-{record.hintsUsed * 25})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cbb09b]">Time Bonus</span>
                <span className="font-mono-num font-bold text-[#f3d38b]">
                  +{record.timeBonus}
                </span>
              </div>
              {record.perfectBonus > 0 && (
                <div className="col-span-2 flex justify-between pt-1 border-t border-[#d4a853]/15 text-emerald-300 font-semibold">
                  <span>Perfect Game Bonus</span>
                  <span className="font-mono-num">+{record.perfectBonus}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <BrassButton variant="wood" onClick={onGoHome} className="flex-1 py-3">
              <Home className="w-4 h-4" />
              Home
            </BrassButton>
            <BrassButton onClick={onPlayAgain} className="flex-1 py-3">
              <RotateCcw className="w-4 h-4" />
              Play Again
            </BrassButton>
          </div>
        </WoodPanel>
      </motion.div>
    </motion.div>
  );
};
