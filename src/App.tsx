import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download } from 'lucide-react';
import { db, exportWorkspaceBackup, setSetting } from '@/core/db/database';
import { ensureInitialized } from '@/core/db/seed';
import type { SmemoThemeId } from '@/shared/data/brandCopy';
import {
  getProfilePreset,
  parseEnabledSections,
  type ProfilePresetId,
} from '@/shared/data/profiles';
import { NAV_ITEMS, type NavItemConfig, type SectionId } from '@/shared/types/navigation';
import { uid } from '@/shared/lib/utils';
import {
  SmemoBulbIcon,
  SmemoWordmark,
  TricolorBar,
} from '@/shared/components/brand/BrandAssets';
import { DiaryIntroAnimation } from '@/shared/components/brand/DiaryIntroAnimation';
import { GlobalClickStarburst } from '@/shared/components/brand/GlobalClickStarburst';
import { downloadTextFile } from '@/core/platform/fileDownload';
import {
  playSmemoSound,
  setSmemoSoundEnabledCache,
} from '@/core/platform/smemoSounds';
import { Sidebar } from '@/shared/components/layout/Sidebar';
import { TopHeader } from '@/shared/components/layout/TopHeader';
import { MobileBottomNav } from '@/shared/components/layout/MobileBottomNav';
import { SmemoVignetteFooter } from '@/shared/components/layout/SmemoVignetteFooter';
import { SettingsBackupModal } from '@/shared/components/layout/SettingsBackupModal';
import { ProfileOnboardingModal } from '@/shared/components/layout/ProfileOnboardingModal';
import { CommandPalette } from '@/features/search/CommandPalette';
import { DashboardOggi } from '@/features/dashboard/DashboardOggi';
import { ErrorBoundary } from '@/shared/components/common/ErrorBoundary';
import { useKeyboardOpen } from '@/core/platform/useMobileViewport';

const NotesModule = lazy(() =>
  import('@/features/notes/NotesModule').then((m) => ({ default: m.NotesModule }))
);
const WhiteboardModule = lazy(() =>
  import('@/features/whiteboard/WhiteboardModule').then((m) => ({
    default: m.WhiteboardModule,
  }))
);
const KanbanModule = lazy(() =>
  import('@/features/kanban/KanbanModule').then((m) => ({ default: m.KanbanModule }))
);
const LibrettoModule = lazy(() =>
  import('@/features/libretto/LibrettoModule').then((m) => ({ default: m.LibrettoModule }))
);
const CalendarModule = lazy(() =>
  import('@/features/calendar/CalendarModule').then((m) => ({ default: m.CalendarModule }))
);
const TimerModule = lazy(() =>
  import('@/features/timer/TimerModule').then((m) => ({ default: m.TimerModule }))
);
const FlashcardModule = lazy(() =>
  import('@/features/flashcards/FlashcardModule').then((m) => ({ default: m.FlashcardModule }))
);
const ArchiveModule = lazy(() =>
  import('@/features/archive/ArchiveModule').then((m) => ({ default: m.ArchiveModule }))
);
const ShopModule = lazy(() =>
  import('@/features/shop/ShopModule').then((m) => ({ default: m.ShopModule }))
);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const ModuleLoader: React.FC = () => (
  <div className="flex h-72 flex-col items-center justify-center gap-3 text-sm font-bold text-[var(--smemo-text)]">
    <span
      className="smemo-conic-spin flex h-14 w-14 items-center justify-center rounded-xl p-2"
      style={{ '--smemo-spin-fill': 'var(--smemo-surface-elevated)' } as React.CSSProperties}
    >
      <SmemoBulbIcon className="h-9 w-9" />
    </span>
    <span>Caricamento modulo SMEMO...</span>
  </div>
);

export function App() {
  const [ready, setReady] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [activeSection, setActiveSection] = useState<SectionId>('oggi');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [mobileNotesView, setMobileNotesView] = useState<'list' | 'editor'>('list');
  const [mobileNotesNonce, setMobileNotesNonce] = useState(0);
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const keyboardOpen = useKeyboardOpen();

  useEffect(() => {
    ensureInitialized().finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const settings = useLiveQuery(() => db.settings.toArray(), []) ?? [];
  const theme = (settings.find((s) => s.key === 'theme')?.value as SmemoThemeId) || 'classic';
  const profileId = settings.find((s) => s.key === 'profileId')?.value as ProfilePresetId | undefined;
  const profile = useMemo(() => getProfilePreset(profileId), [profileId]);
  const onboardingDone = settings.find((s) => s.key === 'onboardingDone')?.value === 'true';

  const enabledSections = useMemo(
    () =>
      parseEnabledSections(
        settings.find((s) => s.key === 'enabledSections')?.value,
        profile.defaultSections
      ),
    [settings, profile.defaultSections]
  );

  const visibleNavItems: NavItemConfig[] = useMemo(() => {
    return NAV_ITEMS.filter((item) => enabledSections.includes(item.id)).map((item) => {
      const override = profile.sectionOverrides[item.id];
      return override ? { ...item, ...override } : item;
    });
  }, [enabledSections, profile]);

  // Se l'utente disattiva la sezione corrente, torna in sicurezza a Smemo Diario
  useEffect(() => {
    if (!enabledSections.includes(activeSection)) {
      setActiveSection('oggi');
    }
  }, [enabledSections, activeSection]);

  const studentName =
    settings.find((s) => s.key === 'studentName')?.value || profile.defaultUserName;
  const degreeTargetCfu = Number(settings.find((s) => s.key === 'degreeTargetCfu')?.value) || 180;
  const soundEnabled = settings.find((s) => s.key === 'soundEnabled')?.value === 'true';
  const isDark = theme === 'dark-punk';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    setSmemoSoundEnabledCache(soundEnabled);
  }, [soundEnabled]);

  const handleToggleSound = async () => {
    const next = !soundEnabled;
    setSmemoSoundEnabledCache(next);
    await setSetting('soundEnabled', String(next));
    if (next) {
      playSmemoSound('pop');
    }
  };

  const dueFlashcardsCount =
    useLiveQuery(async () => {
      const all = await db.flashcards.toArray();
      return all.filter((f) => f.dueAt <= Date.now()).length;
    }, []) ?? 0;

  const activeExamsCount =
    useLiveQuery(async () => {
      const all = await db.exams.toArray();
      return all.filter((e) => e.status !== 'passed').length;
    }, []) ?? 0;

  const handleChangeTheme = async (next: SmemoThemeId) => {
    await setSetting('theme', next);
  };

  const handleQuickSwitchProfile = async (nextId: ProfilePresetId) => {
    const nextPreset = getProfilePreset(nextId);
    await Promise.all([
      setSetting('profileId', nextPreset.id),
      setSetting('enabledSections', JSON.stringify(nextPreset.defaultSections)),
      setSetting('theme', nextPreset.defaultTheme),
      setSetting('onboardingDone', 'true'),
    ]);
  };

  const handleCompleteOnboarding = async (config: {
    profileId: ProfilePresetId;
    userName: string;
    theme: SmemoThemeId;
    enabledSections: SectionId[];
  }) => {
    await Promise.all([
      setSetting('profileId', config.profileId),
      setSetting('studentName', config.userName),
      setSetting('theme', config.theme),
      setSetting('enabledSections', JSON.stringify(config.enabledSections)),
      setSetting('onboardingDone', 'true'),
    ]);
    setCustomizeOpen(false);
  };

  const handleNavigate = (section: SectionId, targetId?: string) => {
    setActiveSection(section);
    if (section === 'appunti') {
      if (targetId) {
        setSelectedNoteId(targetId);
        setMobileNotesView('editor');
      } else {
        setMobileNotesView('list');
      }
      setMobileNotesNonce((n) => n + 1);
    }
    if (section === 'lavagna' && targetId) setSelectedBoardId(targetId);
  };

  const handleCreateNote = async () => {
    const now = Date.now();
    const id = uid('note');
    await db.notes.add({
      id,
      title: 'Nuova Smemo Nota',
      emoji: '💡',
      course: profile.shortLabel,
      blocksJson: JSON.stringify([{ type: 'paragraph', content: '' }]),
      plainText: '',
      pinned: false,
      createdAt: now,
      updatedAt: now,
    });
    setSelectedNoteId(id);
    setMobileNotesView('editor');
    setMobileNotesNonce((n) => n + 1);
    setActiveSection('appunti');
  };

  const handleCreateWhiteboard = async () => {
    const id = uid('wb');
    await db.whiteboards.add({
      id,
      title: 'Nuova Lavagna',
      course: profile.shortLabel,
      sceneJson: JSON.stringify({ elements: [], appState: { viewBackgroundColor: '#ffffff' } }),
      updatedAt: Date.now(),
    });
    setSelectedBoardId(id);
    setActiveSection('lavagna');
  };

  const handleQuickExport = async () => {
    const payload = await exportWorkspaceBackup();
    downloadTextFile(
      `backup-${new Date().toISOString().slice(0, 10)}.smemo.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  const handleInstallPwa = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    setInstallEvent(null);
  };

  if (!ready) {
    return (
      <div className="smemo-grid-bg flex h-[100dvh] flex-col items-center justify-center gap-4">
        <SmemoWordmark variant="black" size="xl" showTricolor />
      </div>
    );
  }

  return (
    <div className="smemo-grid-bg flex h-[100dvh] flex-col overflow-hidden text-[var(--smemo-text)]">
      <GlobalClickStarburst />
      {showIntro && <DiaryIntroAnimation onFinish={() => setShowIntro(false)} />}
      <TricolorBar className="h-[3px]" />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          activeSection={activeSection}
          navItems={visibleNavItems}
          onSelectSection={(sec) => handleNavigate(sec)}
          theme={theme}
          onChangeTheme={handleChangeTheme}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenCustomize={() => setCustomizeOpen(true)}
          dueFlashcardsCount={dueFlashcardsCount}
          activeExamsCount={activeExamsCount}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Timbro filigrana discreto con la mela SMEMO su ogni pagina (separato dal wordmark) */}
          {activeSection !== 'shop' && (
            <img
              src="./smemo-icon.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none fixed right-4 bottom-24 z-0 h-20 w-20 object-contain opacity-[0.045] select-none dark:opacity-[0.065] dark:brightness-0 dark:invert sm:h-24 sm:w-24 lg:right-8 lg:bottom-6"
            />
          )}

          <TopHeader
            activeSection={activeSection}
            navItems={visibleNavItems}
            isDark={isDark}
            profile={profile}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onSelectHome={() => handleNavigate('oggi')}
            onQuickSwitchProfile={handleQuickSwitchProfile}
            onOpenCustomize={() => setCustomizeOpen(true)}
            onOpenSearch={() => setSearchOpen(true)}
          />

          {installEvent && (
            <div className="flex items-center justify-between gap-4 border-b border-[var(--smemo-border)] bg-[#FEC502]/90 px-4 py-2 text-xs font-semibold text-[#111111]">
              <span>Installa SMEMO sul tuo dispositivo per usarla offline come app.</span>
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#111111] bg-white px-3 py-1 font-bold text-[#111111]"
              >
                <Download className="h-3.5 w-3.5" />
                Installa
              </button>
            </div>
          )}

          <main
            className={
              activeSection === 'shop'
                ? 'relative z-10 flex-1 overflow-hidden p-0 lg:overflow-y-auto lg:p-6'
                : 'relative z-10 flex-1 overflow-y-auto p-4 pb-24 sm:p-6 sm:pb-24 lg:pb-6'
            }
          >
            <ErrorBoundary>
              <Suspense fallback={<ModuleLoader />}>
                {activeSection === 'oggi' && (
                  <DashboardOggi
                    studentName={studentName}
                    degreeTargetCfu={degreeTargetCfu}
                    profile={profile}
                    navItems={visibleNavItems}
                    enabledSections={enabledSections}
                    onNavigate={handleNavigate}
                    onCreateNote={handleCreateNote}
                    onOpenSearch={() => setSearchOpen(true)}
                    onOpenCustomize={() => setCustomizeOpen(true)}
                  />
                )}
                {activeSection === 'appunti' && (
                  <NotesModule
                    selectedNoteId={selectedNoteId}
                    onSelectNoteId={setSelectedNoteId}
                    isDark={isDark}
                    mobileInitialView={mobileNotesView}
                    mobileViewNonce={mobileNotesNonce}
                  />
                )}
                {activeSection === 'lavagna' && (
                  <WhiteboardModule
                    selectedBoardId={selectedBoardId}
                    onSelectBoardId={setSelectedBoardId}
                    isDark={isDark}
                  />
                )}
                {activeSection === 'kanban' && <KanbanModule profileId={profile.id} />}
                {activeSection === 'libretto' && (
                  <LibrettoModule degreeTargetCfu={degreeTargetCfu} profileId={profile.id} />
                )}
                {activeSection === 'calendario' && (
                  <CalendarModule isDark={isDark} profileId={profile.id} />
                )}
                {activeSection === 'timer' && <TimerModule />}
                {activeSection === 'flashcard' && <FlashcardModule />}
                {activeSection === 'archivio' && <ArchiveModule onNavigate={handleNavigate} />}
                {activeSection === 'shop' && <ShopModule />}
              </Suspense>
            </ErrorBoundary>

            {/* Footer discreto con vignetta del giorno (solo su viste scrollabili, omesso su Note/Lavagna/Shop) */}
            {activeSection !== 'appunti' &&
              activeSection !== 'lavagna' &&
              activeSection !== 'shop' && (
              <SmemoVignetteFooter
                maxWidthClass={
                  activeSection === 'oggi' || activeSection === 'flashcard'
                    ? 'max-w-5xl'
                    : 'max-w-7xl'
                }
              />
            )}
          </main>

          <MobileBottomNav
            activeSection={activeSection}
            navItems={visibleNavItems}
            onSelectDiario={() => {
              setMobileMenuOpen(false);
              handleNavigate('oggi');
            }}
            onSelectNotesList={() => {
              setMobileMenuOpen(false);
              handleNavigate('appunti');
            }}
            onSelectCalendar={() => {
              setMobileMenuOpen(false);
              handleNavigate('calendario');
            }}
            onOpenMenu={() => setMobileMenuOpen((o) => !o)}
            onOpenSearch={() => {
              setMobileMenuOpen(false);
              setSearchOpen(true);
            }}
            menuOpen={mobileMenuOpen}
            badgeCount={activeExamsCount + dueFlashcardsCount}
            hidden={keyboardOpen}
          />
        </div>
      </div>

      {/* Onboarding al primo avvio & modale personalizzazione profilo/moduli */}
      <ProfileOnboardingModal
        key={`${profile.id}-${onboardingDone}-${customizeOpen}`}
        open={!showIntro && (!onboardingDone || customizeOpen)}
        isFirstRun={!onboardingDone}
        initialProfileId={profile.id}
        initialUserName={studentName}
        initialTheme={theme}
        initialSections={enabledSections}
        onClose={() => setCustomizeOpen(false)}
        onComplete={handleCompleteOnboarding}
      />

      <CommandPalette
        open={searchOpen}
        navItems={visibleNavItems}
        onOpenChange={setSearchOpen}
        onNavigate={handleNavigate}
        onCreateNote={handleCreateNote}
        onCreateWhiteboard={handleCreateWhiteboard}
        onOpenSettings={() => setSettingsOpen(true)}
        onExportBackup={handleQuickExport}
      />

      <SettingsBackupModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        studentName={studentName}
        degreeTargetCfu={degreeTargetCfu}
        profile={profile}
        onOpenCustomize={() => setCustomizeOpen(true)}
      />
    </div>
  );
}

export default App;
