import React, { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { db, isActiveRecord } from '@/core/db/database';
import {
  createExam,
  deleteExam,
  updateExam,
} from '@/core/domain/workspaceService';
import type { SectionId } from '@/shared/types/navigation';
import type { ExamItem, ExamStatus } from '@/core/db/types';
import type { ProfilePresetId, StudentLevel } from '@/shared/data/profiles';
import { getKanbanCopy } from '@/shared/data/profileCopy';
import { cn, uid } from '@/shared/lib/utils';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import { SparkleBurst } from '@/shared/components/brand/SmemoStickers';
import { SectionPrimaryCta } from '@/shared/components/common/SectionPrimaryCta';
import { KANBAN_COLUMNS, type KanbanColumnConfig } from './constants';
import { ExamCardView } from './components/ExamCard';
import { KanbanColumn } from './components/KanbanColumn';
import {
  AddExamModal,
  RecordGradeModal,
  type NewExamFormData,
} from './components/KanbanModals';

interface KanbanModuleProps {
  profileId: ProfilePresetId;
  studentLevel: StudentLevel;
  onNavigate?: (section: SectionId, targetId?: string) => void;
}

export const SmemoKanbanModule: React.FC<KanbanModuleProps> = ({
  profileId,
  studentLevel,
  onNavigate,
}) => {
  const copy = useMemo(() => getKanbanCopy(profileId, studentLevel), [profileId, studentLevel]);
  const columns: KanbanColumnConfig[] = useMemo(
    () =>
      KANBAN_COLUMNS.map((col) => ({
        ...col,
        title: copy.columns[col.id].title,
        subtitle: copy.columns[col.id].subtitle,
      })),
    [copy]
  );

  const exams =
    useLiveQuery(
      async () => (await db.exams.orderBy('order').toArray()).filter(isActiveRecord),
      []
    ) ?? [];
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [gradePromptExam, setGradePromptExam] = useState<ExamItem | null>(null);
  const [mobileColumnFilter, setMobileColumnFilter] = useState<'all' | ExamStatus>('all');
  const [goalBurstKey, setGoalBurstKey] = useState(0);

  const triggerGoalCelebration = () => {
    playSmemoSound('check');
    setGoalBurstKey((k) => k + 1);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const grouped = useMemo(() => {
    const map: Record<ExamStatus, ExamItem[]> = {
      todo: [],
      studying: [],
      booked: [],
      passed: [],
    };
    for (const ex of exams) {
      map[ex.status]?.push(ex);
    }
    return map;
  }, [exams]);

  const activeExam = exams.find((e) => e.id === activeId) ?? null;

  const moveExamToStatus = async (examId: string, nextStatus: ExamStatus) => {
    const target = exams.find((e) => e.id === examId);
    if (!target || target.status === nextStatus) return;

    if (nextStatus === 'passed' && copy.promptGradeOnDone && target.grade === null) {
      setGradePromptExam(target);
      return;
    }

    if (nextStatus === 'passed') {
      triggerGoalCelebration();
    }

    await updateExam(examId, {
      status: nextStatus,
    });
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const overId = String(over.id);
    let targetStatus: ExamStatus | null = null;

    if (columns.some((c) => c.id === overId)) {
      targetStatus = overId as ExamStatus;
    } else {
      const overExam = exams.find((e) => e.id === overId);
      if (overExam) targetStatus = overExam.status;
    }

    if (targetStatus) {
      await moveExamToStatus(String(active.id), targetStatus);
    }
  };

  const handleConfirmGrade = async (grade: number, cumLaude: boolean) => {
    if (!gradePromptExam) return;
    await updateExam(gradePromptExam.id, {
      status: 'passed',
      grade,
      cumLaude,
    });
    triggerGoalCelebration();
    setGradePromptExam(null);
  };

  const handleAddExam = async (data: NewExamFormData) => {
    await createExam({
      id: uid('exam'),
      name: data.name,
      professor: data.professor,
      cfu: copy.showCfu ? data.cfu : 1,
      semester: copy.columns[data.status].title,
      status: data.status,
      grade: null,
      cumLaude: false,
      examDate: data.examDate,
      priority: data.priority,
      notes: data.notes,
      order: exams.length,
    });
    setShowAdd(false);
  };

  const handleDeleteExam = async (id: string) => {
    if (!window.confirm(copy.deleteConfirm)) return;
    await deleteExam(id);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 pb-8 sm:space-y-5">
      <div className="relative flex flex-col items-start gap-3">
        <SparkleBurst
          triggerKey={goalBurstKey}
          label="Obiettivo raggiunto!"
          accentColor="#FEC502"
        />
        <div>
          <h1 className="font-display text-2xl uppercase text-[var(--smemo-text)]">
            {copy.title}
          </h1>
          <p className="text-sm text-[var(--smemo-text-muted)]">{copy.subtitle}</p>
        </div>

        <SectionPrimaryCta
          label={copy.addButton}
          icon={Plus}
          onClick={() => setShowAdd(true)}
          hiddenOnMobile={showAdd || Boolean(gradePromptExam)}
        />
      </div>

      {/* Filtro rapido colonne per smartphone */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 md:hidden">
        <button
          type="button"
          onClick={() => setMobileColumnFilter('all')}
          className={cn(
            'shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold uppercase',
            mobileColumnFilter === 'all'
              ? 'border-[#111111] bg-[#111111] text-[#FEC502]'
              : 'border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)]'
          )}
        >
          Tutte ({exams.length})
        </button>
        {columns.map((col) => (
          <button
            key={col.id}
            type="button"
            onClick={() => setMobileColumnFilter(col.id)}
            className={cn(
              'shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold uppercase',
              mobileColumnFilter === col.id
                ? 'border-[#111111] bg-[#FEC502] font-bold text-[#111111]'
                : 'border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)]'
            )}
          >
            {col.title} ({grouped[col.id].length})
          </button>
        ))}
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((col) => {
            const hiddenOnMobile =
              mobileColumnFilter !== 'all' && mobileColumnFilter !== col.id;
            return (
              <div key={col.id} className={cn(hiddenOnMobile && 'hidden md:block')}>
                <KanbanColumn
                  column={col}
                  allColumns={columns}
                  showCfu={copy.showCfu}
                  gradeMax={copy.gradeMax}
                  items={grouped[col.id]}
                  onDelete={handleDeleteExam}
                  onQuickMove={moveExamToStatus}
                  onNavigate={onNavigate}
                />
              </div>
            );
          })}
        </div>

        <DragOverlay>
          {activeExam ? (
            <ExamCardView
              exam={activeExam}
              columns={columns}
              showCfu={copy.showCfu}
              gradeMax={copy.gradeMax}
              isOverlay
            />
          ) : null}
        </DragOverlay>
      </DndContext>

      <AddExamModal
        open={showAdd}
        copy={copy}
        onClose={() => setShowAdd(false)}
        onSubmit={handleAddExam}
      />

      <RecordGradeModal
        exam={gradePromptExam}
        copy={copy}
        onClose={() => setGradePromptExam(null)}
        onConfirm={handleConfirmGrade}
      />
    </div>
  );
};
