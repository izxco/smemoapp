import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Backpack,
  BookOpen,
  Calendar,
  ExternalLink,
  Globe,
  LayoutGrid,
  Newspaper,
  NotebookPen,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Tag,
  WifiOff,
} from 'lucide-react';
import { openExternalUrl } from '@/core/platform/externalBrowser';
import { useIsDesktopViewport } from '@/core/platform/useMobileViewport';
import { playSmemoSound } from '@/core/platform/smemoSounds';

const SMEMORANDA_HOME_URL = 'https://smemoranda.it/';

interface ShopCategory {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  url: string;
  accent: string;
  accentText: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SHOP_CATEGORIES: ShopCategory[] = [
  {
    id: 'diari',
    label: 'Diari & Agende',
    shortLabel: 'Diari',
    description: '16 mesi, 12 mesi e Agenda del Professore',
    url: 'https://smemoranda.it/diari-agende/',
    accent: '#FEC502',
    accentText: '#111111',
    icon: BookOpen,
  },
  {
    id: 'all-black',
    label: 'All Black 2027',
    shortLabel: 'All Black',
    description: "L'edizione total black iconica della Smemo",
    url: 'https://smemoranda.it/smemo-all-black-2027/',
    accent: '#E75792',
    accentText: '#FFFFFF',
    icon: Sparkles,
  },
  {
    id: 'zaini',
    label: 'Zaini & Astucci',
    shortLabel: 'Zaini',
    description: 'Stile e organizzazione per ogni giorno',
    url: 'https://smemoranda.it/zaini-astucci-stile-ogni-giorno/',
    accent: '#23B5D7',
    accentText: '#111111',
    icon: Backpack,
  },
  {
    id: 'quaderni',
    label: 'Quaderni Smemo',
    shortLabel: 'Quaderni',
    description: 'Quaderni originali e inconfondibili',
    url: 'https://smemoranda.it/smemo-quaderni-originali-inconfondibili/',
    accent: '#E75792',
    accentText: '#FFFFFF',
    icon: NotebookPen,
  },
  {
    id: 'calendari',
    label: 'Calendari',
    shortLabel: 'Calendari',
    description: 'Calendari da muro e da scrivania 2027',
    url: 'https://smemoranda.it/calendari-smemo/',
    accent: '#FEC502',
    accentText: '#111111',
    icon: Calendar,
  },
  {
    id: 'accessori',
    label: 'Accessori',
    shortLabel: 'Accessori',
    description: 'Cartoleria, gadget e idee regalo Smemo',
    url: 'https://smemoranda.it/accessori-smemo/',
    accent: '#23B5D7',
    accentText: '#111111',
    icon: Tag,
  },
];

const SPECIAL_LINKS = [
  {
    id: 'next-2027',
    label: 'Smemo Next 2027',
    url: 'https://smemoranda.it/smemo-next-2027/',
    icon: Sparkles,
  },
  {
    id: 'octopus-2027',
    label: 'Smemo Octopus 2027',
    url: 'https://smemoranda.it/smemo-octopus-2027/',
    icon: Sparkles,
  },
  {
    id: 'blog',
    label: 'Blog & Novità',
    url: 'https://smemoranda.it/blog/',
    icon: Newspaper,
  },
];

type ShopViewMode = 'vetrina' | 'web';

export const ShopModule: React.FC = () => {
  const isDesktop = useIsDesktopViewport();
  const [userPreferredMode, setUserPreferredMode] = useState<ShopViewMode | null>(null);
  const viewMode: ShopViewMode = userPreferredMode ?? (isDesktop ? 'web' : 'vetrina');

  const [currentUrl, setCurrentUrl] = useState(SMEMORANDA_HOME_URL);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleReload = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const handleSelectWebUrl = (url: string) => {
    setCurrentUrl(url);
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const handleSwitchMode = (mode: ShopViewMode) => {
    playSmemoSound('pop');
    setUserPreferredMode(mode);
    if (mode === 'web') {
      setLoading(true);
      setReloadKey((k) => k + 1);
    }
  };

  return (
    <div
      className={`flex h-full w-full flex-col overflow-hidden bg-[var(--smemo-surface-elevated)] lg:mx-auto lg:h-[calc(100dvh-108px)] lg:max-w-7xl lg:rounded-lg lg:border lg:border-[var(--smemo-border)] ${
        viewMode === 'web' ? 'pb-[calc(var(--safe-bottom)+76px)] lg:pb-0' : ''
      }`}
    >
      {/* Toolbar compatta su singola riga */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-3 sm:h-12 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#FEC502] text-[#111111]">
            <ShoppingBag className="h-3.5 w-3.5" />
          </span>
          <div className="flex min-w-0 items-baseline gap-2">
            <h1 className="font-display shrink-0 text-sm uppercase leading-none text-[var(--smemo-text)] sm:text-base">
              SMEMO SHOP
            </h1>
            <span className="hidden truncate text-[11px] text-[var(--smemo-text-muted)] sm:inline">
              smemoranda.it
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Switch Vetrina / Sito integrato */}
          <div
            className="inline-flex h-8 items-center rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-0.5"
            role="tablist"
            aria-label="Modalità visualizzazione shop"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'vetrina'}
              onClick={() => handleSwitchMode('vetrina')}
              className={`smemo-spring-press inline-flex h-full items-center gap-1 rounded px-2 text-[11px] font-semibold transition-colors ${
                viewMode === 'vetrina'
                  ? 'bg-[var(--smemo-ink)] text-[var(--smemo-bg)]'
                  : 'text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]'
              }`}
            >
              <LayoutGrid className="h-3 w-3" />
              <span>Vetrina</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'web'}
              onClick={() => handleSwitchMode('web')}
              className={`smemo-spring-press inline-flex h-full items-center gap-1 rounded px-2 text-[11px] font-semibold transition-colors ${
                viewMode === 'web'
                  ? 'bg-[var(--smemo-ink)] text-[var(--smemo-bg)]'
                  : 'text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]'
              }`}
            >
              <Globe className="h-3 w-3" />
              <span>Sito</span>
            </button>
          </div>

          {viewMode === 'web' && (
            <button
              type="button"
              onClick={handleReload}
              disabled={!isOnline}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] text-[var(--smemo-text)] transition hover:border-[var(--smemo-ink)] disabled:opacity-50"
              title="Ricarica smemoranda.it"
              aria-label="Ricarica smemoranda.it"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading && isOnline ? 'animate-spin' : ''}`} />
            </button>
          )}

          <button
            type="button"
            onClick={() => openExternalUrl(viewMode === 'web' ? currentUrl : SMEMORANDA_HOME_URL)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#111111] bg-[#FEC502] px-2.5 text-[11px] font-bold uppercase text-[#111111] transition hover:opacity-90 sm:px-3 sm:text-xs"
            title="Apri smemoranda.it nel browser"
          >
            <span>Apri</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {/* VISTA 1: Vetrina nativa mobile-first (default su smartphone, zero glitch iframe) */}
      {viewMode === 'vetrina' ? (
        <div className="smemo-grid-bg min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-[calc(var(--safe-bottom)+96px)] sm:px-6 sm:pt-6 lg:pb-8">
          <div className="mx-auto max-w-4xl space-y-6">
            {/* Hero Collezione Ufficiale */}
            <section className="overflow-hidden rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)]">
              <div className="flex h-[3px] w-full">
                <span className="flex-1 bg-[#FEC502]" />
                <span className="flex-1 bg-[#23B5D7]" />
                <span className="flex-1 bg-[#E75792]" />
              </div>

              <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-6">
                <div className="flex items-center gap-4 sm:contents">
                  <div className="relative w-20 shrink-0 overflow-hidden rounded-md border border-[var(--smemo-border-strong)] bg-[#111111] shadow-sm sm:w-28">
                    <img
                      src="./smemo-cover.jpg"
                      alt="Copertina Smemo 27 All Black"
                      className="block aspect-[597/814] w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5 sm:space-y-2">
                    <span className="inline-flex items-center rounded border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--smemo-text-muted)]">
                      Store Ufficiale · 2026/27
                    </span>
                    <h2 className="font-display text-[21px] uppercase leading-tight text-[var(--smemo-text)] sm:text-3xl">
                      Collezione <span className="whitespace-nowrap">Smemo 27</span>
                    </h2>
                    <p className="font-hand text-[16px] leading-snug text-[var(--smemo-text-muted)] sm:text-[17px]">
                      Diari, agende, zaini e quaderni originali direttamente su smemoranda.it.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:shrink-0">
                  <button
                    type="button"
                    onClick={() => openExternalUrl(SMEMORANDA_HOME_URL)}
                    className="smemo-pop-btn inline-flex w-full items-center justify-center gap-2 bg-[#FEC502] px-4 py-2.5 text-xs font-bold uppercase text-[#111111] sm:w-auto"
                  >
                    <span>Apri smemoranda.it</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" />
                  </button>
                </div>
              </div>
            </section>

            {/* Categorie ufficiali */}
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-base uppercase tracking-wide text-[var(--smemo-text)]">
                  Esplora per categoria
                </h3>
                <span className="text-[11px] font-medium text-[var(--smemo-text-muted)]">
                  smemoranda.it
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {SHOP_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <a
                      key={cat.id}
                      href={cat.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playSmemoSound('pop')}
                      className="smemo-spring-card group relative flex flex-col justify-between gap-3 overflow-hidden rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] p-3.5 hover:border-[var(--smemo-ink)] dark:hover:border-[#FEC502] sm:p-4"
                    >
                      <span
                        className="absolute inset-x-0 top-0 h-1"
                        style={{ backgroundColor: cat.accent }}
                      />
                      <div className="flex items-start justify-between gap-2 pt-0.5">
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#111111]/20"
                          style={{ backgroundColor: cat.accent, color: cat.accentText }}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--smemo-text-muted)] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--smemo-text)]" />
                      </div>

                      <div className="space-y-0.5">
                        <div className="font-display text-sm uppercase leading-tight text-[var(--smemo-text)] sm:text-base">
                          {cat.label}
                        </div>
                        <p className="line-clamp-2 text-[11px] leading-snug text-[var(--smemo-text-muted)]">
                          {cat.description}
                        </p>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>

            {/* Edizioni Speciali & Blog */}
            <section className="space-y-3">
              <h3 className="font-display text-base uppercase tracking-wide text-[var(--smemo-text)]">
                In evidenza
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {SPECIAL_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between gap-2 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-3.5 py-2.5 text-xs font-semibold text-[var(--smemo-text)] transition hover:border-[var(--smemo-ink)]"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Icon className="h-3.5 w-3.5 shrink-0 text-[#E75792]" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--smemo-text-muted)] group-hover:text-[var(--smemo-text)]" />
                    </a>
                  );
                })}
              </div>
            </section>

            {/* Nota editoriale + accesso rapido all'anteprima integrata */}
            <footer className="flex flex-col items-start justify-between gap-2 border-t border-[var(--smemo-border-subtle)] pt-4 sm:flex-row sm:items-center">
              <p className="font-hand text-[15px] leading-snug text-[var(--smemo-text-muted)]">
                I link aprono il sito ufficiale nel browser di sistema per garantire navigazione e
                carrello fluidi su ogni dispositivo.
              </p>
              <button
                type="button"
                onClick={() => handleSwitchMode('web')}
                className="shrink-0 text-xs font-semibold text-[var(--smemo-text)] underline decoration-[var(--smemo-border-strong)] underline-offset-4 transition hover:text-[#23B5D7]"
              >
                Apri anteprima integrata
              </button>
            </footer>
          </div>
        </div>
      ) : (
        /* VISTA 2: Sito live smemoranda.it integrato (default su desktop, opzionale su mobile) */
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Strip rapida categorie navigabili direttamente nell'iframe */}
          <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[var(--smemo-border-subtle)] bg-[var(--smemo-bg)] px-3 py-1.5 sm:px-4">
            <button
              type="button"
              onClick={() => handleSelectWebUrl(SMEMORANDA_HOME_URL)}
              className={`shrink-0 rounded px-2.5 py-1 text-[11px] font-semibold transition ${
                currentUrl === SMEMORANDA_HOME_URL
                  ? 'bg-[#FEC502] text-[#111111]'
                  : 'text-[var(--smemo-text-muted)] hover:bg-[var(--smemo-surface-elevated)] hover:text-[var(--smemo-text)]'
              }`}
            >
              Home
            </button>
            {SHOP_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectWebUrl(cat.url)}
                className={`shrink-0 rounded px-2.5 py-1 text-[11px] font-semibold transition ${
                  currentUrl === cat.url
                    ? 'bg-[#FEC502] text-[#111111]'
                    : 'text-[var(--smemo-text-muted)] hover:bg-[var(--smemo-surface-elevated)] hover:text-[var(--smemo-text)]'
                }`}
              >
                {cat.shortLabel}
              </button>
            ))}
          </div>

          {/* Container iframe con posizionamento assoluto per compatibilità Safari/iOS */}
          <div className="relative min-h-0 flex-1 w-full bg-white">
            {!isOnline ? (
              <div className="smemo-grid-bg flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-[var(--smemo-text)]">
                <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)]">
                  <WifiOff className="h-6 w-6 text-[#E75792]" />
                </span>
                <div className="max-w-sm space-y-1.5">
                  <h2 className="font-display text-xl uppercase">Sei offline</h2>
                  <p className="font-hand text-[17px] leading-snug text-[var(--smemo-text-muted)]">
                    Il tuo diario funziona sempre offline, ma per sfogliare smemoranda.it serve una
                    connessione internet.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReload}
                  className="smemo-pop-btn inline-flex items-center gap-1.5 bg-[#FEC502] px-4 py-2 text-xs font-bold uppercase text-[#111111]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Riprova
                </button>
              </div>
            ) : (
              <>
                {loading && (
                  <div className="smemo-grid-bg absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 text-[var(--smemo-text)]">
                    <span
                      className="smemo-conic-spin flex h-12 w-12 items-center justify-center rounded-xl text-[#111111]"
                      style={{ '--smemo-spin-fill': '#FEC502' } as React.CSSProperties}
                    >
                      <ShoppingBag className="h-5 w-5" />
                    </span>
                    <p className="text-xs font-semibold text-[var(--smemo-text-muted)]">
                      Caricamento smemoranda.it...
                    </p>
                  </div>
                )}
                <iframe
                  key={`${reloadKey}-${currentUrl}`}
                  src={currentUrl}
                  title="Smemoranda Shop Ufficiale"
                  onLoad={() => setLoading(false)}
                  className="absolute inset-0 h-full w-full border-0"
                  allow="payment; clipboard-write"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
