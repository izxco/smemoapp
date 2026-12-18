import type { CalendarCategory, ExamStatus } from '@/core/db/types';
import type { ProfilePresetId } from './profiles';

export interface KanbanProfileCopy {
  title: string;
  subtitle: string;
  addButton: string;
  modalTitle: string;
  saveButton: string;
  titlePlaceholder: string;
  personPlaceholder: string;
  notesPlaceholder: string;
  deleteConfirm: string;
  showCfu: boolean;
  promptGradeOnDone: boolean;
  gradeMin: number;
  gradeMax: number;
  defaultGrade: string;
  columns: Record<ExamStatus, { title: string; subtitle: string }>;
}

export interface LibrettoProfileCopy {
  title: string;
  subtitle: string;
  itemColumnHeader: string;
  allItemsTitle: string;
  filterPlaceholder: string;
  quickAddTitle: string;
  quickNamePlaceholder: string;
  quickAddButton: string;
  emptyChartMessage: string;
  avgLabel: string;
  gradeMin: number;
  gradeMax: number;
  defaultGrade: number;
  showCfu: boolean;
  showLaude: boolean;
  showDegreeBase: boolean;
  chartSeriesGrade: string;
  chartSeriesAvg: string;
}

export interface CalendarProfileCopy {
  title: string;
  subtitle: string;
  titlePlaceholder: string;
  locationPlaceholder: string;
  categories: Record<CalendarCategory, { label: string; color: string }>;
}

export function getKanbanCopy(profileId: ProfilePresetId): KanbanProfileCopy {
  switch (profileId) {
    case 'universita':
      return {
        title: 'SMEMO BACHECA · PIANO SESSIONE',
        subtitle:
          'Trascina gli esami tra le colonne — quando li sposti in Superato aggiornano in automatico Smemo Libretto!',
        addButton: 'Aggiungi Esame',
        modalTitle: 'Nuovo Esame',
        saveButton: 'Salva Esame',
        titlePlaceholder: 'Nome esame (es. Diritto Privato)',
        personPlaceholder: 'Docente',
        notesPlaceholder: 'Note appello, argomenti chiave...',
        deleteConfirm: 'Eliminare questo esame dalla bacheca e dal libretto?',
        showCfu: true,
        promptGradeOnDone: true,
        gradeMin: 18,
        gradeMax: 30,
        defaultGrade: '28',
        columns: {
          todo: { title: 'Da preparare', subtitle: 'Prossimi in lista' },
          studying: { title: 'In corso', subtitle: 'Studio attivo' },
          booked: { title: 'Prenotato', subtitle: 'Appello fissato!' },
          passed: { title: 'Superato', subtitle: 'Nel Libretto' },
        },
      };
    case 'superiori':
      return {
        title: 'SMEMO BACHECA · COMPITI & VERIFICHE',
        subtitle:
          'Organizza compiti, interrogazioni e verifiche — spostandoli in Completato puoi registrare subito il voto!',
        addButton: 'Nuova Verifica / Compito',
        modalTitle: 'Nuovo Compito o Verifica',
        saveButton: 'Salva in Bacheca',
        titlePlaceholder: 'Es. Verifica di Matematica',
        personPlaceholder: 'Prof / Materia',
        notesPlaceholder: 'Pagine, esercizi o capitoli da studiare...',
        deleteConfirm: 'Eliminare questa attività dalla bacheca?',
        showCfu: false,
        promptGradeOnDone: true,
        gradeMin: 1,
        gradeMax: 10,
        defaultGrade: '8',
        columns: {
          todo: { title: 'Da fare', subtitle: 'Assegnati' },
          studying: { title: 'In studio', subtitle: 'In preparazione' },
          booked: { title: 'In programma', subtitle: 'Data fissata!' },
          passed: { title: 'Completato', subtitle: 'Fatto / Valutato' },
        },
      };
    case 'professionista':
      return {
        title: 'SMEMO BACHECA · PROGETTI & TASK',
        subtitle:
          'Gestisci progetti, deliverable e scadenze spostando le schede tra le colonne del tuo flusso di lavoro.',
        addButton: 'Nuova Attività',
        modalTitle: 'Nuova Attività / Progetto',
        saveButton: 'Salva Attività',
        titlePlaceholder: 'Es. Presentazione cliente Q4',
        personPlaceholder: 'Cliente / Referente',
        notesPlaceholder: 'Brief, requisiti o link utili...',
        deleteConfirm: 'Eliminare questa attività dalla bacheca?',
        showCfu: false,
        promptGradeOnDone: false,
        gradeMin: 1,
        gradeMax: 100,
        defaultGrade: '100',
        columns: {
          todo: { title: 'Backlog', subtitle: 'Da pianificare' },
          studying: { title: 'In corso', subtitle: 'In lavorazione' },
          booked: { title: 'In revisione', subtitle: 'Check / Approvazione' },
          passed: { title: 'Completato', subtitle: 'Consegnato' },
        },
      };
    case 'creativo':
      return {
        title: 'SMEMO BACHECA · PIPELINE CREATIVA',
        subtitle:
          'Segui ogni idea dallo schizzo iniziale fino alla pubblicazione o consegna finale.',
        addButton: 'Nuovo Progetto',
        modalTitle: 'Nuova Idea / Progetto',
        saveButton: 'Salva Progetto',
        titlePlaceholder: 'Es. Illustrazione copertina',
        personPlaceholder: 'Serie / Committente',
        notesPlaceholder: 'Moodboard, palette, note creative...',
        deleteConfirm: 'Eliminare questo progetto dalla bacheca?',
        showCfu: false,
        promptGradeOnDone: false,
        gradeMin: 1,
        gradeMax: 100,
        defaultGrade: '100',
        columns: {
          todo: { title: 'Ispirazione', subtitle: 'Idee raccolte' },
          studying: { title: 'Bozza', subtitle: 'Work in progress' },
          booked: { title: 'Rifinitura', subtitle: 'Ultimi dettagli' },
          passed: { title: 'Pubblicato', subtitle: 'Completato' },
        },
      };
    default:
      return {
        title: 'SMEMO BACHECA · OBIETTIVI & TO-DO',
        subtitle:
          'Organizza obiettivi, commissioni e progetti personali spostando le card da fare fino a completate.',
        addButton: 'Nuovo Obiettivo',
        modalTitle: 'Nuovo Obiettivo / To-Do',
        saveButton: 'Salva Obiettivo',
        titlePlaceholder: 'Es. Organizzare viaggio estivo',
        personPlaceholder: 'Categoria',
        notesPlaceholder: 'Dettagli o checklist rapida...',
        deleteConfirm: 'Eliminare questo elemento dalla bacheca?',
        showCfu: false,
        promptGradeOnDone: false,
        gradeMin: 1,
        gradeMax: 100,
        defaultGrade: '100',
        columns: {
          todo: { title: 'Da fare', subtitle: 'In lista' },
          studying: { title: 'In corso', subtitle: 'Ci sto lavorando' },
          booked: { title: 'Prossimamente', subtitle: 'In calendario' },
          passed: { title: 'Fatto', subtitle: 'Completato' },
        },
      };
  }
}

export function getLibrettoCopy(profileId: ProfilePresetId): LibrettoProfileCopy {
  if (profileId === 'universita') {
    return {
      title: 'SMEMO LIBRETTO · ESAMI & MEDIA',
      subtitle:
        'Tabella interattiva voti e CFU, grafici andamento media e simulatore voto di laurea in tempo reale.',
      itemColumnHeader: 'Insegnamento',
      allItemsTitle: 'Tutti gli Esami',
      filterPlaceholder: 'Filtra per nome o docente...',
      quickAddTitle: 'Registra Esame Veloce',
      quickNamePlaceholder: 'Nome esame (es. Statistica)',
      quickAddButton: 'Aggiungi al Libretto',
      emptyChartMessage: 'Inserisci almeno un esame superato per visualizzare il grafico.',
      avgLabel: 'Media Ponderata',
      gradeMin: 18,
      gradeMax: 30,
      defaultGrade: 28,
      showCfu: true,
      showLaude: true,
      showDegreeBase: true,
      chartSeriesGrade: 'Voto esame',
      chartSeriesAvg: 'Media ponderata',
    };
  }

  if (profileId === 'superiori') {
    return {
      title: 'SMEMO VOTI · MATERIE & MEDIA',
      subtitle:
        'Registro personale dei voti scolastici (1–10), andamento nel periodo e simulatore prossimo voto.',
      itemColumnHeader: 'Materia / Verifica',
      allItemsTitle: 'Tutti i Voti',
      filterPlaceholder: 'Filtra per materia o prof...',
      quickAddTitle: 'Registra Voto Veloce',
      quickNamePlaceholder: 'Es. Italiano — Tema',
      quickAddButton: 'Registra Voto',
      emptyChartMessage: 'Inserisci almeno un voto per visualizzare il grafico dell’andamento.',
      avgLabel: 'Media Voti',
      gradeMin: 1,
      gradeMax: 10,
      defaultGrade: 8,
      showCfu: false,
      showLaude: false,
      showDegreeBase: false,
      chartSeriesGrade: 'Voto',
      chartSeriesAvg: 'Media progressiva',
    };
  }

  return {
    title: 'SMEMO OBIETTIVI · PROGRESSI & TRAGUARDI',
    subtitle:
      'Registra risultati, punteggi (1–100) e monitora l’andamento dei tuoi traguardi nel tempo.',
    itemColumnHeader: 'Obiettivo / Progetto',
    allItemsTitle: 'Tutti i Traguardi',
    filterPlaceholder: 'Filtra per nome o categoria...',
    quickAddTitle: 'Registra Risultato Veloce',
    quickNamePlaceholder: 'Es. Certificazione o Sprint',
    quickAddButton: 'Aggiungi Traguardo',
    emptyChartMessage: 'Aggiungi almeno un risultato completato per vedere il grafico.',
    avgLabel: 'Punteggio Medio',
    gradeMin: 1,
    gradeMax: 100,
    defaultGrade: 85,
    showCfu: false,
    showLaude: false,
    showDegreeBase: false,
    chartSeriesGrade: 'Punteggio',
    chartSeriesAvg: 'Media progressiva',
  };
}

export function getCalendarCopy(profileId: ProfilePresetId): CalendarProfileCopy {
  switch (profileId) {
    case 'universita':
      return {
        title: 'SMEMO CALENDARIO · LEZIONI & APPELLI',
        subtitle: 'Agenda personale per orario lezioni, sessioni di studio e appelli d’esame.',
        titlePlaceholder: 'Titolo (es. Appello Diritto Privato)',
        locationPlaceholder: 'Aula / Luogo (es. Aula C3 o Zoom)',
        categories: {
          lezione: { label: 'Lezione', color: '#23B5D7' },
          appello: { label: 'Appello Esame', color: '#E75792' },
          studio: { label: 'Sessione Studio', color: '#FEC502' },
          scadenza: { label: 'Scadenza', color: '#DA2222' },
        },
      };
    case 'superiori':
      return {
        title: 'SMEMO CALENDARIO · SCUOLA & VERIFICHE',
        subtitle: 'Orario delle lezioni, verifiche in classe, interrogazioni e compiti.',
        titlePlaceholder: 'Titolo (es. Verifica di Storia)',
        locationPlaceholder: 'Classe / Laboratorio',
        categories: {
          lezione: { label: 'Lezione', color: '#23B5D7' },
          appello: { label: 'Verifica / Interrogazione', color: '#E75792' },
          studio: { label: 'Compiti & Studio', color: '#FEC502' },
          scadenza: { label: 'Scadenza', color: '#DA2222' },
        },
      };
    case 'professionista':
      return {
        title: 'SMEMO CALENDARIO · RIUNIONI & SCADENZE',
        subtitle: 'Pianifica call, blocchi di lavoro concentrato, milestone e consegne clienti.',
        titlePlaceholder: 'Titolo (es. Call allineamento team)',
        locationPlaceholder: 'Ufficio / Google Meet / Zoom',
        categories: {
          lezione: { label: 'Riunione / Call', color: '#23B5D7' },
          appello: { label: 'Consegna / Milestone', color: '#E75792' },
          studio: { label: 'Deep Work / Focus', color: '#FEC502' },
          scadenza: { label: 'Scadenza Urgente', color: '#DA2222' },
        },
      };
    case 'creativo':
      return {
        title: 'SMEMO CALENDARIO · CONSEGNE & SESSIONI',
        subtitle: 'Organizza brief, sessioni creative, revisioni e date di pubblicazione.',
        titlePlaceholder: 'Titolo (es. Revisione layout finale)',
        locationPlaceholder: 'Studio / Online',
        categories: {
          lezione: { label: 'Brief / Revisione', color: '#23B5D7' },
          appello: { label: 'Pubblicazione / Lancio', color: '#E75792' },
          studio: { label: 'Sessione Creativa', color: '#FEC502' },
          scadenza: { label: 'Deadline', color: '#DA2222' },
        },
      };
    default:
      return {
        title: 'SMEMO CALENDARIO · AGENDA PERSONALE',
        subtitle: 'Tutti i tuoi appuntamenti, impegni quotidiani, tempo libero e scadenze.',
        titlePlaceholder: 'Titolo (es. Palestra o Cena con amici)',
        locationPlaceholder: 'Luogo / Indirizzo',
        categories: {
          lezione: { label: 'Appuntamento', color: '#23B5D7' },
          appello: { label: 'Evento Importante', color: '#E75792' },
          studio: { label: 'Tempo Personale', color: '#FEC502' },
          scadenza: { label: 'Scadenza', color: '#DA2222' },
        },
      };
  }
}
