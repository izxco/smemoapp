import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Crown,
  SlidersHorizontal,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { type NavItemConfig, type SectionId } from '@/shared/types/navigation';
import {
  PROFILE_PRESETS,
  type ProfilePreset,
  type ProfilePresetId,
  type StudentLevel,
} from '@/shared/data/profiles';
import type { PlanTier } from '@/shared/data/plans';
import { useSmemoTimer } from '@/core/platform/TimerContext';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import { cn } from '@/shared/lib/utils';
import { SmemoWordmark } from '@/shared/components/brand/BrandAssets';

interface TopHeaderProps {
  activeSection: SectionId;
  activeCustomTitle?: string | null;
  activeCustomEmoji?: string | null;
  navItems: NavItemConfig[];
  isDark: boolean;
  profile: ProfilePreset;
  studentLevel: StudentLevel;
  plan: PlanTier;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectHome: () => void;
  onOpenTimer: () => void;
  onQuickSwitchProfile: (id: ProfilePresetId) => void;
  onSwitchStudentLevel: (level: StudentLevel) => void;
  onOpenPlanModal: () => void;
  onOpenCustomize: () => void;
  onOpenSearch: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeSection,
  activeCustomTitle,
  activeCustomEmoji,
  navItems,
  isDark,
  profile,
  studentLevel,
  plan,
  soundEnabled,
  onToggleSound,
  onSelectHome,
  onOpenTimer,
  onQuickSwitchProfile,
  onSwitchStudentLevel,
  onOpenPlanModal,
  onOpenCustomize,
  onOpenSearch: _onOpenSearch,
}) => {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const timer = useSmemoTimer();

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
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--smemo-border-subtle)] bg-[var(--smemo-glass-bg)] px-4 pt-safe backdrop-blur-xl sm:px-6">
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

        {(activeCustomTitle || (currentNav && activeSection !== 'oggi')) && (
          <div className="flex min-w-0 items-center gap-2 lg:hidden">
            <span className="h-3.5 w-px bg-[var(--smemo-border)]" aria-hidden="true" />
            <span className="truncate text-xs font-semibold text-[var(--smemo-text-muted)]">
              {activeCustomTitle ? `${activeCustomEmoji ?? ''} ${activeCustomTitle}` : currentNav?.shortLabel}
            </span>
          </div>
        )}

        {(activeCustomTitle || currentNav) && (
          <div className="hidden min-w-0 items-center gap-3 lg:flex">
            <span className="rounded-full bg-[#FEC502] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#111111] shadow-[0_2px_10px_rgba(254,197,2,0.28)]">
              {activeCustomTitle ? `${activeCustomEmoji ?? ''} ${activeCustomTitle}` : currentNav?.label}
            </span>
            <span className="truncate text-xs text-[var(--smemo-text-muted)]">
              {activeCustomTitle
                ? 'Sezione personalizzata · Salvataggio locale'
                : currentNav?.tagline}
            </span>
          </div>
        )}
      </div>

      {/* Destra: Pill notifica timer attivo + audio + profilo */}
      <div className="flex items-center gap-1.5">
        {timer.isActive && (
          <button
            type="button"
            onClick={() => {
              playSmemoSound('pop');
              onOpenTimer();
            }}
            title={timer.running ? 'Timer in corso — clicca per aprire' : 'Timer in pausa — clicca per riprendere'}
            aria-label={`Timer attivo ${timer.formattedTime}`}
            className={cn(
              'smemo-spring-press inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-bold tabular-nums transition sm:px-3',
              timer.running
                ? 'border-[#111111]/20 bg-[#111113] text-white shadow-[0_4px_14px_rgba(0,0,0,0.2)] dark:border-[#FEC502]/60'
                : 'border-[var(--smemo-border-strong)] bg-white/75 text-[var(--smemo-text)] dark:bg-white/10'
            )}
          >
            <span
              className={cn('h-2 w-2 shrink-0 rounded-full', timer.running && 'animate-pulse')}
              style={{ backgroundColor: timer.dynamicColor }}
            />
            <Timer className="h-3.5 w-3.5 shrink-0" style={{ color: timer.dynamicColor }} />
            <span className="font-display text-[12px] leading-none">{timer.formattedTime}</span>
          </button>
        )}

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
            <div className="smemo-glass-card-strong absolute right-0 mt-2 w-[264px] max-w-[calc(100vw-2rem)] overflow-hidden shadow-xl">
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
                  {profile.id === 'studente' && (
                    <div className="mb-2 grid grid-cols-2 gap-1 rounded-full border border-[var(--smemo-border-subtle)] bg-black/[0.04] p-1 dark:bg-white/[0.06]">
                      {(
                        [
                          ['superiori', '🎒 Scuola'],
                          ['universita', '🎓 Uni'],
                        ] as const
                      ).map(([lvl, label]) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => onSwitchStudentLevel(lvl)}
                          className={cn(
                            'rounded-full py-1 text-[11px] font-bold transition',
                            studentLevel === lvl
                              ? 'bg-[#FEC502] text-[#111111]'
                              : 'text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]'
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onOpenPlanModal();
                    }}
                    className="mb-1.5 flex w-full items-center justify-between gap-2 rounded-full border border-[var(--smemo-border)] bg-white/60 px-3 py-1.5 text-xs font-semibold text-[var(--smemo-text)] backdrop-blur-sm transition hover:border-[#FEC502] dark:bg-white/[0.06]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Crown className="h-3.5 w-3.5 text-[#FEC502]" />
                      <span>Piano {plan === 'pro' ? 'Pro' : 'Base'}</span>
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                        plan === 'pro'
                          ? 'bg-[#FEC502] text-[#111111]'
                          : 'bg-black/8 text-[var(--smemo-text-muted)] dark:bg-white/12'
                      )}
                    >
                      {plan === 'pro' ? 'PRO' : 'Confronta'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onOpenCustomize();
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-2 text-xs font-semibold text-[var(--smemo-text)] transition hover:bg-[#111111] hover:text-[#FEC502]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Personalizza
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
