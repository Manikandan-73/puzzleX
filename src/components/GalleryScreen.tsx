import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, ImagePlus, Play, Search, Star } from 'lucide-react';
import { CompletedGameRecord, PuzzleArtwork, WoodTheme } from '../types/puzzle';
import { BUILT_IN_PUZZLES, getDailyChallengePuzzle } from '../data/puzzles';
import { BrassButton, WoodPanel } from './WoodUI';

interface GalleryScreenProps {
  woodTheme: WoodTheme;
  customArtworks: PuzzleArtwork[];
  history: CompletedGameRecord[];
  onSelectArtwork: (artwork: PuzzleArtwork) => void;
  onStartDaily: () => void;
  onGoCreate: () => void;
}

const CATEGORIES = ['All', 'Cozy', 'Travel', 'Nature', 'Architecture', 'Botanical', 'Custom'] as const;

export const GalleryScreen: React.FC<GalleryScreenProps> = ({
  woodTheme,
  customArtworks,
  history,
  onSelectArtwork,
  onStartDaily,
  onGoCreate,
}) => {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [query, setQuery] = useState('');
  const daily = getDailyChallengePuzzle();

  const allArtworks = useMemo(
    () => [...customArtworks, ...BUILT_IN_PUZZLES],
    [customArtworks]
  );

  const filtered = useMemo(() => {
    return allArtworks.filter((art) => {
      const catMatch = category === 'All' || art.category === category;
      const q = query.trim().toLowerCase();
      const textMatch =
        !q ||
        art.title.toLowerCase().includes(q) ||
        art.artist.toLowerCase().includes(q) ||
        art.description.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [allArtworks, category, query]);

  const bestByArtwork = useMemo(() => {
    const map: Record<string, { score: number; stars: number }> = {};
    for (const rec of history) {
      const prev = map[rec.artworkId];
      if (!prev || rec.score > prev.score) {
        map[rec.artworkId] = { score: rec.score, stars: rec.stars };
      }
    }
    return map;
  }, [history]);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-24 md:pb-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#fbf0dc]">
            Puzzle Gallery
          </h1>
          <p className="text-sm text-[#d9bfa9]">
            Choose an illustrated scene or upload your own photo to craft a jigsaw.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <BrassButton variant="wood" onClick={onStartDaily}>
            <Calendar className="w-4 h-4 text-[#f3d38b]" />
            Daily: {daily.artwork.title.split(' ')[0]}
          </BrassButton>
          <BrassButton onClick={onGoCreate}>
            <ImagePlus className="w-4 h-4" />
            Upload Photo
          </BrassButton>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <WoodPanel theme={woodTheme} className="p-3 sm:p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex items-center md:flex-wrap gap-1.5 overflow-x-auto md:overflow-visible wooden-scroll pb-1 md:pb-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                category === cat
                  ? 'metallic-btn-gold text-[#230c05]'
                  : 'bg-black/30 text-[#d9bfa9] hover:text-[#fbf0dc] border border-[#d4a853]/15'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative min-w-[210px]">
          <Search className="w-4 h-4 text-[#b89f8d] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scenes..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-[#d4a853]/25 text-sm text-[#fbf0dc] placeholder:text-[#8f7564] focus:outline-none focus:border-[#f3d38b]"
          />
        </div>
      </WoodPanel>

      {/* Artwork Cards Grid */}
      {filtered.length === 0 ? (
        <WoodPanel theme={woodTheme} className="p-10 text-center space-y-3">
          <p className="text-base text-[#e8d5c1]">No puzzles matched your filter.</p>
          <BrassButton variant="wood" onClick={() => { setCategory('All'); setQuery(''); }}>
            Reset Filters
          </BrassButton>
        </WoodPanel>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((art, idx) => {
            const best = bestByArtwork[art.id];
            const isDaily = art.id === daily.artwork.id;
            return (
              <motion.div
                key={art.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
              >
                <WoodPanel
                  theme={woodTheme}
                  className="overflow-hidden flex flex-col h-full group hover:border-[#f3d38b]/60 transition-colors"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#1a0906]">
                    <img
                      src={art.imageUrl}
                      alt={art.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-black/65 text-[#f3d38b] border border-[#d4a853]/35">
                        {art.category}
                      </span>
                      {isDaily && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-500/90 text-[#1d0a04]">
                          Daily Pick
                        </span>
                      )}
                    </div>
                    {best && (
                      <div className="absolute top-2.5 right-2.5 px-2 py-1 rounded-lg bg-black/70 border border-[#d4a853]/40 flex items-center gap-1">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${
                              i < best.stars ? 'text-[#f3d38b] fill-[#f3d38b]' : 'text-[#5b473b]'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                      <div>
                        <h3 className="font-display font-bold text-base text-[#fbf0dc] leading-snug">
                          {art.title}
                        </h3>
                        <p className="text-[11px] text-[#d3baa6]">by {art.artist}</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <p className="text-xs text-[#cbb09b] leading-relaxed">{art.description}</p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-mono-num text-[#a88e7c]">
                        {best ? `Best: ${best.score.toLocaleString()} pts` : 'Not solved yet'}
                      </span>
                      <BrassButton
                        onClick={() => onSelectArtwork(art)}
                        className="px-4 py-2 text-xs"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Select
                      </BrassButton>
                    </div>
                  </div>
                </WoodPanel>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
