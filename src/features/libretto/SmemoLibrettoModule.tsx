import React, { useEffect, useMemo, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from '@tanstack/react-table';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpDown,
  Award,
  Calculator,
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { db, isActiveRecord } from '@/core/db/database';
import {
  createExam,
  deleteExam,
  updateExam,
} from '@/core/domain/workspaceService';
import type { ExamItem, ExamStatus } from '@/core/db/types';
import type { ProfilePresetId, StudentLevel } from '@/shared/data/profiles';
import { getKanbanCopy, getLibrettoCopy } from '@/shared/data/profileCopy';
import { cn, uid } from '@/shared/lib/utils';
import { calculateLibrettoMetrics, clampNumber } from './librettoMetrics';
import { SectionPrimaryCta } from '@/shared/components/common/SectionPrimaryCta';

const columnHelper = createColumnHelper<ExamItem>();

const STATUS_STYLE: Record<ExamStatus, string> = {
  todo: 'bg-[#FEC502]/25 text-[var(--smemo-text)]',
  studying: 'bg-[#23B5D7]/20 text-[var(--smemo-text)]',
  booked: 'bg-[#E75792]/20 text-[var(--smemo-text)]',
  passed: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200',
};

interface LibrettoModuleProps {
  degreeTargetCfu: number;
  profileId: ProfilePresetId;
  studentLevel: StudentLevel;
}

export const SmemoLibrettoModule: React.FC<LibrettoModuleProps> = ({
  degreeTargetCfu,
  profileId,
  studentLevel,
}) => {
  const copy = useMemo(() => getLibrettoCopy(profileId, studentLevel), [profileId, studentLevel]);
  const kanbanCopy = useMemo(
    () => getKanbanCopy(profileId, studentLevel),
    [profileId, studentLevel]
  );
  const isSuperiori = profileId === 'studente' && studentLevel === 'superiori';

  const exams =
    useLiveQuery(async () => (await db.exams.toArray()).filter(isActiveRecord), []) ?? [];
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [simGrade, setSimGrade] = useState(String(copy.defaultGrade));
  const [simCfu, setSimCfu] = useState('9');

  const [quickName, setQuickName] = useState('');
  const [quickCfu, setQuickCfu] = useState('6');
  const [quickGrade, setQuickGrade] = useState(String(copy.defaultGrade));
  const [quickLaude, setQuickLaude] = useState(false);

  // Riallinea i default numerici se l'utente cambia profilo (es. da Università 18-30 a Superiori 1-10)
  useEffect(() => {
    setSimGrade(String(copy.defaultGrade));
    setQuickGrade(String(copy.defaultGrade));
  }, [copy.defaultGrade]);

  const metrics = useMemo(
    () =>
      calculateLibrettoMetrics(exams, {
        simGrade: Number(simGrade) || copy.defaultGrade,
        simCfu: Number(simCfu) || 9,
        gradeMin: copy.gradeMin,
        gradeMax: copy.gradeMax,
        useCfuWeighting: copy.showCfu,
      }),
    [exams, simGrade, simCfu, copy.defaultGrade, copy.gradeMin, copy.gradeMax, copy.showCfu]
  );

  const handleGradeChange = async (exam: ExamItem, value: string) => {
    if (!value) {
      await updateExam(exam.id, { grade: null, cumLaude: false, status: 'studying' });
      return;
    }
    const raw = Number(value);
    if (Number.isNaN(raw)) return;
    const g = clampNumber(raw, copy.gradeMin, copy.gradeMax);
    await updateExam(exam.id, {
      grade: g,
      status: 'passed',
      cumLaude: copy.showLaude && g === 30 ? exam.cumLaude : false,
    });
  };

  const columns = useMemo(() => {
    const baseCols = [
      columnHelper.accessor('name', {
        header: copy.itemColumnHeader,
        cell: (info) => (
          <div>
            <div className="font-extrabold">{info.getValue()}</div>
            <div className="text-xs text-[var(--smemo-text-muted)]">
              {info.row.original.professor || info.row.original.semester}
            </div>
          </div>
        ),
      }),
      ...(copy.showCfu
        ? [
            columnHelper.accessor('cfu', {
              header: 'CFU',
              cell: (info) => (
                <span className="rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-2 py-0.5 text-xs font-black">
                  {info.getValue()}
                </span>
              ),
            }),
          ]
        : []),
      columnHelper.accessor('status', {
        header: 'Stato',
        cell: (info) => {
          const st = info.getValue();
          return (
            <span className={cn('rounded-md px-2.5 py-0.5 text-xs font-extrabold', STATUS_STYLE[st])}>
              {kanbanCopy.columns[st].title}
            </span>
          );
        },
      }),
      columnHelper.accessor('grade', {
        header: copy.showCfu || isSuperiori ? 'Voto' : 'Punteggio',
        cell: (info) => {
          const ex = info.row.original;
          return (
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={copy.gradeMin}
                max={copy.gradeMax}
                placeholder="—"
                value={ex.grade ?? ''}
                onChange={(e) => handleGradeChange(ex, e.target.value)}
                className="w-16 rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-2 py-1 text-center text-sm font-extrabold outline-none focus:border-[#080808]"
              />
              {copy.showLaude && ex.grade === 30 && (
                <button
                  type="button"
                  onClick={() => void updateExam(ex.id, { cumLaude: !ex.cumLaude })}
                  className={cn(
                    'rounded-md border border-[#080808] px-1.5 py-1 text-[10px] font-black transition',
                    ex.cumLaude
                      ? 'bg-[#FEC502] text-[#080808]'
                      : 'bg-[var(--smemo-bg)] text-[var(--smemo-text-muted)]'
                  )}
                  title="Attiva/Disattiva Lode"
                >
                  LODE
                </button>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor('examDate', {
        header: 'Data',
        cell: (info) => (
          <span className="text-xs font-semibold text-[var(--smemo-text-muted)]">
            {info.getValue() || '—'}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: '',
        cell: (info) => (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Eliminare "${info.row.original.name}"?`)) {
                void deleteExam(info.row.original.id);
              }
            }}
            className="rounded-lg p-1.5 text-[var(--smemo-text-muted)] hover:bg-[#DA2222]/10 hover:text-[#DA2222]"
            title="Elimina"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ),
      }),
    ];
    return baseCols;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [copy, kanbanCopy, isSuperiori]);

  const table = useReactTable({
    data: exams,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const handleQuickAddPassed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickName.trim()) return;
    const g = clampNumber(Number(quickGrade) || copy.defaultGrade, copy.gradeMin, copy.gradeMax);
    await createExam({
      id: uid('exam'),
      name: quickName.trim(),
      professor: '',
      cfu: copy.showCfu ? clampNumber(Number(quickCfu) || 6, 1, 30) : 1,
      semester: copy.showCfu ? 'Libretto' : isSuperiori ? 'Anno scolastico' : 'Obiettivi',
      status: 'passed',
      grade: g,
      cumLaude: copy.showLaude && g === 30 && quickLaude,
      examDate: new Date().toISOString().slice(0, 10),
      priority: 'low',
      notes: '',
      order: exams.length,
    });
    setQuickName('');
  };

  const cfuPercent = Math.min(100, Math.round((metrics.totalCfu / degreeTargetCfu) * 100));

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-8">
      <div className="flex flex-col items-start gap-3">
        <div>
          <h1 className="font-display text-2xl uppercase text-[var(--smemo-text)]">{copy.title}</h1>
          <p className="text-sm text-[var(--smemo-text-muted)]">{copy.subtitle}</p>
        </div>
        <SectionPrimaryCta
          label={copy.quickAddButton}
          icon={Plus}
          onClick={() => {
            const el = document.getElementById('smemo-libretto-quick-add');
            el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el?.querySelector('input')?.focus();
          }}
        />
      </div>

      {/* KPI */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="smemo-glass-card smemo-glass-tint-cyan relative overflow-hidden p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
            {copy.avgLabel}
          </div>
          <div className="font-display mt-1 text-3xl text-[var(--smemo-text)]">
            {metrics.weightedAvg > 0 ? metrics.weightedAvg.toFixed(2) : '—'}
          </div>
          <div className="text-xs text-[var(--smemo-text-muted)]">
            Aritmetica: {metrics.arithAvg > 0 ? metrics.arithAvg.toFixed(2) : '—'}
          </div>
        </div>

        {copy.showDegreeBase ? (
          <div className="smemo-glass-card smemo-glass-tint-pink relative overflow-hidden p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
              <span>Base Laurea</span>
              <Award className="h-4 w-4 text-[#FEC502]" />
            </div>
            <div className="font-display mt-1 text-3xl text-[#E75792]">
              {metrics.degreeBase > 0 ? metrics.degreeBase.toFixed(1) : '—'}
              <span className="ml-1 font-sans text-sm text-[var(--smemo-text-muted)]">/ 110</span>
            </div>
            <div className="text-xs text-[var(--smemo-text-muted)]">
              (Media × 110) / 30
            </div>
          </div>
        ) : (
          <div className="smemo-glass-card smemo-glass-tint-pink relative overflow-hidden p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
              <span>Scala</span>
              <Award className="h-4 w-4 text-[#FEC502]" />
            </div>
            <div className="font-display mt-1 text-3xl text-[#E75792]">
              {copy.gradeMin}–{copy.gradeMax}
            </div>
            <div className="text-xs text-[var(--smemo-text-muted)]">Media automatica</div>
          </div>
        )}

        <div className="smemo-glass-card smemo-glass-tint-yellow relative overflow-hidden p-4 sm:p-5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
            <span>{copy.showCfu ? 'CFU Superati' : 'Completati'}</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="font-display mt-1 text-3xl">
            {copy.showCfu ? (
              <>
                {metrics.totalCfu}
                <span className="ml-1 font-sans text-sm text-[var(--smemo-text-muted)]">
                  / {degreeTargetCfu}
                </span>
              </>
            ) : (
              metrics.count
            )}
          </div>
          {copy.showCfu ? (
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/8 dark:bg-white/10">
              <div className="h-full bg-[#FEC502]" style={{ width: `${cfuPercent}%` }} />
            </div>
          ) : (
            <div className="text-xs text-[var(--smemo-text-muted)]">Su {exams.length} totali</div>
          )}
        </div>

        {/* Simulatore prossimo voto */}
        <div className="smemo-glass-card smemo-glass-tint-yellow p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            <Calculator className="h-4 w-4 text-[var(--smemo-text)]" />
            <span>Simula Prossimo</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <input
              type="number"
              min={copy.gradeMin}
              max={copy.gradeMax}
              value={simGrade}
              onChange={(e) => setSimGrade(e.target.value)}
              className="w-14 rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-1.5 py-1 text-center text-xs font-bold"
              title="Valore ipotetico"
            />
            {copy.showCfu && (
              <>
                <span className="text-xs font-semibold">×</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={simCfu}
                  onChange={(e) => setSimCfu(e.target.value)}
                  className="w-14 rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-1.5 py-1 text-center text-xs font-bold"
                  title="CFU"
                />
                <span className="text-[11px] font-bold uppercase">CFU</span>
              </>
            )}
          </div>
          <div className="mt-2 text-xs font-semibold">
            Nuova media:{' '}
            <span className="font-display text-lg text-[var(--smemo-text)]">
              {metrics.simWeighted > 0 ? metrics.simWeighted.toFixed(2) : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Grafico + Form aggiunta rapida */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="smemo-glass-card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#23B5D7]" />
            <h2 className="text-base font-extrabold uppercase">Andamento & Media Progressiva</h2>
          </div>
          {metrics.chartData.length === 0 ? (
            <div className="flex h-52 items-center justify-center text-center text-sm text-[var(--smemo-text-muted)]">
              {copy.emptyChartMessage}
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.chartData}>
                  <defs>
                    <linearGradient id="smemoCyanGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#23B5D7" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#23B5D7" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[copy.gradeMin, copy.gradeMax + 1]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="voto"
                    name={copy.chartSeriesGrade}
                    stroke="#23B5D7"
                    strokeWidth={2.5}
                    fill="url(#smemoCyanGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="media"
                    name={copy.chartSeriesAvg}
                    stroke="#E75792"
                    strokeWidth={2.5}
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Form rapido */}
        <form
          id="smemo-libretto-quick-add"
          onSubmit={handleQuickAddPassed}
          className="smemo-glass-card flex flex-col justify-between p-5"
        >
          <div className="space-y-3">
            <h2 className="text-base font-extrabold uppercase">{copy.quickAddTitle}</h2>
            <input
              required
              placeholder={copy.quickNamePlaceholder}
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
              className="w-full rounded-lg border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3.5 py-2 text-sm outline-none focus:border-[#23B5D7]"
            />
            <div className={cn('grid gap-2.5', copy.showCfu ? 'grid-cols-2' : 'grid-cols-1')}>
              {copy.showCfu && (
                <label className="space-y-1 text-xs font-extrabold uppercase">
                  <span>CFU</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={quickCfu}
                    onChange={(e) => setQuickCfu(e.target.value)}
                    className="w-full rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2 text-sm"
                  />
                </label>
              )}
              <label className="space-y-1 text-xs font-extrabold uppercase">
                <span>
                  {copy.showCfu || isSuperiori ? 'Voto' : 'Punteggio'} ({copy.gradeMin}
                  –{copy.gradeMax})
                </span>
                <input
                  type="number"
                  min={copy.gradeMin}
                  max={copy.gradeMax}
                  value={quickGrade}
                  onChange={(e) => setQuickGrade(e.target.value)}
                  className="w-full rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2 text-sm"
                />
              </label>
            </div>
            {copy.showLaude && Number(quickGrade) === 30 && (
              <label className="flex items-center gap-2 text-xs font-extrabold">
                <input
                  type="checkbox"
                  checked={quickLaude}
                  onChange={(e) => setQuickLaude(e.target.checked)}
                  className="h-4 w-4 accent-[#080808]"
                />
                30 e Lode!
              </label>
            )}
          </div>
          <button
            type="submit"
            className="smemo-pop-btn mt-4 inline-flex w-full items-center justify-center gap-2 bg-[#FEC502] py-2.5 text-xs font-black uppercase text-[#080808]"
          >
            <Plus className="h-4 w-4" />
            {copy.quickAddButton}
          </button>
        </form>
      </div>

      {/* Tabella */}
      <div className="smemo-glass-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--smemo-border)] px-6 py-4">
          <h2 className="font-display text-base uppercase">
            {copy.allItemsTitle} ({exams.length})
          </h2>
          <div className="flex items-center gap-2 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-1.5">
            <Search className="h-4 w-4 text-[var(--smemo-text-muted)]" />
            <input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={copy.filterPlaceholder}
              className="bg-transparent text-xs outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b-2 border-[var(--smemo-border)] bg-[var(--smemo-bg)] text-xs font-black uppercase text-[var(--smemo-text-muted)]">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th key={header.id} className="px-4 py-3">
                      {header.isPlaceholder ? null : (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-[var(--smemo-text)]"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getCanSort() && (
                            <ArrowUpDown className="h-3 w-3 opacity-60" />
                          )}
                        </button>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[var(--smemo-border)]">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-8 text-center text-sm text-[var(--smemo-text-muted)]"
                  >
                    Nessun elemento registrato. Usa il form qui sopra o aggiungi da Smemo Bacheca.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FEC502]/10">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
