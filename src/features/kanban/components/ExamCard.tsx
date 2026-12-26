import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, CheckCircle2, GripVertical, Trash2 } from 'lucide-react';
import type { ExamItem, ExamStatus } from '@/core/db/types';
import { cn, daysUntil } from '@/shared/lib/utils';
import { BrandBurst } from '@/shared/components/brand/BrandAssets';
import { EntityLinksBar } from '@/shared/components/common/EntityLinksBar';
import type { SectionId } from '@/shared/types/navigation';
import { PRIORITY_META, type KanbanColumnConfig } from '../constants';

interface ExamCardViewProps {
  exam: ExamItem;
  columns: KanbanColumnConfig[];
  showCfu: boolean;
  gradeMax: number;
  isOverlay?: boolean;
  onDelete?: (id: string) => void;
  onQuickMove?: (id: string, status: ExamStatus) => void;
  onNavigate?: (section: SectionId, targetId?: string) => void;
}

export const ExamCardView: React.FC<ExamCardViewProps> = ({
  exam,
  columns,
  showCfu,
  gradeMax,
  isOverlay,
  onDelete,
  onQuickMove,
  onNavigate,
}) => {
  const days = daysUntil(exam.examDate);

  return (
    <div
      className={cn(
        'smemo-spring-card rounded-2xl border border-[var(--smemo-glass-border)] bg-white/62 p-4 backdrop-blur-md transition hover:border-[var(--smemo-ink)]/20 dark:bg-white/[0.06]',
        isOverlay && 'rotate-1 shadow-xl ring-2 ring-[#FEC502]'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <BrandBurst variant={PRIORITY_META[exam.priority].burst} className="h-4 w-4 shrink-0" />
          <span className="text-[11px] font-black uppercase text-[var(--smemo-text-muted)]">
            {showCfu ? `${exam.cfu} CFU · ` : ''}
            {PRIORITY_META[exam.priority].label}
          </span>
        </div>
        {onDelete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(exam.id);
            }}
            className="rounded p-1 text-[var(--smemo-text-muted)] opacity-60 hover:bg-[#DA2222]/10 hover:text-[#DA2222] hover:opacity-100"
            title="Elimina"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <h4 className="mt-1.5 pr-6 text-sm font-extrabold leading-snug">{exam.name}</h4>
      {exam.professor && (
        <p className="text-xs text-[var(--smemo-text-muted)]">{exam.professor}</p>
      )}
      {exam.notes && (
        <p className="mt-2 line-clamp-2 rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-2.5 py-1.5 text-xs text-[var(--smemo-text-muted)]">
          {exam.notes}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {exam.status === 'passed' && exam.grade !== null ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {exam.grade}
            {exam.cumLaude ? ' e Lode' : `/${gradeMax}`}
          </span>
        ) : exam.examDate ? (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold',
              days !== null && days <= 7 && days >= 0
                ? 'bg-[#E75792]/15 text-[#E75792]'
                : 'bg-[#FEC502]/25 text-[var(--smemo-text)]'
            )}
          >
            <Calendar className="h-3 w-3" />
            {exam.examDate}
            {days !== null && days >= 0 ? ` (${days}g)` : ''}
          </span>
        ) : (
          <span className="text-[11px] text-[var(--smemo-text-muted)]">Data da fissare</span>
        )}

        {onQuickMove && (
          <select
            aria-label="Sposta stato"
            value={exam.status}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => onQuickMove(exam.id, e.target.value as ExamStatus)}
            className="rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-2 py-1 text-xs font-medium outline-none focus:border-[var(--smemo-ink)]"
          >
            {columns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {!isOverlay && (
        <div className="mt-2 border-t border-[var(--smemo-border-subtle)] pt-1.5">
          <EntityLinksBar
            compact
            entityType="exams"
            entityId={exam.id}
            onNavigate={onNavigate}
          />
        </div>
      )}
    </div>
  );
};

interface SortableExamCardProps {
  exam: ExamItem;
  columns: KanbanColumnConfig[];
  showCfu: boolean;
  gradeMax: number;
  onDelete: (id: string) => void;
  onQuickMove: (id: string, status: ExamStatus) => void;
  onNavigate?: (section: SectionId, targetId?: string) => void;
}

export const SortableExamCard: React.FC<SortableExamCardProps> = ({
  exam,
  columns,
  showCfu,
  gradeMax,
  onDelete,
  onQuickMove,
  onNavigate,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: exam.id,
    data: { status: exam.status },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="group relative">
      <div
        {...attributes}
        {...listeners}
        className="absolute top-3 right-8 cursor-grab touch-none rounded p-1 text-[var(--smemo-text-muted)] opacity-60 hover:opacity-100 active:cursor-grabbing"
        title="Trascina in un'altra colonna"
      >
        <GripVertical className="h-4 w-4" />
      </div>
      <ExamCardView
        exam={exam}
        columns={columns}
        showCfu={showCfu}
        gradeMax={gradeMax}
        onDelete={onDelete}
        onQuickMove={onQuickMove}
        onNavigate={onNavigate}
      />
    </div>
  );
};
