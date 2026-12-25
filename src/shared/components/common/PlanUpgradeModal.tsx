import React, { useEffect } from 'react';
import { Check, Crown, Sparkles, X } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
  PLAN_FEATURES,
  type FeatureFlagKey,
  type PlanTier,
} from '@/shared/data/plans';
import { playSmemoSound } from '@/core/platform/smemoSounds';

interface PlanUpgradeModalProps {
  open: boolean;
  currentPlan: PlanTier;
  highlightedFeature?: FeatureFlagKey | null;
  onSelectPlan: (plan: PlanTier) => void;
  onClose: () => void;
}

const BASE_PERKS = [
  'Tutti i moduli core inclusi (Diario, Note, Lavagna, Bacheca, Libretto, Agenda, Timer, Ripasso)',
  'Smemo Archivio multi-anno e Smemo Scan inclusi',
  'Tutte le 4 copertine tema (Classic, Giallo Pop, Blu Smemo, All Black)',
  'Backup completo .smemo.json 100% locale e offline',
];

export const PlanUpgradeModal: React.FC<PlanUpgradeModalProps> = ({
  open,
  currentPlan,
  highlightedFeature,
  onSelectPlan,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const activeMeta = highlightedFeature
    ? PLAN_FEATURES.find((f) => f.key === highlightedFeature)
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Confronto Piani SMEMO Base e Pro"
      className="fixed inset-0 z-[115] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="smemo-glass-card-strong flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden text-[var(--smemo-text)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--smemo-border-subtle)] px-5 py-4 sm:px-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEC502] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#111111]">
              <Crown className="h-3 w-3" />
              SMEMO Base & Pro
            </div>
            <h2 className="font-display text-xl uppercase leading-tight">
              {activeMeta ? activeMeta.title : 'Scegli la tua esperienza SMEMO'}
            </h2>
            {activeMeta ? (
              <p className="text-xs text-[var(--smemo-text-muted)]">
                {activeMeta.description} Fa parte del piano <strong>Pro</strong> (puoi provarlo subito in anteprima locale).
              </p>
            ) : (
              <p className="text-xs text-[var(--smemo-text-muted)]">
                Tutte le funzioni principali restano gratis. Il piano Pro aggiunge personalizzazione profonda e zero spazi sponsor.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="smemo-spring-press flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--smemo-border)] hover:border-[var(--smemo-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2 sm:p-6">
          {/* Card Piano BASE */}
          <div
            className={cn(
              'smemo-glass-card flex flex-col justify-between gap-4 p-4',
              currentPlan === 'base' && 'ring-2 ring-[#111111] dark:ring-white/40'
            )}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg uppercase">Base</h3>
                  <p className="text-[11px] font-semibold text-[var(--smemo-text-muted)]">
                    Gratis per sempre
                  </p>
                </div>
                {currentPlan === 'base' && (
                  <span className="rounded-full border border-[var(--smemo-border-strong)] px-2 py-0.5 text-[10px] font-bold uppercase">
                    Attivo
                  </span>
                )}
              </div>

              <ul className="space-y-2 text-xs text-[var(--smemo-text)]">
                {BASE_PERKS.map((perk) => (
                  <li key={perk} className="flex items-start gap-2 leading-snug">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => {
                playSmemoSound('pop');
                onSelectPlan('base');
                onClose();
              }}
              className={cn(
                'smemo-spring-press w-full rounded-full border px-4 py-2.5 text-xs font-bold uppercase transition',
                currentPlan === 'base'
                  ? 'border-[var(--smemo-border-strong)] bg-black/5 text-[var(--smemo-text-muted)] dark:bg-white/10'
                  : 'border-[var(--smemo-border-strong)] bg-[var(--smemo-glass-bg-strong)] text-[var(--smemo-text)] hover:border-[var(--smemo-ink)]'
              )}
            >
              {currentPlan === 'base' ? 'Piano Base attivo' : 'Torna a Base'}
            </button>
          </div>

          {/* Card Piano PRO */}
          <div
            className={cn(
              'smemo-glass-card smemo-glass-tint-yellow flex flex-col justify-between gap-4 p-4',
              currentPlan === 'pro' && 'ring-2 ring-[#FEC502]'
            )}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display flex items-center gap-1.5 text-lg uppercase">
                    <span>Pro</span>
                    <Sparkles className="h-4 w-4 text-[#E75792]" />
                  </h3>
                  <p className="text-[11px] font-semibold text-[var(--smemo-text-muted)]">
                    Ad-Free & Alta Personalizzazione
                  </p>
                </div>
                {currentPlan === 'pro' && (
                  <span className="rounded-full bg-[#FEC502] px-2 py-0.5 text-[10px] font-bold uppercase text-[#111111]">
                    Attivo
                  </span>
                )}
              </div>

              <ul className="space-y-2 text-xs text-[var(--smemo-text)]">
                <li className="flex items-start gap-2 font-semibold leading-snug">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E75792]" />
                  <span>Tutto il Piano Base, più:</span>
                </li>
                {PLAN_FEATURES.map((feat) => (
                  <li
                    key={feat.key}
                    className={cn(
                      'flex items-start gap-2 rounded-xl px-1.5 py-1 leading-snug',
                      highlightedFeature === feat.key && 'bg-[#FEC502]/30 font-semibold'
                    )}
                  >
                    <Crown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FEC502]" />
                    <span>
                      <strong>{feat.title}:</strong> {feat.description}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => {
                playSmemoSound('success');
                onSelectPlan('pro');
                onClose();
              }}
              className="smemo-pop-btn inline-flex w-full items-center justify-center gap-1.5 bg-[#FEC502] px-4 py-2.5 text-xs font-bold uppercase text-[#111111]"
            >
              <Crown className="h-3.5 w-3.5" />
              {currentPlan === 'pro' ? 'Anteprima Pro attiva' : 'Attiva Anteprima Pro'}
            </button>
          </div>
        </div>

        <div className="border-t border-[var(--smemo-border-subtle)] px-5 py-3 text-center text-[11px] font-medium text-[var(--smemo-text-muted)]">
          Modalità anteprima locale · Nessun pagamento o abbonamento reale richiesto.
        </div>
      </div>
    </div>
  );
};
