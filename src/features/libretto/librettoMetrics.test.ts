import { describe, expect, it } from 'vitest';
import type { ExamItem } from '@/core/db/types';
import { calculateLibrettoMetrics, clampNumber } from './librettoMetrics';

function makeExam(partial: Partial<ExamItem>): ExamItem {
  return {
    id: partial.id ?? 'ex-1',
    name: partial.name ?? 'Esame',
    professor: partial.professor ?? '',
    cfu: partial.cfu ?? 6,
    semester: partial.semester ?? '1°',
    status: partial.status ?? 'passed',
    grade: partial.grade ?? 28,
    cumLaude: partial.cumLaude ?? false,
    examDate: partial.examDate ?? '2026-06-15',
    priority: partial.priority ?? 'medium',
    notes: partial.notes ?? '',
    order: partial.order ?? 0,
    updatedAt: partial.updatedAt ?? 1,
  };
}

describe('calculateLibrettoMetrics', () => {
  it('calcola media aritmetica, media ponderata CFU, base laurea e simulatore', () => {
    const exams: ExamItem[] = [
      makeExam({ id: '1', name: 'Microeconomia', cfu: 6, grade: 24, examDate: '2026-01-15' }),
      makeExam({ id: '2', name: 'Diritto Privato', cfu: 12, grade: 30, examDate: '2026-02-20' }),
      makeExam({ id: '3', name: 'In preparazione', cfu: 9, status: 'studying', grade: null }),
    ];

    const res = calculateLibrettoMetrics(exams, {
      simGrade: 27,
      simCfu: 6,
      gradeMin: 18,
      gradeMax: 30,
      useCfuWeighting: true,
    });

    // Solo i 2 esami superati contano: (24*6 + 30*12) / 18 = 504 / 18 = 28.00
    expect(res.count).toBe(2);
    expect(res.totalCfu).toBe(18);
    expect(res.arithAvg).toBeCloseTo(27, 5);
    expect(res.weightedAvg).toBeCloseTo(28, 5);
    expect(res.degreeBase).toBeCloseTo((28 * 110) / 30, 5);
    // Simulatore: (504 + 27*6) / 24 = 666 / 24 = 27.75
    expect(res.simWeighted).toBeCloseTo(27.75, 5);
    expect(res.chartData).toHaveLength(2);
    expect(res.chartData[0].media).toBe(24);
    expect(res.chartData[1].media).toBe(28);
  });

  it('supporta scala scolastica 1-10 con peso uniforme (profilo Superiori)', () => {
    const grades: ExamItem[] = [
      makeExam({ id: '1', name: 'Matematica', cfu: 1, grade: 7, examDate: '2026-10-01' }),
      makeExam({ id: '2', name: 'Italiano', cfu: 1, grade: 9, examDate: '2026-10-15' }),
    ];

    const res = calculateLibrettoMetrics(grades, {
      simGrade: 10,
      simCfu: 1,
      gradeMin: 1,
      gradeMax: 10,
      useCfuWeighting: false,
    });

    expect(res.weightedAvg).toBeCloseTo(8, 5);
    expect(res.simWeighted).toBeCloseTo((7 + 9 + 10) / 3, 5);
  });

  it('gestisce correttamente lista vuota e clamp fuori scala', () => {
    const res = calculateLibrettoMetrics([], {
      simGrade: 40,
      simCfu: 9,
      gradeMin: 18,
      gradeMax: 30,
      useCfuWeighting: true,
    });

    expect(res.count).toBe(0);
    expect(res.weightedAvg).toBe(0);
    expect(res.degreeBase).toBe(0);
    expect(res.simWeighted).toBe(30); // clamped a 30
    expect(clampNumber(Number.NaN, 18, 30)).toBe(18);
  });
});
