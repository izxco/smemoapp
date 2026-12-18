import type { SectionId } from '@/shared/types/navigation';
import type { SmemoThemeId } from './brandCopy';

export type ProfilePresetId =
  | 'personale'
  | 'professionista'
  | 'superiori'
  | 'universita'
  | 'creativo';

export interface ProfilePreset {
  id: ProfilePresetId;
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
  defaultTheme: SmemoThemeId;
  defaultSections: SectionId[];
  defaultUserName: string;
  heroTitle: string;
  heroSubtitle: string;
  /** Etichette contestuali per adattare il linguaggio dei moduli al profilo scelto */
  sectionOverrides: Partial<
    Record<SectionId, { label?: string; shortLabel?: string; tagline?: string }>
  >;
  /** Se true mostra i KPI accademici (Media/CFU) in Dashboard */
  showAcademicKpis: boolean;
}

export const PROFILE_PRESETS: ProfilePreset[] = [
  {
    id: 'personale',
    label: 'Personale & Quotidiano',
    shortLabel: 'Personale',
    emoji: '✨',
    description: 'Diario giornaliero, note libere, to-do, agenda personale e schizzi.',
    defaultTheme: 'classic',
    defaultSections: ['oggi', 'appunti', 'lavagna', 'kanban', 'calendario', 'shop'],
    defaultUserName: 'Il mio Diario',
    heroTitle: 'IL TUO SPAZIO PERSONALE',
    heroSubtitle:
      'Organizza idee, giornate, obiettivi e appunti in un unico diario privato, sempre offline sul tuo dispositivo.',
    sectionOverrides: {
      kanban: { tagline: 'Obiettivi, attività e progetti personali' },
      calendario: { tagline: 'Impegni quotidiani, promemoria e appuntamenti' },
      libretto: { label: 'Smemo Obiettivi', shortLabel: 'Obiettivi', tagline: 'Tracciamento progressi e traguardi' },
    },
    showAcademicKpis: false,
  },
  {
    id: 'professionista',
    label: 'Professionista & Lavoro',
    shortLabel: 'Lavoro',
    emoji: '💼',
    description: 'Progetti, meeting notes, scadenze clienti, lavagna brainstorming e timer focus.',
    defaultTheme: 'blu-smemo',
    defaultSections: ['oggi', 'appunti', 'lavagna', 'kanban', 'calendario', 'shop'],
    defaultUserName: 'Workspace Pro',
    heroTitle: 'IL TUO WORKSPACE QUOTIDIANO',
    heroSubtitle:
      'Gestisci progetti, note di riunione, lavagne strategiche, scadenze e sessioni di lavoro concentrato.',
    sectionOverrides: {
      appunti: { tagline: 'Documenti, verbali riunioni e knowledge base' },
      kanban: { tagline: 'Gestione progetti, task e avanzamento lavori' },
      calendario: { tagline: 'Riunioni, scadenze clienti e blocchi focus' },
      lavagna: { tagline: 'Brainstorming, diagrammi e mappe di progetto' },
      flashcard: { tagline: 'Ripasso certificazioni, lingue e formazione' },
    },
    showAcademicKpis: false,
  },
  {
    id: 'superiori',
    label: 'Studente Superiori',
    shortLabel: 'Superiori',
    emoji: '🎒',
    description: 'Diario scolastico, compiti, interrogazioni, voti, agenda verifiche e ripasso.',
    defaultTheme: 'giallo-pop',
    defaultSections: ['oggi', 'appunti', 'lavagna', 'kanban', 'libretto', 'calendario', 'flashcard', 'shop'],
    defaultUserName: 'Studente Superiori',
    heroTitle: 'IL TUO DIARIO SCOLASTICO',
    heroSubtitle:
      'Tieni sotto controllo compiti, verifiche, appunti di classe, mappe concettuali e media dei voti.',
    sectionOverrides: {
      kanban: { tagline: 'Compiti, verifiche e interrogazioni da preparare' },
      libretto: { label: 'Smemo Voti', shortLabel: 'Voti', tagline: 'Registro voti, materie e media scolastica' },
      calendario: { tagline: 'Orario lezioni, verifiche e interrogazioni' },
    },
    showAcademicKpis: true,
  },
  {
    id: 'universita',
    label: 'Studente Universitario',
    shortLabel: 'Università',
    emoji: '🎓',
    description: 'Libretto esami con media ponderata e CFU, piano sessione, appunti, appelli e ripasso.',
    defaultTheme: 'classic',
    defaultSections: ['oggi', 'appunti', 'lavagna', 'kanban', 'libretto', 'calendario', 'flashcard', 'shop'],
    defaultUserName: 'Studente Universitario',
    heroTitle: 'IL TUO DIARIO UNIVERSITARIO',
    heroSubtitle:
      'Appunti strutturati, libretto con media ponderata e CFU, bacheca sessione esami, appelli e schede di ripasso.',
    sectionOverrides: {
      kanban: { tagline: 'Gestione esami a colonne drag & drop' },
      libretto: { label: 'Smemo Libretto', shortLabel: 'Libretto', tagline: 'Voti, media ponderata, CFU e grafici' },
      calendario: { tagline: 'Agenda lezioni, studio e appelli d’esame' },
    },
    showAcademicKpis: true,
  },
  {
    id: 'creativo',
    label: 'Creativo & Visual',
    shortLabel: 'Creativo',
    emoji: '🎨',
    description: 'Lavagna a mano libera, moodboard, note creative, idee rapide e calendario consegne.',
    defaultTheme: 'dark-punk',
    defaultSections: ['oggi', 'lavagna', 'appunti', 'kanban', 'calendario', 'shop'],
    defaultUserName: 'Studio Creativo',
    heroTitle: 'LE TUE IDEE, IL TUO STILE',
    heroSubtitle:
      'Disegna, schizza, raccogli ispirazioni e organizza progetti creativi con lavagna e note sempre offline.',
    sectionOverrides: {
      lavagna: { tagline: 'Schizzi a mano libera, storyboard e mappe visive' },
      kanban: { tagline: 'Pipeline idee, bozze e consegne creative' },
      calendario: { tagline: 'Scadenze, pubblicazioni e sessioni creative' },
    },
    showAcademicKpis: false,
  },
];

export function getProfilePreset(id?: string | null): ProfilePreset {
  return PROFILE_PRESETS.find((p) => p.id === id) ?? PROFILE_PRESETS[0];
}

export function parseEnabledSections(raw: string | undefined, fallback: SectionId[]): SectionId[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // 'oggi' è sempre presente come home del diario
      const set = new Set<SectionId>(['oggi', ...(parsed as SectionId[])]);
      return Array.from(set);
    }
  } catch {
    // fallback
  }
  return fallback;
}
