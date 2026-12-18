import type { ExamItem } from '@/core/db/types';

export interface LibrettoChartPoint {
  name: string;
  voto: number;
  media: number;
}

export interface LibrettoMetrics {
  count: number;
  totalCfu: number;
  arithAvg: number;
  weightedAvg: number;
  degreeBase: number;
  simWeighted: number;
  chartData: LibrettoChartPoint[];
}

export interface LibrettoMetricsOptions {
  simGrade: number;
  simCfu: number;
  gradeMin: number;
  gradeMax: number;
  useCfuWeighting: boolean;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Calcola in modo puro e testabile media aritmetica, media ponderata (su CFU o uniforme),
 * proiezione base di laurea (110), simulatore prossimo voto e serie storica per il grafico.
 */
export function calculateLibrettoMetrics(
  exams: ExamItem[],
  options: LibrettoMetricsOptions
): LibrettoMetrics {
  const passed = exams
    .filter((e) => e.status === 'passed' && e.grade !== null)
    .sort((a, b) => (a.examDate ?? '').localeCompare(b.examDate ?? ''));

  const count = passed.length;
  const totalCfu = passed.reduce((s, e) => s + e.cfu, 0);
  const sumGrades = passed.reduce((s, e) => s + (e.grade ?? 0), 0);
  const arithAvg = count > 0 ? sumGrades / count : 0;

  const weightOf = (e: ExamItem) => (options.useCfuWeighting ? Math.max(1, e.cfu) : 1);
  const totalWeight = passed.reduce((s, e) => s + weightOf(e), 0);
  const weightedSum = passed.reduce((s, e) => s + (e.grade ?? 0) * weightOf(e), 0);
  const weightedAvg = totalWeight > 0 ? weightedSum / totalWeight : 0;

  const degreeBase = weightedAvg > 0 ? (weightedAvg * 110) / 30 : 0;

  const nextG = clampNumber(options.simGrade, options.gradeMin, options.gradeMax);
  const nextW = options.useCfuWeighting ? clampNumber(options.simCfu, 1, 30) : 1;
  const simWeighted = (weightedSum + nextG * nextW) / (totalWeight + nextW);

  let cumWeighted = 0;
  let cumWeight = 0;
  const chartData: LibrettoChartPoint[] = passed.map((ex) => {
    const w = weightOf(ex);
    cumWeighted += (ex.grade ?? 0) * w;
    cumWeight += w;
    return {
      name: ex.name.length > 14 ? `${ex.name.slice(0, 14)}…` : ex.name,
      voto: ex.grade ?? 0,
      media: Number((cumWeighted / cumWeight).toFixed(2)),
    };
  });

  return {
    count,
    totalCfu,
    arithAvg,
    weightedAvg,
    degreeBase,
    simWeighted,
    chartData,
  };
}
