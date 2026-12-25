import type { SectionId } from '@/shared/types/navigation';
import type { SmemoThemeId } from './brandCopy';

export type ProfilePresetId = 'personale' | 'studente' | 'lavoro';

export type StudentLevel = 'superiori' | 'universita';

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
  /** Se true mostra i KPI accademici (Media/CFU o Voti) in Dashboard */
  showAcademicKpis: boolean;
}

export const PROFILE_PRESETS: ProfilePreset[] = [
  {
    id: 'personale',
    label: 'Personale',
    shortLabel: 'Personale',
    emoji: '✨',
    description: 'Diario giornaliero, note libere, to-do, agenda personale, timer e schizzi.',
    defaultTheme: 'classic',
    defaultSections: ['oggi', 'appunti', 'lavagna', 'kanban', 'calendario', 'timer', 'archivio', 'shop'],
    defaultUserName: 'Il mio Diario',
    heroTitle: 'IL TUO SPAZIO PERSONALE',
    heroSubtitle:
      'Organizza idee, giornate, obiettivi e appunti in un unico diario privato, sempre offline sul tuo dispositivo.',
    sectionOverrides: {
      kanban: { tagline: 'Obiettivi, attività e progetti personali' },
      calendario: { tagline: 'Impegni quotidiani, promemoria e appuntamenti' },
      libretto: {
        label: 'Smemo Progressi',
        shortLabel: 'Progressi',
        tagline: 'Tracciamento progressi e traguardi',
      },
    },
    showAcademicKpis: false,
  },
  {
    id: 'studente',
    label: 'Studente',
    shortLabel: 'Studente',
    emoji: '🎓',
    description: 'Scuola superiori (1–10) o Università (18–30 + CFU): voti, appunti, esami e ripasso.',
    defaultTheme: 'giallo-pop',
    defaultSections: [
      'oggi',
      'appunti',
      'lavagna',
      'kanban',
      'libretto',
      'calendario',
      'timer',
      'flashcard',
      'archivio',
      'shop',
    ],
    defaultUserName: 'Studente SMEMO',
    heroTitle: 'IL TUO DIARIO DI STUDIO',
    heroSubtitle:
      'Appunti strutturati, voti e media automatica, verifiche o sessioni d’esame, agenda e schede di ripasso.',
    sectionOverrides: {
      kanban: { tagline: 'Compiti, verifiche o esami da preparare' },
      libretto: {
        label: 'Smemo Libretto',
        shortLabel: 'Libretto',
        tagline: 'Voti, media automatica e grafici andamento',
      },
      calendario: { tagline: 'Orario lezioni, studio, verifiche e appelli' },
    },
    showAcademicKpis: true,
  },
  {
    id: 'lavoro',
    label: 'Lavoro',
    shortLabel: 'Lavoro',
    emoji: '💼',
    description: 'Progetti, meeting notes, scadenze clienti, lavagna brainstorming e timer focus.',
    defaultTheme: 'blu-smemo',
    defaultSections: ['oggi', 'appunti', 'lavagna', 'kanban', 'calendario', 'timer', 'archivio', 'shop'],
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
      libretto: {
        label: 'Smemo Progressi',
        shortLabel: 'Progressi',
        tagline: 'KPI, traguardi e punteggi di progetto',
      },
    },
    showAcademicKpis: false,
  },
];

export function getStudentLevel(raw?: string | null): StudentLevel {
  return raw === 'superiori' ? 'superiori' : 'universita';
}

/**
 * Converte i vecchi ID profilo (`professionista`, `superiori`, `universita`, `creativo`)
 * nella nuova architettura a 3 macro-profili (`personale`, `studente`, `lavoro`).
 */
export function normalizeLegacyProfile(rawId?: string | null): {
  profileId: ProfilePresetId;
  studentLevel?: StudentLevel;
} {
  if (rawId === 'professionista' || rawId === 'lavoro') {
    return { profileId: 'lavoro' };
  }
  if (rawId === 'superiori') {
    return { profileId: 'studente', studentLevel: 'superiori' };
  }
  if (rawId === 'universita') {
    return { profileId: 'studente', studentLevel: 'universita' };
  }
  if (rawId === 'studente') {
    return { profileId: 'studente' };
  }
  return { profileId: 'personale' };
}

export function getProfilePreset(
  id?: string | null,
  studentLevel: StudentLevel = 'universita'
): ProfilePreset {
  const normalized = normalizeLegacyProfile(id);
  const base = PROFILE_PRESETS.find((p) => p.id === normalized.profileId) ?? PROFILE_PRESETS[0];

  if (base.id !== 'studente') return base;

  const effectiveLevel = normalized.studentLevel ?? studentLevel;
  if (effectiveLevel === 'superiori') {
    return {
      ...base,
      shortLabel: 'Studente · Scuola',
      emoji: '🎒',
      heroTitle: 'IL TUO DIARIO SCOLASTICO',
      heroSubtitle:
        'Tieni sotto controllo compiti, verifiche, appunti di classe, mappe concettuali e media dei voti (1–10).',
      sectionOverrides: {
        kanban: { tagline: 'Compiti, verifiche e interrogazioni da preparare' },
        libretto: {
          label: 'Smemo Voti',
          shortLabel: 'Voti',
          tagline: 'Registro voti, materie e media scolastica',
        },
        calendario: { tagline: 'Orario lezioni, verifiche e interrogazioni' },
      },
    };
  }

  return {
    ...base,
    shortLabel: 'Studente · Uni',
    emoji: '🎓',
    heroTitle: 'IL TUO DIARIO UNIVERSITARIO',
    heroSubtitle:
      'Appunti strutturati, libretto con media ponderata e CFU, bacheca sessione esami, appelli e schede di ripasso.',
    sectionOverrides: {
      kanban: { tagline: 'Gestione esami a colonne drag & drop' },
      libretto: {
        label: 'Smemo Libretto',
        shortLabel: 'Libretto',
        tagline: 'Voti, media ponderata, CFU e grafici',
      },
      calendario: { tagline: 'Agenda lezioni, studio e appelli d’esame' },
    },
  };
}

export function parseEnabledSections(raw: string | undefined, fallback: SectionId[]): SectionId[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const set = new Set<SectionId>(['oggi', ...(parsed as SectionId[])]);
      return Array.from(set);
    }
  } catch {
    // fallback
  }
  return fallback;
}
