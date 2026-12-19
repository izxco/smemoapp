import React, { useEffect } from 'react';
import {
  BookOpen,
  Calendar,
  GraduationCap,
  Kanban,
  Layers,
  Library,
  PenTool,
  Search,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { type NavItemConfig, type SectionId } from '@/shared/types/navigation';
import { SMEMO_THEMES, type SmemoThemeId } from '@/shared/data/brandCopy';
import {
  BrandBurstTrio,
  SmemoWordmark,
  TricolorBar,
} from '@/shared/components/brand/BrandAssets';
import {
  ModuleStickerIcon,
  ScallopedBadge,
} from '@/shared/components/brand/SmemoStickers';
import { playSmemoSound } from '@/core/platform/smemoSounds';

interface SidebarProps {
  activeSection: SectionId;
  navItems: NavItemConfig[];
  onSelectSection: (section: SectionId) => void;
  theme: SmemoThemeId;
  onChangeTheme: (theme: SmemoThemeId) => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onOpenCustomize: () => void;
  dueFlashcardsCount: number;
  activeExamsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const sectionIconMap: Record<SectionId, React.ComponentType<{ className?: string }>> = {
  oggi: Sun,
  appunti: BookOpen,
  lavagna: PenTool,
  kanban: Kanban,
  libretto: GraduationCap,
  calendario: Calendar,
  timer: Timer,
  flashcard: Layers,
  archivio: Library,
  shop: ShoppingBag,
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  navItems,
  onSelectSection,
  theme,
  onChangeTheme,
  onOpenSearch,
  onOpenSettings,
  onOpenCustomize,
  dueFlashcardsCount,
  activeExamsCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const isDarkSidebar = theme === 'blu-smemo' || theme === 'dark-punk';
  const isDarkPage = theme === 'dark-punk';
  const wordmarkVariant = isDarkSidebar ? 'white' : 'black';

  // Chiude menu full-screen con Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [mobileOpen, onCloseMobile]);

  const getBadge = (id: SectionId) => {
    if (id === 'flashcard' && dueFlashcardsCount > 0) {
      return { text: String(dueFlashcardsCount), color: 'bg-[#E75792] text-white', variant: 'pink' as const };
    }
    if (id === 'kanban' && activeExamsCount > 0) {
      return { text: String(activeExamsCount), color: 'bg-[#FEC502] text-[#111111]', variant: 'yellow' as const };
    }
    return null;
  };

  return (
    <>
      {/* Sidebar Desktop (invariata e pulita) */}
      <div className="hidden h-full lg:block">
        <aside className="flex h-full w-64 flex-col border-r border-[var(--smemo-border)] bg-[var(--smemo-sidebar-bg)] text-[var(--smemo-sidebar-text)] pt-safe pb-safe transition-colors duration-150">
          <div className="flex items-center justify-between px-6 pt-5 pb-4">
            <button
              type="button"
              onClick={() => onSelectSection('oggi')}
              className="flex items-center gap-2.5 text-left focus:outline-none"
            >
              <SmemoWordmark
                variant={wordmarkVariant}
                size="md"
                showTricolor={theme === 'dark-punk'}
              />
            </button>
          </div>

          <div className="px-4 pb-4">
            <button
              type="button"
              onClick={onOpenSearch}
              className={cn(
                'flex w-full items-center justify-between rounded-md border px-3 py-2 text-xs font-medium transition-colors',
                isDarkSidebar
                  ? 'border-white/15 bg-white/8 text-white/90 hover:bg-white/14'
                  : 'border-[var(--smemo-border)] bg-[var(--smemo-bg)] text-[var(--smemo-text-muted)] hover:border-[var(--smemo-border-strong)] hover:text-[var(--smemo-text)]'
              )}
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5 opacity-75" />
                <span>Cerca nel diario...</span>
              </span>
              <kbd
                className={cn(
                  'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                  isDarkSidebar
                    ? 'bg-white/15 text-white'
                    : 'bg-black/5 text-[var(--smemo-text-muted)]'
                )}
              >
                Ctrl K
              </kbd>
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-1">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              const badge = getBadge(item.id);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playSmemoSound('pop');
                    onSelectSection(item.id);
                  }}
                  className={cn(
                    'smemo-spring-press group flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[var(--smemo-sidebar-active-bg)] font-semibold text-[var(--smemo-sidebar-active-text)]'
                      : isDarkSidebar
                        ? 'text-white/80 hover:bg-white/10 hover:text-white'
                        : 'text-[var(--smemo-sidebar-text)]/80 hover:bg-black/5 hover:text-[var(--smemo-sidebar-text)]'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <ModuleStickerIcon
                      section={item.id}
                      className="h-6 w-6 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3"
                    />
                    <span>{item.label}</span>
                  </span>
                  {badge && (
                    <span
                      className={cn(
                        'rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none',
                        badge.color
                      )}
                    >
                      {badge.text}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="border-t border-current/10 px-4 py-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
                Copertina
              </span>
              <span
                className={cn(
                  'inline-flex items-center rounded-md px-1 py-0.5',
                  theme === 'blu-smemo' && 'bg-white/90'
                )}
              >
                <BrandBurstTrio iconClassName="w-3 h-3" />
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {SMEMO_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  title={`${t.label} — ${t.description}`}
                  onClick={() => onChangeTheme(t.id)}
                  className={cn(
                    'relative flex h-8 items-center justify-center rounded-md border transition',
                    theme === t.id
                      ? isDarkSidebar
                        ? 'border-[#FEC502] ring-1 ring-[#FEC502]'
                        : 'border-[#111111] ring-1 ring-[#111111]'
                      : 'border-black/15 opacity-80 hover:opacity-100'
                  )}
                  style={{ backgroundColor: t.swatchBg }}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: t.swatchAccent }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 border-t border-current/10 px-4 py-4">
            <button
              type="button"
              onClick={onOpenCustomize}
              className={cn(
                'flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors',
                isDarkSidebar
                  ? 'bg-white/8 hover:bg-white/14'
                  : 'bg-black/[0.04] hover:bg-black/[0.08]'
              )}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Profilo & Moduli</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className={cn(
                'flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-medium transition-colors',
                isDarkSidebar
                  ? 'bg-white/8 hover:bg-white/14'
                  : 'bg-black/[0.04] hover:bg-black/[0.08]'
              )}
            >
              <span className="flex items-center gap-2">
                <Settings className="h-3.5 w-3.5" />
                <span>Backup & Dati</span>
              </span>
              <span className="rounded bg-[#FEC502] px-1.5 py-0.5 text-[10px] font-bold text-[#111111]">
                LOCAL
              </span>
            </button>
          </div>
        </aside>
      </div>

      {/* Menu Mobile a Tutto Schermo (< lg) */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu completo SMEMO"
          className="smemo-grid-bg fixed inset-0 z-[90] flex flex-col overflow-hidden text-[var(--smemo-text)] lg:hidden"
        >
          <TricolorBar className="h-[3px]" />

          {/* Intestazione full-screen */}
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--smemo-border-subtle)] bg-[var(--smemo-surface-elevated)]/95 px-4 pt-safe backdrop-blur-md">
            <SmemoWordmark variant={isDarkPage ? 'white' : 'black'} size="sm" />
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Chiudi menu"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--smemo-border)] bg-[var(--smemo-bg)] text-[var(--smemo-text)] active:scale-95"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Contenuto scrollabile full-screen */}
          <div className="flex-1 space-y-6 overflow-y-auto p-4 pb-8">
            {/* Barra ricerca rapida */}
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenSearch();
              }}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm',
                isDarkPage
                  ? 'border-white/15 bg-[#16181f] text-zinc-400'
                  : 'border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text-muted)]'
              )}
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate">Cerca nel diario...</span>
            </button>

            {/* Griglia 2 colonne di tutti i moduli attivi */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
                I tuoi moduli
              </div>
              <div className="grid grid-cols-2 gap-3">
                {navItems.map((item, idx) => {
                  const isActive = activeSection === item.id;
                  const badge = getBadge(item.id);
                  const stripeColors = ['#FEC502', '#23B5D7', '#E75792'];
                  const stripe = stripeColors[idx % stripeColors.length];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        playSmemoSound('pop');
                        onSelectSection(item.id);
                        onCloseMobile();
                      }}
                      style={{ animationDelay: `${idx * 30}ms` }}
                      className={cn(
                        'smemo-pop-in smemo-spring-card relative flex flex-col items-start overflow-hidden rounded-lg border p-3.5 text-left',
                        isActive
                          ? 'border-[#111111] bg-[#FEC502] text-[#111111]'
                          : isDarkPage
                            ? 'border-white/14 bg-[#16181f] text-[#fafafa]'
                            : 'border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)]'
                      )}
                    >
                      {!isActive && (
                        <span
                          className="absolute inset-x-0 top-0 h-1"
                          style={{ backgroundColor: stripe }}
                        />
                      )}
                      <div className="flex w-full items-center justify-between pt-0.5">
                        <ModuleStickerIcon section={item.id} className="h-12 w-12" />
                        {badge && (
                          <ScallopedBadge
                            variant={badge.variant}
                            size="sm"
                            value={badge.text}
                            tilt={idx % 2 === 0 ? 'right' : 'left'}
                          />
                        )}
                      </div>
                      <div className="font-display mt-3 w-full truncate text-[15px] uppercase leading-tight">
                        {item.label}
                      </div>
                      <p
                        className={cn(
                          'mt-1 line-clamp-2 text-[11px] leading-snug',
                          isActive
                            ? 'text-[#111111]/80'
                            : isDarkPage
                              ? 'text-zinc-400'
                              : 'text-[var(--smemo-text-muted)]'
                        )}
                      >
                        {item.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selettore Copertina */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
                  Copertina SMEMO
                </span>
                <BrandBurstTrio iconClassName="w-3.5 h-3.5" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {SMEMO_THEMES.map((t) => {
                  const selected = theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onChangeTheme(t.id)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition',
                        isDarkPage
                          ? selected
                            ? 'border-[#FEC502] bg-[#16181f] text-[#fafafa] ring-1 ring-[#FEC502]'
                            : 'border-white/14 bg-[#121318] text-zinc-300'
                          : selected
                            ? 'border-[#111111] bg-white text-[#111111] ring-1 ring-[#111111]'
                            : 'border-[var(--smemo-border)] bg-white/85 text-[var(--smemo-text)]'
                      )}
                    >
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-black/20"
                        style={{ backgroundColor: t.swatchBg }}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-black/15"
                          style={{ backgroundColor: t.swatchAccent }}
                        />
                      </span>
                      <span className="truncate text-xs font-semibold">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Azioni Profilo & Backup */}
            <div className="grid grid-cols-2 gap-3 pb-safe">
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onOpenCustomize();
                }}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-xs font-semibold',
                  isDarkPage
                    ? 'border-white/14 bg-[#16181f] text-[#fafafa]'
                    : 'border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)]'
                )}
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Profilo & Moduli</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onOpenSettings();
                }}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-xs font-semibold',
                  isDarkPage
                    ? 'border-white/14 bg-[#16181f] text-[#fafafa]'
                    : 'border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)]'
                )}
              >
                <Settings className="h-4 w-4" />
                <span>Backup & Dati</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
