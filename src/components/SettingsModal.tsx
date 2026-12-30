import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Eye, Music, Palette, Trash2, Volume2, X } from 'lucide-react';
import { AppSettings, WoodTheme } from '../types/puzzle';
import { BrassButton, MetallicIconButton, WoodPanel } from './WoodUI';

interface SettingsModalProps {
  settings: AppSettings;
  onUpdate: (next: AppSettings) => void;
  onClearAllData: () => void;
  onClose: () => void;
}

const WOOD_FINISHES: { id: WoodTheme; label: string; swatch: string }[] = [
  { id: 'mahogany', label: 'Classic Mahogany', swatch: '#592319' },
  { id: 'ebony', label: 'Dark Ebony', swatch: '#1d110e' },
  { id: 'oak', label: 'Warm Oak', swatch: '#7a4b2b' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdate,
  onClearAllData,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const toggle = (key: 'sfxEnabled' | 'musicEnabled' | 'defaultTimer' | 'defaultPreview') => {
    onUpdate({ ...settings, [key]: !settings[key] });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.94, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.94, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md"
      >
        <WoodPanel theme={settings.woodTheme} className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#fbf0dc]">Studio Settings</h2>
            <MetallicIconButton label="Close Settings" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </MetallicIconButton>
          </div>

          {/* Audio Controls */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => toggle('sfxEnabled')}
              className="w-full p-3 rounded-xl bg-black/35 border border-[#d4a853]/20 flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[#fbf0dc]">
                <Volume2 className="w-4 h-4 text-[#f3d38b]" />
                Wood Sound Effects
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  settings.sfxEnabled ? 'bg-[#f3d38b] text-[#230c05]' : 'bg-black/60 text-[#9c8170]'
                }`}
              >
                {settings.sfxEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggle('musicEnabled')}
              className="w-full p-3 rounded-xl bg-black/35 border border-[#d4a853]/20 flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[#fbf0dc]">
                <Music className="w-4 h-4 text-[#f3d38b]" />
                Ambient Parlor Music
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  settings.musicEnabled
                    ? 'bg-[#f3d38b] text-[#230c05]'
                    : 'bg-black/60 text-[#9c8170]'
                }`}
              >
                {settings.musicEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Wood Finish Theme */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#f3d38b]">
              <Palette className="w-4 h-4" />
              <span>Board Wood Finish</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {WOOD_FINISHES.map((w) => {
                const selected = settings.woodTheme === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onUpdate({ ...settings, woodTheme: w.id })}
                    className={`p-2.5 rounded-xl border text-center cursor-pointer transition-all ${
                      selected
                        ? 'border-[#f3d38b] bg-[#f3d38b]/15'
                        : 'border-[#d4a853]/20 bg-black/30'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: w.swatch }}
                      className="block w-7 h-7 rounded-full mx-auto mb-1.5 border border-[#f3d38b]/45 shadow-inner"
                    />
                    <span className="text-[11px] font-semibold text-[#fbf0dc] block leading-tight">
                      {w.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Defaults */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => toggle('defaultTimer')}
              className="w-full p-3 rounded-xl bg-black/35 border border-[#d4a853]/20 flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[#fbf0dc]">
                <Clock className="w-4 h-4 text-[#f3d38b]" />
                Default Timer Enabled
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  settings.defaultTimer
                    ? 'bg-[#f3d38b] text-[#230c05]'
                    : 'bg-black/60 text-[#9c8170]'
                }`}
              >
                {settings.defaultTimer ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggle('defaultPreview')}
              className="w-full p-3 rounded-xl bg-black/35 border border-[#d4a853]/20 flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[#fbf0dc]">
                <Eye className="w-4 h-4 text-[#f3d38b]" />
                Default Reference Preview
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  settings.defaultPreview
                    ? 'bg-[#f3d38b] text-[#230c05]'
                    : 'bg-black/60 text-[#9c8170]'
                }`}
              >
                {settings.defaultPreview ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Reset Saved Data */}
          <div className="pt-2 border-t border-[#d4a853]/20 flex items-center justify-between gap-3">
            {!confirmReset ? (
              <BrassButton
                variant="wood"
                onClick={() => setConfirmReset(true)}
                className="text-xs px-3 py-2 text-rose-200"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Reset Saved Data
              </BrassButton>
            ) : (
              <div className="flex items-center gap-2">
                <BrassButton
                  variant="danger"
                  onClick={() => {
                    onClearAllData();
                    setConfirmReset(false);
                  }}
                  className="text-xs px-3 py-2"
                >
                  Confirm Wipe
                </BrassButton>
                <BrassButton
                  variant="wood"
                  onClick={() => setConfirmReset(false)}
                  className="text-xs px-3 py-2"
                >
                  Cancel
                </BrassButton>
              </div>
            )}

            <BrassButton onClick={onClose} className="px-5 py-2 text-xs">
              Done
            </BrassButton>
          </div>
        </WoodPanel>
      </motion.div>
    </motion.div>
  );
};
