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
        className="pointer-events-auto flex w-full max-w-[348px] items-center justify-between gap-1 rounded-full border border-[var(--smemo-border-strong)] bg-[var(--smemo-surface-elevated)]/92 p-1.5 shadow-[0_8px_28px_rgba(17,17,17,0.14)] backdrop-blur-xl dark:shadow-[0_10px_30px_rgba(0,0,0,0.6)]"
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
                'smemo-spring-press relative flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors',
                tab.active
                  ? 'bg-[#111111] text-[#FEC502] shadow-xs dark:bg-[#FEC502] dark:text-[#111111]'
                  : 'text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]'
              )}
            >
              <Icon className="h-[21px] w-[21px] shrink-0 stroke-[2.25]" />
              <span className={cn('truncate', !tab.active && 'text-[11px]')}>{tab.label}</span>
              {tab.badge && !tab.active && (
                <span className="absolute top-1.5 right-2 h-2.5 w-2.5 rounded-full border border-[#111111] bg-[#E75792]" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
