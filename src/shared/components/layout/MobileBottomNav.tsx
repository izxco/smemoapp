import React from 'react';
import {
  BookOpen,
  Calendar,
  LayoutGrid,
  Search,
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
  onOpenSearch: () => void;
  menuOpen: boolean;
  badgeCount: number;
  hidden?: boolean;
}

/**
 * Floating Pill Dock moderna per mobile (< lg):
 * Capsula scura frosted glass con tab attiva espansa a pillola (colori SMEMO)
 * e pulsante circolare Cerca staccato a destra in thumb-zone.
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeSection,
  navItems,
  onSelectDiario,
  onSelectNotesList,
  onSelectCalendar,
  onOpenMenu,
  onOpenSearch,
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
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-2.5 px-4 lg:hidden"
      style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}
    >
      <nav
        aria-label="Navigazione mobile"
        className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-[#111113]/88 p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl"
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
              aria-label={tab.label}
              title={tab.label}
              className={cn(
                'smemo-spring-press relative flex h-[44px] items-center justify-center rounded-full transition-all duration-300',
                tab.active
                  ? 'gap-1.5 bg-[#FEC502] px-4 text-[#111111] shadow-[0_4px_14px_rgba(254,197,2,0.32),inset_0_1px_0_rgba(255,255,255,0.45)]'
                  : 'w-[44px] text-white/75 hover:bg-white/10 hover:text-white'
              )}
            >
              <Icon className="h-[20px] w-[20px] shrink-0 stroke-[2.2]" />
              {tab.active && (
                <span className="font-display text-xs font-bold uppercase tracking-[0.03em]">
                  {tab.label}
                </span>
              )}
              {tab.badge && !tab.active && (
                <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full border border-[#111113] bg-[#E75792]" />
              )}
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={() => {
          playSmemoSound('pop');
          onOpenSearch();
        }}
        aria-label="Cerca nel diario"
        title="Cerca nel diario"
        className="smemo-spring-press pointer-events-auto flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#111113]/88 text-white shadow-[0_14px_38px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl transition-colors hover:bg-[#1e1f24]"
      >
        <Search className="h-[21px] w-[21px] stroke-[2.2]" />
      </button>
    </div>
  );
};
