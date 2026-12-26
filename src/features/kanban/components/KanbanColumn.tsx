import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { ExamItem, ExamStatus } from '@/core/db/types';
import { cn } from '@/shared/lib/utils';
import type { SectionId } from '@/shared/types/navigation';
import type { KanbanColumnConfig } from '../constants';
import { SortableExamCard } from './ExamCard';

interface KanbanColumnProps {
  column: KanbanColumnConfig;
  allColumns: KanbanColumnConfig[];
  showCfu: boolean;
  gradeMax: number;
  items: ExamItem[];
  onDelete: (id: string) => void;
  onQuickMove: (id: string, status: ExamStatus) => void;
  onNavigate?: (section: SectionId, targetId?: string) => void;
}

export const KanbanColumn: React.FC<KanbanColumnProps> = ({
  column,
  allColumns,
  showCfu,
  gradeMax,
  items,
  onDelete,
  onQuickMove,
  onNavigate,
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'smemo-glass-card flex min-h-[340px] flex-col p-4 transition-colors lg:min-h-[420px]',
        isOver && 'border-[#23B5D7] ring-2 ring-[#FEC502]/50'
      )}
    >
      <div className="mb-4 flex items-center justify-between border-b border-[var(--smemo-border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: column.accent }}
          />
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide">{column.title}</h3>
            <p className="text-[11px] text-[var(--smemo-text-muted)]">{column.subtitle}</p>
          </div>
        </div>
        <span className="rounded-md bg-[#FEC502]/30 px-2 py-0.5 text-xs font-bold text-[var(--smemo-text)]">
          {items.length}
        </span>
      </div>

      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 space-y-3">
          {items.map((exam) => (
            <SortableExamCard
              key={exam.id}
              exam={exam}
              columns={allColumns}
              showCfu={showCfu}
              gradeMax={gradeMax}
              onDelete={onDelete}
              onQuickMove={onQuickMove}
              onNavigate={onNavigate}
            />
          ))}
          {items.length === 0 && (
            <div className="font-hand flex h-24 items-center justify-center rounded-md border border-dashed border-[var(--smemo-border)] text-[15px] text-[var(--smemo-text-muted)]">
              Trascina una scheda qui
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
};
