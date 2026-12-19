import React from 'react';
import {
  BookOpen,
  Calendar,
  LayoutGrid,
  Sun,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import type { NavItemConfig, SectionId } from '@/shared/types/navigation';
import { playSmemoSound } from '@/core/platform/smemoSounds';

interface MobileBottomNavProps {
  activeSection: SectionId;
  navItems: NavItemConfig[];
  onSelectDiario: () => void;
  onSelectNotesList: () => void;
  onSelectCalendar: () => void;
  onOpenMenu: () => void;
  menuOpen: boolean;
  badgeCount: number;
  hidden?: boolean;
}

/**
 * Floating Pill Tab Bar moderna per mobile (< lg):
 * Solo 4 destinazioni essenziali in thumb-zone:
 * Diario · Note (apre in vista lista pagine) · Calendario · Menu (full-screen)
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeSection,
  navItems,
  onSelectDiario,
  onSelectNotesList,
  onSelectCalendar,
  onOpenMenu,
  menuOpen,
  badgeCount,
  hidden = false,
}) => {
  if (hidden) return null;

  const hasNotes = navItems.some((n) => n.id === 'appunti');
  const hasCalendar = navItems.some((n) => n.id === 'calendario');
  const isOtherSection =
    activeSection !== 'oggi' &&
    activeSection !== 'appunti' &&
    activeSection !== 'calendario';

  const tabs: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    active: boolean;
    badge?: number;
    onClick: () => void;
  }[] = [
    {
      id: 'oggi',
      label: 'Diario',
      icon: Sun,
      active: !menuOpen && activeSection === 'oggi',
      onClick: onSelectDiario,
    },
    ...(hasNotes
      ? [
          {
            id: 'appunti',
            label: 'Note',
            icon: BookOpen,
            active: !menuOpen && activeSection === 'appunti',
            onClick: onSelectNotesList,
          },
        ]
      : []),
    ...(hasCalendar
      ? [
          {
            id: 'calendario',
            label: 'Agenda',
            icon: Calendar,
            active: !menuOpen && activeSection === 'calendario',
            onClick: onSelectCalendar,
          },
        ]
      : []),
    {
      id: 'menu',
      label: 'Menu',
      icon: LayoutGrid,
      active: menuOpen || isOtherSection,
      badge: badgeCount > 0 ? badgeCount : undefined,
      onClick: onOpenMenu,
    },
  ];

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 lg:hidden"
      style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}
    >
      <nav
        aria-label="Navigazione mobile"
        className="pointer-events-auto flex w-full max-w-[356px] items-center justify-between gap-1 rounded-full border border-[var(--smemo-border-strong)] bg-[var(--smemo-surface-elevated)]/92 px-2.5 py-1.5 shadow-[0_8px_28px_rgba(17,17,17,0.14)] backdrop-blur-xl dark:shadow-[0_10px_30px_rgba(0,0,0,0.6)]"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playSmemoSound('pop');
                tab.onClick();
              }}
              aria-current={tab.active ? 'page' : undefined}
              className={cn(
                'smemo-spring-press group/tab relative flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-full px-2 py-2 text-xs font-semibold transition-colors',
                tab.active
                  ? 'text-[#FEC502] dark:text-[#111111]'
                  : 'text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]'
              )}
            >
              {/* Halo pillola inclinata stile dock di Quizzone */}
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-x-1 inset-y-0.5 rounded-xl transition-all duration-300',
                  tab.active
                    ? '-skew-x-12 border border-[#111111] bg-[#111111] opacity-100 shadow-[2px_2px_0px_rgba(231,87,146,0.5)] dark:bg-[#FEC502] dark:shadow-[2px_2px_0px_rgba(255,255,255,0.28)]'
                    : 'scale-90 bg-[#FEC502]/0 opacity-0 group-hover/tab:scale-100 group-hover/tab:bg-[#FEC502]/20 group-hover/tab:opacity-100'
                )}
              />
              <span
                className={cn(
                  'relative z-10 inline-flex items-center justify-center transition-transform duration-300',
                  tab.active
                    ? '-translate-y-0.5 scale-110 -rotate-3'
                    : 'group-hover/tab:-translate-y-0.5 group-hover/tab:rotate-6'
                )}
              >
                <Icon className="h-[20px] w-[20px] shrink-0 stroke-[2.25]" />
              </span>
              <span className={cn('relative z-10 truncate', !tab.active && 'text-[11px]')}>
                {tab.label}
              </span>
              {tab.badge && !tab.active && (
                <span className="absolute top-1 right-2.5 z-20 h-2 w-2 rounded-full border border-[#111111] bg-[#E75792]" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
