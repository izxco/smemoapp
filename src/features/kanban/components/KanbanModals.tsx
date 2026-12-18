import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ExamItem, ExamPriority, ExamStatus } from '@/core/db/types';
import type { KanbanProfileCopy } from '@/shared/data/profileCopy';
import { cn } from '@/shared/lib/utils';

export interface NewExamFormData {
  name: string;
  professor: string;
  cfu: number;
  examDate: string | null;
  priority: ExamPriority;
  status: ExamStatus;
  notes: string;
}

interface AddExamModalProps {
  open: boolean;
  copy: KanbanProfileCopy;
  onClose: () => void;
  onSubmit: (data: NewExamFormData) => Promise<void>;
}

export const AddExamModal: React.FC<AddExamModalProps> = ({ open, copy, onClose, onSubmit }) => {
  const [form, setForm] = useState({
    name: '',
    professor: '',
    cfu: '9',
    examDate: '',
    priority: 'medium' as ExamPriority,
    status: 'todo' as ExamStatus,
    notes: '',
  });

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    await onSubmit({
      name: form.name.trim(),
      professor: form.professor.trim(),
      cfu: Math.max(1, Math.min(30, Number(form.cfu) || 6)),
      examDate: form.examDate || null,
      priority: form.priority,
      status: form.status,
      notes: form.notes.trim(),
    });
    setForm({
      name: '',
      professor: '',
      cfu: '9',
      examDate: '',
      priority: 'medium',
      status: 'todo',
      notes: '',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="smemo-pop-card w-full max-w-md space-y-4 rounded-lg bg-[var(--smemo-surface-elevated)] p-5 sm:p-6"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg uppercase text-[var(--smemo-text)]">
            {copy.modalTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 hover:bg-black/10"
            aria-label="Chiudi"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <input
            required
            placeholder={copy.titlePlaceholder}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3.5 py-2 outline-none focus:border-[#23B5D7]"
          />
          <div className={cn('grid gap-3', copy.showCfu ? 'grid-cols-2' : 'grid-cols-1')}>
            <input
              placeholder={copy.personPlaceholder}
              value={form.professor}
              onChange={(e) => setForm({ ...form, professor: e.target.value })}
              className="rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3.5 py-2 outline-none focus:border-[var(--smemo-border-strong)]"
            />
            {copy.showCfu && (
              <input
                type="number"
                min={1}
                max={30}
                placeholder="CFU"
                value={form.cfu}
                onChange={(e) => setForm({ ...form, cfu: e.target.value })}
                className="rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3.5 py-2 outline-none focus:border-[var(--smemo-border-strong)]"
              />
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={form.examDate}
              onChange={(e) => setForm({ ...form, examDate: e.target.value })}
              className="rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2 outline-none focus:border-[var(--smemo-border-strong)]"
            />
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as ExamPriority })}
              className="rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2 outline-none focus:border-[var(--smemo-border-strong)]"
            >
              <option value="low">Priorità Relax</option>
              <option value="medium">Priorità Media</option>
              <option value="high">Priorità Urgente</option>
            </select>
          </div>
          <textarea
            rows={2}
            placeholder={copy.notesPlaceholder}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3.5 py-2 outline-none focus:border-[var(--smemo-border-strong)]"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--smemo-border-strong)] px-4 py-2 text-xs font-extrabold uppercase"
          >
            Annulla
          </button>
          <button
            type="submit"
            className="smemo-pop-btn bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#080808]"
          >
            {copy.saveButton}
          </button>
        </div>
      </form>
    </div>
  );
};

interface RecordGradeModalProps {
  exam: ExamItem | null;
  copy: KanbanProfileCopy;
  onClose: () => void;
  onConfirm: (grade: number, cumLaude: boolean) => Promise<void>;
}

export const RecordGradeModal: React.FC<RecordGradeModalProps> = ({
  exam,
  copy,
  onClose,
  onConfirm,
}) => {
  const [gradeValue, setGradeValue] = useState(copy.defaultGrade);
  const [laudeValue, setLaudeValue] = useState(false);

  useEffect(() => {
    setGradeValue(copy.defaultGrade);
    setLaudeValue(false);
  }, [copy.defaultGrade, exam?.id]);

  if (!exam) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Math.max(copy.gradeMin, Math.min(copy.gradeMax, Number(gradeValue) || copy.gradeMin));
    await onConfirm(numeric, copy.gradeMax === 30 && numeric === 30 ? laudeValue : false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="smemo-pop-card w-full max-w-sm space-y-4 rounded-lg bg-[var(--smemo-surface-elevated)] p-6"
      >
        <h3 className="font-display text-lg uppercase text-[var(--smemo-text)]">
          Registra Voto
        </h3>
        <p className="text-sm text-[var(--smemo-text-muted)]">
          Inserisci il voto di <strong>{exam.name}</strong> ({copy.gradeMin}–{copy.gradeMax}) per
          aggiornare subito la tua media:
        </p>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min={copy.gradeMin}
            max={copy.gradeMax}
            required
            value={gradeValue}
            onChange={(e) => setGradeValue(e.target.value)}
            className="w-24 rounded-lg border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-2 text-center font-display text-xl outline-none focus:border-[#23B5D7]"
          />
          {copy.gradeMax === 30 && Number(gradeValue) === 30 && (
            <label className="flex items-center gap-2 text-sm font-bold">
              <input
                type="checkbox"
                checked={laudeValue}
                onChange={(e) => setLaudeValue(e.target.checked)}
                className="h-4 w-4 accent-[#080808]"
              />
              Con Lode!
            </label>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--smemo-border-strong)] px-4 py-2 text-xs font-extrabold uppercase"
          >
            Annulla
          </button>
          <button
            type="submit"
            className="smemo-pop-btn bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#080808]"
          >
            Salva Voto
          </button>
        </div>
      </form>
    </div>
  );
};
