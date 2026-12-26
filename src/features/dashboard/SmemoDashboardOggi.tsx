import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  Calendar,
  GraduationCap,
  Kanban,
  Layers,
  Library,
  PenTool,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Timer,
} from 'lucide-react';
import { db, isActiveRecord } from '@/core/db/database';
import { daysUntil } from '@/shared/lib/utils';
import type { NavItemConfig, SectionId } from '@/shared/types/navigation';
import type { ProfilePreset, StudentLevel } from '@/shared/data/profiles';
import {
  DEFAULT_HOME_LAYOUT,
  type HomeLayoutConfig,
  type HomeWidgetId,
} from '@/shared/data/plans';
import { DashboardHero } from './components/DashboardHero';
import { ModulesCarousel, type FeatureCardItem } from './components/ModulesCarousel';
import { KpiStatsGrid, type DashboardStats } from './components/KpiStatsGrid';
import { PostItBoard } from './components/PostItBoard';
import { RecentNotesCard, UpcomingAgendaCard } from './components/RecentActivityWidgets';
import { BrandedContentStrip } from '@/shared/components/common/BrandedContentStrip';

interface DashboardOggiProps {
  studentName: string;
  degreeTargetCfu: number;
  profile: ProfilePreset;
  studentLevel: StudentLevel;
  homeLayout?: HomeLayoutConfig;
  hideBranded?: boolean;
  navItems: NavItemConfig[];
  enabledSections: SectionId[];
  onNavigate: (section: SectionId, targetId?: string) => void;
  onCreateNote: () => void;
  onOpenSearch: () => void;
  onOpenCustomize: () => void;
}

export const SmemoDashboardOggi: React.FC<DashboardOggiProps> = ({
  studentName,
  degreeTargetCfu,
  profile,
  studentLevel,
  homeLayout = DEFAULT_HOME_LAYOUT,
  hideBranded = false,
  navItems,
  enabledSections,
  onNavigate,
  onCreateNote,
  onOpenSearch,
  onOpenCustomize,
}) => {
  const exams =
    useLiveQuery(async () => (await db.exams.toArray()).filter(isActiveRecord), []) ?? [];
  const allNotes =
    useLiveQuery(
      async () => (await db.notes.orderBy('updatedAt').reverse().toArray()).filter(isActiveRecord),
      []
    ) ?? [];
  const notes = useMemo(() => allNotes.slice(0, 4), [allNotes]);
  const whiteboards =
    useLiveQuery(async () => (await db.whiteboards.toArray()).filter(isActiveRecord), []) ?? [];
  const quickNotes =
    useLiveQuery(
      async () =>
        (await db.quickNotes.orderBy('createdAt').reverse().toArray()).filter(isActiveRecord),
      []
    ) ?? [];
  const flashcards =
    useLiveQuery(async () => (await db.flashcards.toArray()).filter(isActiveRecord), []) ?? [];
  const events =
    useLiveQuery(
      async () => (await db.calendarEvents.orderBy('start').toArray()).filter(isActiveRecord),
      []
    ) ?? [];
  const editions =
    useLiveQuery(async () => (await db.editions.toArray()).filter(isActiveRecord), []) ?? [];

  const totalItems =
    exams.length + allNotes.length + whiteboards.length + flashcards.length + events.length + quickNotes.length;

  const stats: DashboardStats = useMemo(() => {
    const passed = exams.filter((e) => e.status === 'passed' && e.grade !== null);
    const totalCfu = passed.reduce((acc, e) => acc + e.cfu, 0);
    const weightedSum = passed.reduce((acc, e) => acc + (e.grade ?? 0) * e.cfu, 0);
    const weightedAvg = totalCfu > 0 ? weightedSum / totalCfu : 0;
    const degreeBase = weightedAvg > 0 ? (weightedAvg * 110) / 30 : 0;

    const upcoming = exams
      .filter((e) => e.status !== 'passed' && e.examDate)
      .map((e) => ({ exam: e, days: daysUntil(e.examDate) }))
      .filter((x): x is { exam: (typeof exams)[number]; days: number } => x.days !== null && x.days >= 0)
      .sort((a, b) => a.days - b.days);

    const dueCards = flashcards.filter((f) => f.dueAt <= Date.now()).length;

    return {
      totalCfu,
      weightedAvg,
      degreeBase,
      dueCards,
      passedCount: passed.length,
      activeExamsCount: exams.filter((e) => e.status !== 'passed').length,
      notesCount: allNotes.length,
      whiteboardsCount: whiteboards.length,
      eventsCount: events.length,
      nextExam: upcoming[0] ?? null,
    };
  }, [exams, flashcards, allNotes.length, whiteboards.length, events.length]);

  const navMap = useMemo(
    () => new Map(navItems.map((item) => [item.id, item])),
    [navItems]
  );

  const allModuleCards: (FeatureCardItem & { sectionKey?: SectionId })[] = [
    {
      id: 'appunti',
      sectionKey: 'appunti',
      isIntro: false,
      title: navMap.get('appunti')?.label ?? 'Smemo Note',
      subtitle: navMap.get('appunti')?.tagline ?? 'Editor appunti a blocchi e documenti',
      description: 'Scrivi con /comandi, checklist, tabelle ed esporta le tue note in Markdown.',
      metric: `${allNotes.length} ${allNotes.length === 1 ? 'pagina' : 'pagine'}`,
      engine: 'Smemo Note',
      accentBg: 'bg-[#23B5D7] text-[#080808]',
      accentSoft: 'bg-[#23B5D7]/20 text-[var(--smemo-text)]',
      burst: 'blue',
      icon: BookOpen,
      cta: 'Apri',
      onOpen: () => onNavigate('appunti'),
    },
    {
      id: 'kanban',
      sectionKey: 'kanban',
      isIntro: false,
      title: navMap.get('kanban')?.label ?? 'Smemo Bacheca',
      subtitle: navMap.get('kanban')?.tagline ?? 'Organizzazione a colonne drag & drop',
      description: 'Organizza attività, progetti o esami per stato e sposta le card al volo.',
      metric: `${stats.activeExamsCount} attivi · ${stats.passedCount} completati`,
      engine: 'Smemo Bacheca',
      accentBg: 'bg-[#E75792] text-white',
      accentSoft: 'bg-[#E75792]/18 text-[var(--smemo-text)]',
      burst: 'red',
      icon: Kanban,
      cta: 'Apri',
      onOpen: () => onNavigate('kanban'),
    },
    {
      id: 'lavagna',
      sectionKey: 'lavagna',
      isIntro: false,
      title: navMap.get('lavagna')?.label ?? 'Smemo Lavagna',
      subtitle: navMap.get('lavagna')?.tagline ?? 'Disegno a mano libera, mappe e schemi',
      description: 'Disegna mappe concettuali, diagrammi e schizzi liberi come su carta.',
      metric: `${whiteboards.length} ${whiteboards.length === 1 ? 'lavagna' : 'lavagne'}`,
      engine: 'Smemo Lavagna',
      accentBg: 'bg-[#23B5D7] text-[#080808]',
      accentSoft: 'bg-[#23B5D7]/20 text-[var(--smemo-text)]',
      burst: 'blue',
      icon: PenTool,
      cta: 'Apri',
      onOpen: () => onNavigate('lavagna'),
    },
    {
      id: 'calendario',
      sectionKey: 'calendario',
      isIntro: false,
      title: navMap.get('calendario')?.label ?? 'Smemo Calendario',
      subtitle: navMap.get('calendario')?.tagline ?? 'Agenda impegni e scadenze',
      description: 'Vista settimanale, mensile e lista per gestire la tua settimana senza stress.',
      metric: `${events.length} impegni`,
      engine: 'Smemo Calendario',
      accentBg: 'bg-[#E75792] text-white',
      accentSoft: 'bg-[#E75792]/18 text-[var(--smemo-text)]',
      burst: 'red',
      icon: Calendar,
      cta: 'Apri',
      onOpen: () => onNavigate('calendario'),
    },
    {
      id: 'libretto',
      sectionKey: 'libretto',
      isIntro: false,
      title: navMap.get('libretto')?.label ?? 'Smemo Libretto',
      subtitle: navMap.get('libretto')?.tagline ?? 'Voti, media e grafici andamento',
      description: 'Monitora i voti, calcola medie automatiche e visualizza i tuoi progressi.',
      metric:
        stats.weightedAvg > 0
          ? `Media ${stats.weightedAvg.toFixed(2)}`
          : `${stats.passedCount} registrati`,
      engine: 'Smemo Libretto',
      accentBg: 'bg-[#FEC502] text-[#080808]',
      accentSoft: 'bg-[#FEC502]/30 text-[var(--smemo-text)]',
      burst: 'yellow',
      icon: GraduationCap,
      cta: 'Apri',
      onOpen: () => onNavigate('libretto'),
    },
    {
      id: 'timer',
      sectionKey: 'timer',
      isIntro: false,
      title: navMap.get('timer')?.label ?? 'Smemo Timer',
      subtitle: navMap.get('timer')?.tagline ?? 'Focus Pomodoro per studio e lavoro',
      description: 'Avvia sessioni di concentrazione da 25 minuti con pause e avviso sonoro.',
      metric: 'Focus 25m',
      engine: 'Smemo Timer',
      accentBg: 'bg-[#23B5D7] text-[#111111]',
      accentSoft: 'bg-[#23B5D7]/20 text-[var(--smemo-text)]',
      burst: 'blue',
      icon: Timer,
      cta: 'Avvia',
      onOpen: () => onNavigate('timer'),
    },
    {
      id: 'flashcard',
      sectionKey: 'flashcard',
      isIntro: false,
      title: navMap.get('flashcard')?.label ?? 'Smemo Ripasso',
      subtitle: navMap.get('flashcard')?.tagline ?? 'Schede a ripetizione spaziata',
      description: 'Ripassa concetti, lingue o definizioni prima che inizi a dimenticarle.',
      metric: `${stats.dueCards} schede pronte`,
      engine: 'Smemo Ripasso',
      accentBg: 'bg-[#FEC502] text-[#080808]',
      accentSoft: 'bg-[#FEC502]/30 text-[var(--smemo-text)]',
      burst: 'yellow',
      icon: Layers,
      cta: 'Apri',
      onOpen: () => onNavigate('flashcard'),
    },
    {
      id: 'archivio',
      sectionKey: 'archivio',
      isIntro: false,
      title: navMap.get('archivio')?.label ?? 'Smemo Archivio',
      subtitle: navMap.get('archivio')?.tagline ?? 'Edizioni Smemo 2020–2027',
      description: 'Colleziona e sfoglia ogni anno con copertina, dediche e pagine salvate.',
      metric: `${editions.length || 3} edizioni`,
      engine: 'Smemo Archivio',
      accentBg: 'bg-[#111111] text-[#FEC502]',
      accentSoft: 'bg-[#23B5D7]/20 text-[var(--smemo-text)]',
      burst: 'blue',
      icon: Library,
      cta: 'Sfoglia',
      onOpen: () => onNavigate('archivio'),
    },
    {
      id: 'shop',
      sectionKey: 'shop',
      isIntro: false,
      title: navMap.get('shop')?.label ?? 'Smemo Shop',
      subtitle: navMap.get('shop')?.tagline ?? 'Diari, agende, zaini e accessori su smemoranda.it',
      description: 'Sfoglia lo store ufficiale Smemoranda direttamente dentro l’app.',
      metric: 'smemoranda.it',
      engine: 'Smemo Shop',
      accentBg: 'bg-[#FEC502] text-[#111111]',
      accentSoft: 'bg-[#FEC502]/30 text-[var(--smemo-text)]',
      burst: 'yellow',
      icon: ShoppingBag,
      cta: 'Visita',
      onOpen: () => onNavigate('shop'),
    },
    {
      id: 'ricerca',
      isIntro: false,
      title: 'Smemo Cerca',
      subtitle: 'Ricerca istantanea Ctrl+K offline',
      description: 'Trova in millisecondi qualsiasi nota, lavagna, evento o attività nel diario.',
      metric: `${totalItems} elementi`,
      engine: 'Smemo Cerca',
      accentBg: 'bg-[#080808] text-[#FEC502]',
      accentSoft: 'bg-[#23B5D7]/20 text-[var(--smemo-text)]',
      burst: 'blue',
      icon: Search,
      cta: 'Apri',
      onOpen: onOpenSearch,
    },
    {
      id: 'customize',
      isIntro: true,
      title: 'Personalizza SMEMO',
      subtitle: `Profilo attivo: ${profile.label}`,
      description: 'Cambia profilo preimpostato o attiva/disattiva i singoli moduli quando vuoi.',
      metric: `${enabledSections.length} moduli attivi`,
      engine: 'Configurazione',
      accentBg: 'bg-[#FEC502] text-[#080808]',
      accentSoft: 'bg-[#FEC502] text-[#080808]',
      burst: 'yellow',
      icon: SlidersHorizontal,
      cta: 'Personalizza',
      onOpen: onOpenCustomize,
    },
  ];

  const visibleCards = allModuleCards.filter(
    (c) => !c.sectionKey || enabledSections.includes(c.sectionKey)
  );

  const hiddenSet = useMemo(() => new Set<HomeWidgetId>(homeLayout.hidden), [homeLayout.hidden]);

  const renderWidget = (id: HomeWidgetId) => {
    if (hiddenSet.has(id)) return null;
    switch (id) {
      case 'hero':
        return (
          <DashboardHero
            key="hero"
            studentName={studentName}
            profile={profile}
            onCreateNote={onCreateNote}
            onOpenCustomize={onOpenCustomize}
          />
        );
      case 'kpis':
        return (
          <KpiStatsGrid
            key="kpis"
            stats={stats}
            degreeTargetCfu={degreeTargetCfu}
            profile={profile}
            studentLevel={studentLevel}
            onNavigate={onNavigate}
          />
        );
      case 'carousel':
        return <ModulesCarousel key="carousel" cards={visibleCards} />;
      case 'postit':
        return <PostItBoard key="postit" quickNotes={quickNotes} />;
      case 'recentNotes':
        return <RecentNotesCard key="recentNotes" notes={notes} onNavigate={onNavigate} />;
      case 'upcomingAgenda':
        return (
          <UpcomingAgendaCard
            key="upcomingAgenda"
            events={events}
            activeExamsCount={stats.activeExamsCount}
            onNavigate={onNavigate}
          />
        );
      case 'branded':
        if (hideBranded) return null;
        return (
          <BrandedContentStrip
            key="branded"
            placement="dashboard"
            title="Collezioni & Partner in evidenza"
            compact
          />
        );
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4 sm:space-y-7">
      {homeLayout.order.map((widgetId) => renderWidget(widgetId))}
    </div>
  );
};
