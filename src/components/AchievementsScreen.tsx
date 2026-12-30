import React from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { AchievementProgress, WoodTheme } from '../types/puzzle';
import { ACHIEVEMENTS } from '../data/puzzles';
import { WoodPanel } from './WoodUI';

interface AchievementsScreenProps {
  woodTheme: WoodTheme;
  progressMap: Record<string, AchievementProgress>;
}

export const AchievementsScreen: React.FC<AchievementsScreenProps> = ({
  woodTheme,
  progressMap,
}) => {
  const unlockedCount = ACHIEVEMENTS.filter((a) => progressMap[a.id]?.unlocked).length;

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-24 md:pb-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#fbf0dc]">
            Achievements &amp; Badges
          </h1>
          <p className="text-sm text-[#d9bfa9]">
            Unlock wooden parlor accolades as you master sizes and difficulties.
          </p>
        </div>
        <div className="wood-ebony border border-[#d4a853]/30 rounded-xl px-4 py-2 flex items-center gap-2">
          <Award className="w-5 h-5 text-[#f3d38b]" />
          <span className="font-mono-num font-bold text-sm text-[#fbf0dc]">
            {unlockedCount} / {ACHIEVEMENTS.length}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {ACHIEVEMENTS.map((def) => {
          const prog = progressMap[def.id] ?? { id: def.id, current: 0, unlocked: false };
          const pct = Math.min(100, Math.round((prog.current / def.target) * 100));

          return (
            <WoodPanel
              key={def.id}
              theme={woodTheme}
              className={`p-4 sm:p-5 flex items-start gap-4 transition-opacity ${
                prog.unlocked ? 'border-[#f3d38b]/60' : 'opacity-80'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 ${
                  prog.unlocked ? 'metallic-btn-gold' : 'bg-black/45 border border-[#d4a853]/20'
                }`}
              >
                {def.icon}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-base text-[#fbf0dc] truncate">
                    {def.title}
                  </h3>
                  {prog.unlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#8c7060] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-[#cbb09b]">{def.description}</p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 rounded-full bg-black/50 overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full ${
                        prog.unlocked ? 'bg-emerald-400' : 'bg-[#d4a853]'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-mono-num text-[#e6c37a]">
                    {Math.min(prog.current, def.target)}/{def.target}
                  </span>
                </div>
              </div>
            </WoodPanel>
          );
        })}
      </div>
    </div>
  );
};
