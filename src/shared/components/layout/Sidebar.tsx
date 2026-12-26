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
import type { CustomSectionDoc } from '@/core/db/types';
import { type NavItemConfig, type SectionId } from '@/shared/types/navigation';
import type { PlanTier } from '@/shared/data/plans';
import { SMEMO_THEMES, type SmemoThemeId } from '@/shared/data/brandCopy';
import {
  BrandBurstTrio,
  SmemoWordmark,
} from '@/shared/components/brand/BrandAssets';
import {
  ModuleStickerIcon,
  ScallopedBadge,
} from '@/shared/components/brand/SmemoStickers';
import { playSmemoSound } from '@/core/platform/smemoSounds';

interface SidebarProps {
  activeSection: SectionId;
  activeCustomSectionId: string | null;
  customSections: CustomSectionDoc[];
  plan: PlanTier;
  navItems: NavItemConfig[];
  onSelectSection: (section: SectionId) => void;
  onSelectCustomSection: (id: string) => void;
  onOpenPlanModal: () => void;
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
  activeCustomSectionId,
  customSections,
  plan,
  navItems,
  onSelectSection,
  onSelectCustomSection,
  onOpenPlanModal,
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
        <aside className="flex h-full w-64 flex-col border-r border-[var(--smemo-border-subtle)] bg-[var(--smemo-sidebar-bg)] text-[var(--smemo-sidebar-text)] pt-safe pb-safe backdrop-blur-xl transition-colors duration-150">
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
                'flex w-full items-center justify-between rounded-full border px-3.5 py-2 text-xs font-medium transition-colors',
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
              const isActive = !activeCustomSectionId && activeSection === item.id;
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
                    'smemo-spring-press group flex w-full items-center justify-between rounded-full px-3 py-2 text-sm font-medium transition-colors',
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

            {customSections.length > 0 && (
              <div className="pt-2">
                <div className="mb-1 px-3 text-[10px] font-bold uppercase tracking-wider opacity-60">
                  Le tue sezioni
                </div>
                {customSections.map((cs) => {
                  const isActive = activeCustomSectionId === cs.id;
                  return (
                    <button
                      key={cs.id}
                      type="button"
                      onClick={() => {
                        playSmemoSound('pop');
                        onSelectCustomSection(cs.id);
                      }}
                      className={cn(
                        'smemo-spring-press group flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-[var(--smemo-sidebar-active-bg)] font-semibold text-[var(--smemo-sidebar-active-text)]'
                          : isDarkSidebar
                            ? 'text-white/80 hover:bg-white/10 hover:text-white'
                            : 'text-[var(--smemo-sidebar-text)]/80 hover:bg-black/5 hover:text-[var(--smemo-sidebar-text)]'
                      )}
                    >
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-black/15 text-sm"
                        style={{ backgroundColor: cs.accentColor }}
                      >
                        {cs.emoji}
                      </span>
                      <span className="truncate">{cs.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </nav>

          <div className="border-t border-current/10 px-4 py-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
                Temi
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
              onClick={onOpenPlanModal}
              className={cn(
                'flex w-full items-center justify-between rounded-full px-3 py-2 text-xs font-medium transition-colors',
                isDarkSidebar
                  ? 'bg-white/8 hover:bg-white/14'
                  : 'bg-black/[0.04] hover:bg-black/[0.08]'
              )}
            >
              <span>Piano {plan === 'pro' ? 'Pro' : 'Base'}</span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                  plan === 'pro'
                    ? 'bg-[#FEC502] text-[#111111]'
                    : 'bg-black/10 text-current dark:bg-white/15'
                )}
              >
                {plan === 'pro' ? 'PRO' : 'BASE'}
              </span>
            </button>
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

      {/* Menu Mobile: Bottom Sheet Slider all'80% dello schermo (< lg) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[90] flex flex-col justify-end lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu completo SMEMO"
        >
          {/* Backdrop sfocato chiudibile con tap */}
          <div
            className="smemo-backdrop-in absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />

          {/* Slider 80% altezza */}
          <div className="smemo-grid-bg smemo-sheet-up relative z-10 flex h-[80dvh] w-full flex-col overflow-hidden rounded-t-[30px] border-t border-[var(--smemo-border-strong)] text-[var(--smemo-text)] shadow-[0_-18px_48px_rgba(0,0,0,0.28)]">
            {/* Drag handle + intestazione compatta */}
            <div className="flex shrink-0 flex-col items-center border-b border-[var(--smemo-border-subtle)] bg-[var(--smemo-glass-bg)] px-4 pt-2.5 pb-3 backdrop-blur-xl">
              <div className="mb-2 h-1.5 w-11 rounded-full bg-black/15 dark:bg-white/25" />
              <div className="flex w-full items-center justify-between">
                <SmemoWordmark variant={isDarkPage ? 'white' : 'black'} size="sm" />
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Chiudi menu"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--smemo-border)] bg-[var(--smemo-bg)] text-[var(--smemo-text)] active:scale-95"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            {/* Contenuto scrollabile del bottom sheet */}
            <div className="flex-1 space-y-5 overflow-y-auto px-4 pt-4 pb-8">
              {/* Barra ricerca rapida */}
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onOpenSearch();
                }}
                className={cn(
                  'smemo-glass-card flex w-full items-center gap-3 !rounded-full px-4 py-2.5 text-left text-sm',
                  isDarkPage ? 'text-zinc-300' : 'text-[var(--smemo-text-muted)]'
                )}
              >
                <Search className="h-4 w-4 shrink-0" />
                <span className="truncate">Cerca nel diario...</span>
              </button>

              {/* 1. 3 card grandi in primo piano: centrate e leggermente inclinate a ventaglio */}
              {(() => {
                const primaryIds: SectionId[] = ['appunti', 'kanban', 'calendario'];
                const primaryItems = primaryIds
                  .map((id) => navItems.find((n) => n.id === id))
                  .filter((n): n is NavItemConfig => Boolean(n));
                const shopItem = navItems.find((n) => n.id === 'shop');
                const bubbleItems = navItems.filter(
                  (n) => !primaryIds.includes(n.id) && n.id !== 'shop'
                );
                const tiltClasses = [
                  '-rotate-[4deg] translate-y-2',
                  'rotate-0 -translate-y-1 z-10',
                  'rotate-[4deg] translate-y-2',
                ];

                return (
                  <>
                    {primaryItems.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
                          In primo piano
                        </div>
                        <div className="flex items-stretch justify-center gap-1.5 px-1 pt-2 pb-3 sm:gap-3">
                          {primaryItems.map((item, idx) => {
                            const isActive = !activeCustomSectionId && activeSection === item.id;
                            const badge = getBadge(item.id);
                            return (
                              <div
                                key={item.id}
                                style={{ animationDelay: `${110 + idx * 70}ms` }}
                                className={cn(
                                  'smemo-fan-in flex w-[31%] max-w-[144px] min-w-[100px]',
                                  idx === 1 && 'z-10'
                                )}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSmemoSound('pop');
                                    onSelectSection(item.id);
                                    onCloseMobile();
                                  }}
                                  className={cn(
                                    'smemo-spring-card relative flex h-[176px] w-full flex-col justify-between overflow-hidden p-3 text-left transition-transform duration-300 ease-out hover:z-20 hover:rotate-0 hover:scale-[1.03] active:scale-[0.96]',
                                    tiltClasses[idx] ?? 'rotate-0',
                                    isActive
                                      ? 'rounded-[24px] border border-[#111111]/15 bg-[#FEC502] text-[#111111] shadow-[0_10px_28px_rgba(254,197,2,0.34)]'
                                      : 'smemo-glass-card !rounded-[24px] text-[var(--smemo-text)]'
                                  )}
                                >
                                  <div className="flex w-full items-start justify-between">
                                    <ModuleStickerIcon section={item.id} className="h-11 w-11" />
                                    {badge && (
                                      <ScallopedBadge
                                        variant={badge.variant}
                                        size="sm"
                                        value={badge.text}
                                        tilt={idx % 2 === 0 ? 'right' : 'left'}
                                      />
                                    )}
                                  </div>
                                  <div className="space-y-0.5">
                                    <div className="font-display text-sm uppercase leading-tight">
                                      {item.shortLabel}
                                    </div>
                                    <p
                                      className={cn(
                                        'line-clamp-2 text-[10px] leading-snug',
                                        isActive
                                          ? 'text-[#111111]/80'
                                          : isDarkPage
                                            ? 'text-zinc-400'
                                            : 'text-[var(--smemo-text-muted)]'
                                      )}
                                    >
                                      {item.tagline}
                                    </p>
                                  </div>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 2. Bolle circolari in carosello orizzontale su 1 sola fila */}
                    {bubbleItems.length > 0 && (
                      <div className="space-y-2.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
                          Strumenti rapidi
                        </div>
                        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory flex-nowrap items-start gap-4 overflow-x-auto px-4 pb-2">
                          {bubbleItems.map((item, idx) => {
                            const isActive = !activeCustomSectionId && activeSection === item.id;
                            const badge = getBadge(item.id);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  playSmemoSound('pop');
                                  onSelectSection(item.id);
                                  onCloseMobile();
                                }}
                                style={{ animationDelay: `${180 + idx * 45}ms` }}
                                className="smemo-bubble-in smemo-spring-press flex w-[72px] shrink-0 snap-start flex-col items-center gap-1.5 text-center"
                              >
                                <span
                                  className={cn(
                                    'relative flex h-[64px] w-[64px] items-center justify-center rounded-full transition',
                                    isActive
                                      ? 'border border-[#111111]/20 bg-[#FEC502] shadow-[0_8px_20px_rgba(254,197,2,0.34)]'
                                      : 'smemo-glass-card !rounded-full'
                                  )}
                                >
                                  <ModuleStickerIcon section={item.id} className="h-8 w-8" />
                                  {badge && (
                                    <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-[#111111]/20 bg-[#E75792] px-1 text-[10px] font-bold text-white">
                                      {badge.text}
                                    </span>
                                  )}
                                </span>
                                <span className="font-display text-[10px] font-bold uppercase tracking-wide text-[var(--smemo-text)]">
                                  {item.shortLabel}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 3. Smemo Shop a parte */}
                    {shopItem && (
                      <button
                        type="button"
                        onClick={() => {
                          playSmemoSound('pop');
                          onSelectSection(shopItem.id);
                          onCloseMobile();
                        }}
                        className={cn(
                          'smemo-spring-card flex w-full items-center justify-between gap-3 p-4 text-left',
                          !activeCustomSectionId && activeSection === shopItem.id
                            ? 'rounded-[24px] border border-[#111111]/20 bg-[#FEC502] text-[#111111]'
                            : 'smemo-glass-card smemo-glass-tint-yellow text-[var(--smemo-text)]'
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#111111]/15 bg-[#FEC502] text-[#111111]">
                            <ShoppingBag className="h-6 w-6" />
                          </span>
                          <div className="min-w-0">
                            <div className="font-display text-base uppercase leading-tight">
                              {shopItem.label}
                            </div>
                            <p className="truncate text-xs text-[var(--smemo-text-muted)]">
                              Store ufficiale smemoranda.it
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#111111] px-3 py-1 text-[10px] font-bold uppercase text-[#FEC502]">
                          Apri
                        </span>
                      </button>
                    )}
                  </>
                );
              })()}

              {customSections.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
                    Le tue sezioni
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {customSections.map((cs) => {
                      const isActive = activeCustomSectionId === cs.id;
                      return (
                        <button
                          key={cs.id}
                          type="button"
                          onClick={() => {
                            playSmemoSound('pop');
                            onSelectCustomSection(cs.id);
                            onCloseMobile();
                          }}
                          className={cn(
                            'smemo-spring-card flex items-center gap-2.5 p-3.5 text-left',
                            isActive
                              ? 'rounded-[22px] border border-[#111111]/15 bg-[#FEC502] text-[#111111]'
                              : 'smemo-glass-card text-[var(--smemo-text)]'
                          )}
                        >
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/15 text-lg"
                            style={{ backgroundColor: cs.accentColor }}
                          >
                            {cs.emoji}
                          </span>
                          <span className="font-display truncate text-sm uppercase">
                            {cs.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selettore Temi */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
                    Temi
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
                          'smemo-glass-card flex items-center gap-2.5 !rounded-2xl px-3 py-2.5 text-left transition',
                          selected
                            ? isDarkPage
                              ? 'text-[#fafafa] ring-2 ring-[#FEC502]'
                              : 'text-[#111111] ring-2 ring-[#111111]'
                            : 'text-[var(--smemo-text)] opacity-85 hover:opacity-100'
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
                    'smemo-glass-card flex items-center justify-center gap-2 !rounded-full px-3 py-3 text-xs font-semibold text-[var(--smemo-text)]'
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
                    'smemo-glass-card flex items-center justify-center gap-2 !rounded-full px-3 py-3 text-xs font-semibold text-[var(--smemo-text)]'
                  )}
                >
                  <Settings className="h-4 w-4" />
                  <span>Backup & Dati</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
