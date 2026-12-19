import React from 'react';
import { Coffee, Flame, Sparkles, Timer } from 'lucide-react';
import { PomodoroWidget } from '@/features/dashboard/PomodoroWidget';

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

export const TimerModule: React.FC = () => {
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#111111]/20 bg-[#23B5D7] text-[#111111]">
          <Timer className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-display text-2xl uppercase leading-tight text-[var(--smemo-text)]">
            Smemo Timer · Focus
          </h1>
          <p className="text-sm text-[var(--smemo-text-muted)]">
            Spazio dedicato alla concentrazione con metodo Pomodoro, pause guidate e avviso sonoro.
          </p>
        </div>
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
                className="smemo-spring-card relative overflow-hidden rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] p-4"
              >
                <span
                  className="absolute inset-x-0 top-0 h-1"
                  style={{ backgroundColor: tip.color }}
                />
                <div className="flex items-start gap-3 pt-0.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#111111]/15 text-[#111111]"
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
