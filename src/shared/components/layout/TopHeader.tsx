import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Search,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { type NavItemConfig, type SectionId } from '@/shared/types/navigation';
import {
  PROFILE_PRESETS,
  type ProfilePreset,
  type ProfilePresetId,
} from '@/shared/data/profiles';
import { cn } from '@/shared/lib/utils';
import {
  SmemoWordmark,
  TricolorBar,
} from '@/shared/components/brand/BrandAssets';

interface TopHeaderProps {
  activeSection: SectionId;
  navItems: NavItemConfig[];
  isDark: boolean;
  profile: ProfilePreset;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectHome: () => void;
  onQuickSwitchProfile: (id: ProfilePresetId) => void;
  onOpenCustomize: () => void;
  onOpenSearch: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeSection,
  navItems,
  isDark,
  profile,
  soundEnabled,
  onToggleSound,
  onSelectHome,
  onQuickSwitchProfile,
  onOpenCustomize,
  onOpenSearch,
}) => {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentNav = navItems.find((n) => n.id === activeSection) ?? navItems[0];

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [profileMenuOpen]);

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--smemo-border-subtle)] bg-[var(--smemo-surface-elevated)]/90 px-4 pt-safe backdrop-blur-md sm:px-6">
      {/* Sinistra: Mobile Logo SMEMO pulito + contesto sezione | Desktop sezione attiva */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onSelectHome}
          className="flex shrink-0 items-center focus:outline-none lg:hidden"
          aria-label="Torna a Smemo Diario"
        >
          <SmemoWordmark variant={isDark ? 'white' : 'black'} size="sm" />
        </button>

        {currentNav && activeSection !== 'oggi' && (
          <div className="flex min-w-0 items-center gap-2 lg:hidden">
            <span className="h-3.5 w-px bg-[var(--smemo-border)]" aria-hidden="true" />
            <span className="truncate text-xs font-semibold text-[var(--smemo-text-muted)]">
              {currentNav.shortLabel}
            </span>
          </div>
        )}

        {currentNav && (
          <div className="hidden min-w-0 items-center gap-3 lg:flex">
            <span className="rounded-md border border-[#111111]/80 bg-[#FEC502] px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-[#111111]">
              {currentNav.label}
            </span>
            <span className="truncate text-xs text-[var(--smemo-text-muted)]">
              {currentNav.tagline}
            </span>
          </div>
        )}
      </div>

      {/* Destra: Azioni essenziali con target touch 36px/40px puliti */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenSearch}
          className="smemo-spring-press flex h-9 w-9 items-center justify-center rounded-full text-[var(--smemo-text)] transition hover:bg-black/5 dark:hover:bg-white/10 lg:hidden"
          aria-label="Cerca nel diario"
        >
          <Search className="h-[18px] w-[18px]" />
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Disattiva effetti sonori' : 'Attiva effetti sonori'}
          title={soundEnabled ? 'Audio tattile attivo (clicca per disattivare)' : 'Attiva audio tattile'}
          className={cn(
            'smemo-spring-press flex h-9 w-9 items-center justify-center rounded-full border transition-colors',
            soundEnabled
              ? 'border-[#111111] bg-[#FEC502] text-[#111111] shadow-[1px_1px_0px_#111111] dark:border-[#FEC502]'
              : 'border-[var(--smemo-border)] bg-[var(--smemo-bg)] text-[var(--smemo-text-muted)] hover:border-[var(--smemo-border-strong)] hover:text-[var(--smemo-text)]'
          )}
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
        </button>

        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((o) => !o)}
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            className={cn(
              'flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-left transition-colors',
              profileMenuOpen
                ? 'border-[var(--smemo-ink)] bg-[#FEC502] text-[#111111]'
                : 'border-[var(--smemo-border)] bg-[var(--smemo-bg)] hover:border-[var(--smemo-border-strong)]'
            )}
          >
            <span className="text-sm leading-none">{profile.emoji}</span>
            <span className="hidden text-xs font-semibold sm:inline">{profile.shortLabel}</span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 opacity-70 transition-transform duration-150',
                profileMenuOpen && 'rotate-180'
              )}
            />
          </button>

          {profileMenuOpen && (
            <div className="smemo-paper-card absolute right-0 mt-2 w-[264px] max-w-[calc(100vw-2rem)] overflow-hidden bg-[var(--smemo-surface-elevated)] shadow-lg">
              <TricolorBar className="h-[3px]" />
              <div className="p-2">
                <div className="mb-1.5 px-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
                  Profilo interfaccia
                </div>
                <div className="space-y-0.5">
                  {PROFILE_PRESETS.map((p) => {
                    const active = p.id === profile.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onQuickSwitchProfile(p.id);
                          setProfileMenuOpen(false);
                        }}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium transition',
                          active
                            ? 'bg-[#FEC502] font-bold text-[#111111]'
                            : 'hover:bg-black/5 dark:hover:bg-white/8'
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <span>{p.emoji}</span>
                          <span>{p.label}</span>
                        </span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2 border-t border-[var(--smemo-border-subtle)] pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onOpenCustomize();
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-2 text-xs font-semibold text-[var(--smemo-text)] transition hover:bg-[#111111] hover:text-[#FEC502]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Personalizza moduli
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
