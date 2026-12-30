import React from 'react';
import { Clock, FolderHeart, Play, Star, Trash2, Trophy } from 'lucide-react';
import {
  CompletedGameRecord,
  PuzzleArtwork,
  SavedGameState,
  WoodTheme,
} from '../types/puzzle';
import { BrassButton, MetallicIconButton, WoodPanel, formatTime } from './WoodUI';

interface MyPuzzlesScreenProps {
  woodTheme: WoodTheme;
  savedGames: SavedGameState[];
  customArtworks: PuzzleArtwork[];
  history: CompletedGameRecord[];
  onResumeGame: (save: SavedGameState) => void;
  onDeleteSave: (id: string) => void;
  onSelectCustomArtwork: (art: PuzzleArtwork) => void;
  onDeleteCustomArtwork: (id: string) => void;
  onGoCreate: () => void;
}

export const MyPuzzlesScreen: React.FC<MyPuzzlesScreenProps> = ({
  woodTheme,
  savedGames,
  customArtworks,
  history,
  onResumeGame,
  onDeleteSave,
  onSelectCustomArtwork,
  onDeleteCustomArtwork,
  onGoCreate,
}) => {
  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-24 md:pb-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#fbf0dc]">
            My Puzzles
          </h1>
          <p className="text-sm text-[#d9bfa9]">
            Resume saved games, replay your custom uploads, and view completed history.
          </p>
        </div>
        <BrassButton onClick={onGoCreate}>Create New Puzzle</BrassButton>
      </div>

      {/* Saved In-Progress Puzzles */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#f3d38b] flex items-center gap-2">
          <Clock className="w-5 h-5" />
          In-Progress Games ({savedGames.length})
        </h2>

        {savedGames.length === 0 ? (
          <WoodPanel theme={woodTheme} className="p-6 text-center text-sm text-[#cbb09b]">
            No unfinished puzzles right now. Start a puzzle and your progress saves automatically!
          </WoodPanel>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedGames.map((save) => {
              const total = save.config.gridSize * save.config.gridSize;
              const pct = Math.round((save.placedIds.length / total) * 100);
              return (
                <WoodPanel key={save.id} theme={woodTheme} className="p-4 flex items-center gap-4">
                  <img
                    src={save.masterImageDataUrl || save.config.artwork.imageUrl}
                    alt={save.config.artwork.title}
                    className="w-20 h-20 rounded-xl object-cover border border-[#d4a853]/45 shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <h3 className="font-display font-bold text-base text-[#fbf0dc] truncate">
                      {save.config.artwork.title}
                    </h3>
                    <p className="text-xs text-[#cbb09b]">
                      {save.config.gridSize}×{save.config.gridSize} •{' '}
                      <span className="capitalize">{save.config.difficulty}</span> •{' '}
                      <span className="font-mono-num">{formatTime(save.elapsedSeconds)}</span>
                    </p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 rounded-full bg-black/50 overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-[#f3d38b]"
                        />
                      </div>
                      <span className="text-[11px] font-mono-num text-[#f3d38b]">
                        {save.placedIds.length}/{total}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 shrink-0">
                    <BrassButton
                      onClick={() => onResumeGame(save)}
                      className="px-3 py-1.5 text-xs"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Resume
                    </BrassButton>
                    <MetallicIconButton
                      label="Delete Saved Game"
                      size="sm"
                      onClick={() => onDeleteSave(save.id)}
                      className="self-end"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-300" />
                    </MetallicIconButton>
                  </div>
                </WoodPanel>
              );
            })}
          </div>
        )}
      </section>

      {/* Custom Uploaded Puzzles */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#f3d38b] flex items-center gap-2">
          <FolderHeart className="w-5 h-5" />
          My Custom Images ({customArtworks.length})
        </h2>

        {customArtworks.length === 0 ? (
          <WoodPanel theme={woodTheme} className="p-6 text-center text-sm text-[#cbb09b]">
            You haven&apos;t created any custom photo puzzles yet.
          </WoodPanel>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {customArtworks.map((art) => (
              <WoodPanel key={art.id} theme={woodTheme} className="overflow-hidden flex flex-col">
                <div className="relative aspect-square bg-black/40">
                  <img src={art.imageUrl} alt={art.title} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    aria-label={`Delete ${art.title}`}
                    onClick={() => onDeleteCustomArtwork(art.id)}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 text-rose-300 flex items-center justify-center hover:bg-rose-900 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-3 flex flex-col gap-2">
                  <span className="font-display font-bold text-xs text-[#fbf0dc] truncate">
                    {art.title}
                  </span>
                  <BrassButton
                    onClick={() => onSelectCustomArtwork(art)}
                    className="w-full py-1.5 text-xs"
                  >
                    Play
                  </BrassButton>
                </div>
              </WoodPanel>
            ))}
          </div>
        )}
      </section>

      {/* Completed Game History */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#f3d38b] flex items-center gap-2">
          <Trophy className="w-5 h-5" />
          Completed History ({history.length})
        </h2>

        {history.length === 0 ? (
          <WoodPanel theme={woodTheme} className="p-6 text-center text-sm text-[#cbb09b]">
            Complete a puzzle to see your personal best scores, accuracy, and star ratings here.
          </WoodPanel>
        ) : (
          <WoodPanel theme={woodTheme} className="overflow-hidden">
            <div className="divide-y divide-[#d4a853]/15">
              {history.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={rec.thumbnailUrl}
                      alt={rec.artworkTitle}
                      className="w-12 h-12 rounded-lg object-cover border border-[#d4a853]/35 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-[#fbf0dc] truncate">
                        {rec.artworkTitle}
                      </div>
                      <div className="text-xs text-[#cbb09b]">
                        {rec.gridSize}×{rec.gridSize} •{' '}
                        <span className="capitalize">{rec.difficulty}</span> •{' '}
                        <span className="font-mono-num">{formatTime(rec.elapsedSeconds)}</span> •{' '}
                        {rec.accuracy}% acc
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${
                            n <= rec.stars ? 'text-[#f3d38b] fill-[#f3d38b]' : 'text-[#4e3528]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-mono-num font-bold text-sm text-[#f3d38b]">
                      {rec.score.toLocaleString()} pts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </WoodPanel>
        )}
      </section>
    </div>
  );
};
