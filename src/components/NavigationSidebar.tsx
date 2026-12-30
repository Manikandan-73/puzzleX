import React from 'react';
import {
  Award,
  Calendar,
  FolderHeart,
  Home,
  ImagePlus,
  LayoutGrid,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ScreenId } from '../types/puzzle';
import { MetallicIconButton, PuzzleLogoEmblem } from './WoodUI';

interface NavigationSidebarProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onOpenDaily: () => void;
  onOpenSettings: () => void;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  hasSavedGame: boolean;
}

const NAV_ITEMS: { id: ScreenId; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'gallery', label: 'Gallery', icon: LayoutGrid },
  { id: 'create', label: 'Create', icon: ImagePlus },
  { id: 'my-puzzles', label: 'My Puzzles', icon: FolderHeart },
  { id: 'achievements', label: 'Badges', icon: Award },
];

export const NavigationSidebar: React.FC<NavigationSidebarProps> = ({
  currentScreen,
  onNavigate,
  onOpenDaily,
  onOpenSettings,
  sfxEnabled,
  onToggleSfx,
  hasSavedGame,
}) => {
  return (
    <>
      {/* Desktop Left Dark Wood Vertical Sidebar */}
      <aside className="hidden md:flex flex-col items-center justify-between w-[76px] shrink-0 wood-ebony border-r border-[#d4a853]/25 py-4 px-2 z-30 shadow-[6px_0_24px_rgba(0,0,0,0.65)]">
        <div className="flex flex-col items-center gap-5">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="group flex flex-col items-center gap-1 cursor-pointer"
            title="PuzzleX Home"
          >
            <PuzzleLogoEmblem size={42} />
            <span className="text-[10px] font-display tracking-widest text-[#e6c37a] opacity-90">
              PUZZLEX
            </span>
          </button>

          <div className="w-8 h-[1px] bg-[#d4a853]/25" />

          <nav className="flex flex-col items-center gap-3.5" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = currentScreen === item.id;
              return (
                <div key={item.id} className="flex flex-col items-center gap-1">
                  <MetallicIconButton
                    label={item.label}
                    active={isActive}
                    badge={item.id === 'my-puzzles' && hasSavedGame ? '•' : undefined}
                    onClick={() => onNavigate(item.id)}
                  >
                    <Icon className="w-5 h-5" />
                  </MetallicIconButton>
                  <span
                    className={`text-[10px] font-medium tracking-tight ${
                      isActive ? 'text-[#f3d38b]' : 'text-[#b89f8d]'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              );
            })}

            <div className="flex flex-col items-center gap-1">
              <MetallicIconButton label="Daily Challenge" onClick={onOpenDaily}>
                <Calendar className="w-5 h-5 text-[#f3d38b]" />
              </MetallicIconButton>
              <span className="text-[10px] font-medium text-[#b89f8d]">Daily</span>
            </div>
          </nav>
        </div>

        <div className="flex flex-col items-center gap-3">
          <MetallicIconButton
            label={sfxEnabled ? 'Mute Sound Effects' : 'Enable Sound Effects'}
            onClick={onToggleSfx}
          >
            {sfxEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 text-[#9c8170]" />}
          </MetallicIconButton>
          <MetallicIconButton label="Settings" onClick={onOpenSettings}>
            <Settings className="w-5 h-5" />
          </MetallicIconButton>
        </div>
      </aside>

      {/* Mobile Bottom Wooden Navigation Bar (hidden during active gameplay for full-screen focus) */}
      {currentScreen !== 'play' && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 wood-ebony border-t border-[#d4a853]/30 px-2 py-1.5 flex items-center justify-around shadow-[0_-8px_24px_rgba(0,0,0,0.75)] pb-[max(0.35rem,env(safe-area-inset-bottom))]"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="relative flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl cursor-pointer"
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                    isActive ? 'metallic-btn-gold scale-105' : 'text-[#d9c4af]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span
                  className={`text-[10px] font-semibold ${
                    isActive ? 'text-[#f3d38b]' : 'text-[#a88e7c]'
                  }`}
                >
                  {item.label}
                </span>
                {item.id === 'my-puzzles' && hasSavedGame && (
                  <span className="absolute top-0.5 right-1.5 w-2 h-2 rounded-full bg-[#ef4444] ring-1 ring-[#f3d38b]" />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-[#d9c4af]">
              <Settings className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-semibold text-[#a88e7c]">Settings</span>
          </button>
        </nav>
      )}
    </>
  );
};
