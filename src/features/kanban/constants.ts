import type { ExamPriority, ExamStatus } from '@/core/db/types';

export interface KanbanColumnConfig {
  id: ExamStatus;
  title: string;
  subtitle: string;
  accent: string;
  burst: 'yellow' | 'blue' | 'red';
}

export const KANBAN_COLUMNS: KanbanColumnConfig[] = [
  {
    id: 'todo',
    title: 'Da preparare',
    subtitle: 'Prossimi in lista',
    accent: '#FEC502',
    burst: 'yellow',
  },
  {
    id: 'studying',
    title: 'In corso',
    subtitle: 'Studio attivo',
    accent: '#23B5D7',
    burst: 'blue',
  },
  {
    id: 'booked',
    title: 'Prenotato',
    subtitle: 'Appello fissato!',
    accent: '#E75792',
    burst: 'red',
  },
  {
    id: 'passed',
    title: 'Superato',
    subtitle: 'Nel Libretto',
    accent: '#10b981',
    burst: 'blue',
  },
];

export const PRIORITY_META: Record<
  ExamPriority,
  { label: string; burst: 'yellow' | 'blue' | 'red' }
> = {
  low: { label: 'Relax', burst: 'yellow' },
  medium: { label: 'Media', burst: 'blue' },
  high: { label: 'Urgente', burst: 'red' },
};
