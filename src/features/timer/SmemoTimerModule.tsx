import React from 'react';
import { Coffee, Flame, Pause, Play, Sparkles, Timer } from 'lucide-react';
import { PomodoroWidget } from '@/features/dashboard/PomodoroWidget';
import { SectionPrimaryCta } from '@/shared/components/common/SectionPrimaryCta';
import { useSmemoTimer } from '@/core/platform/TimerContext';

const FOCUS_TIPS = [
  {
    icon: Flame,
    color: '#E75792',
    title: '25 minuti pieni',
    text: 'Silenzia le notifiche e scegli una sola attività per volta.',
  },
  {
    icon: Coffee,
    color: '#FEC502',
    title: '5 minuti di pausa',
    text: 'Alzati, bevi un sorso d’acqua e riposa gli occhi dallo schermo.',
  },
  {
    icon: Sparkles,
    color: '#23B5D7',
    title: 'Ogni 4 sessioni',
    text: 'Concediti 15 minuti di relax per ricaricare davvero la concentrazione.',
  },
];

export const SmemoTimerModule: React.FC = () => {
  const { running, toggleRunning, formattedTime } = useSmemoTimer();

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <div className="flex flex-col items-start gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#111111]/15 bg-[#23B5D7] text-[#111111]">
            <Timer className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-2xl uppercase leading-tight text-[var(--smemo-text)]">
              Smemo Timer · Focus
            </h1>
            <p className="text-sm text-[var(--smemo-text-muted)]">
              Continua a scorrere in alto anche quando cambi sezione, così resti sempre concentrato.
            </p>
          </div>
        </div>

        <SectionPrimaryCta
          label={running ? `In pausa (${formattedTime})` : 'Inizia Focus'}
          icon={running ? Pause : Play}
          onClick={toggleRunning}
          activeSpin={running}
          hiddenOnMobile={running}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <PomodoroWidget />
        </div>

        <div className="space-y-3 lg:col-span-2">
          <h2 className="font-display text-sm uppercase tracking-wider text-[var(--smemo-text-muted)]">
            Come funziona il ciclo
          </h2>
          {FOCUS_TIPS.map((tip) => {
            const Icon = tip.icon;
            return (
              <div
                key={tip.title}
                className="smemo-glass-card smemo-spring-card relative overflow-hidden p-4 sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-[#111111]/12 text-[#111111]"
                    style={{ backgroundColor: tip.color }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-sm uppercase text-[var(--smemo-text)]">
                      {tip.title}
                    </h3>
                    <p className="font-hand mt-0.5 text-[15px] leading-snug text-[var(--smemo-text-muted)]">
                      {tip.text}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
