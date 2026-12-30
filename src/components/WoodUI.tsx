import React from 'react';
import { WoodTheme } from '../types/puzzle';

export function getWoodSurfaceClass(theme: WoodTheme): string {
  switch (theme) {
    case 'ebony':
      return 'wood-ebony';
    case 'oak':
      return 'wood-oak';
    case 'mahogany':
    default:
      return 'wood-mahogany';
  }
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface MetallicIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
  gold?: boolean;
  size?: 'sm' | 'md' | 'lg';
  badge?: string | number;
  children: React.ReactNode;
}

export const MetallicIconButton: React.FC<MetallicIconButtonProps> = ({
  label,
  active = false,
  gold = false,
  size = 'md',
  badge,
  className = '',
  children,
  ...rest
}) => {
  const sizeCls =
    size === 'sm'
      ? 'w-9 h-9 text-sm'
      : size === 'lg'
        ? 'w-12 h-12 text-lg'
        : 'w-10 h-10 text-base';

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 cursor-pointer select-none ${sizeCls} ${
        gold || active ? 'metallic-btn-gold' : 'metallic-btn text-[#f3e3c9]'
      } disabled:opacity-45 disabled:cursor-not-allowed ${className}`}
      {...rest}
    >
      {children}
      {badge !== undefined && (
        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#b91c1c] border border-[#f3d38b] text-[10px] font-bold text-white flex items-center justify-center shadow">
          {badge}
        </span>
      )}
    </button>
  );
};

interface BrassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'gold' | 'wood' | 'danger';
  children: React.ReactNode;
}

export const BrassButton: React.FC<BrassButtonProps> = ({
  variant = 'gold',
  className = '',
  children,
  ...rest
}) => {
  const styleCls =
    variant === 'gold'
      ? 'metallic-btn-gold text-[#230c05] font-bold hover:brightness-105'
      : variant === 'danger'
        ? 'bg-gradient-to-b from-[#8b2323] to-[#561111] text-[#fce7e7] border border-[#e07a7a]/40 hover:brightness-110 shadow-lg'
        : 'wood-mahogany text-[#f6e8d2] border border-[#d4a853]/35 hover:border-[#f3d38b]/70 shadow-lg';

  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm tracking-wide transition-all duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${styleCls} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

interface WoodPanelProps {
  theme?: WoodTheme;
  className?: string;
  children: React.ReactNode;
}

export const WoodPanel: React.FC<WoodPanelProps> = ({
  theme = 'mahogany',
  className = '',
  children,
}) => {
  return (
    <div className={`${getWoodSurfaceClass(theme)} wood-frame-border rounded-2xl ${className}`}>
      {children}
    </div>
  );
};

export const PuzzleLogoEmblem: React.FC<{ size?: number }> = ({ size = 38 }) => (
  <div
    style={{ width: size, height: size }}
    className="relative rounded-xl metallic-btn-gold flex items-center justify-center shadow-lg shrink-0"
  >
    <svg viewBox="0 0 32 32" className="w-[64%] h-[64%] text-[#2a1007]" fill="currentColor">
      <path d="M13.5 3a3.5 3.5 0 0 1 3.45 2.95.5.5 0 0 0 .5.43H23a2 2 0 0 1 2 2v5.55a.5.5 0 0 0 .43.5A3.5 3.5 0 1 1 25.43 21a.5.5 0 0 0-.43.5V27a2 2 0 0 1-2 2h-5.55a.5.5 0 0 1-.5-.43 3.5 3.5 0 1 0-6.9 0 .5.5 0 0 1-.5.43H4a2 2 0 0 1-2-2v-5.55a.5.5 0 0 1 .43-.5 3.5 3.5 0 1 0 0-6.9.5.5 0 0 1-.43-.5V8.38a2 2 0 0 1 2-2h5.55a.5.5 0 0 0 .5-.43A3.5 3.5 0 0 1 13.5 3Z" />
    </svg>
  </div>
);
