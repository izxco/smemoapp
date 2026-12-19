import React, { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { NAV_ITEMS, type SectionId } from '@/shared/types/navigation';
import { SMEMO_THEMES, type SmemoThemeId } from '@/shared/data/brandCopy';
import {
  PROFILE_PRESETS,
  type ProfilePresetId,
} from '@/shared/data/profiles';
import { SmemoWordmark, TricolorBar } from '@/shared/components/brand/BrandAssets';

interface ProfileOnboardingModalProps {
  open: boolean;
  isFirstRun?: boolean;
  initialProfileId: ProfilePresetId;
  initialUserName: string;
  initialTheme: SmemoThemeId;
  initialSections: SectionId[];
  onClose?: () => void;
  onComplete: (config: {
    profileId: ProfilePresetId;
    userName: string;
    theme: SmemoThemeId;
    enabledSections: SectionId[];
  }) => Promise<void>;
}

export const ProfileOnboardingModal: React.FC<ProfileOnboardingModalProps> = ({
  open,
  isFirstRun = false,
  initialProfileId,
  initialUserName,
  initialTheme,
  initialSections,
  onClose,
  onComplete,
}) => {
  const [profileId, setProfileId] = useState<ProfilePresetId>(initialProfileId);
  const [userName, setUserName] = useState(initialUserName);
  const [theme, setTheme] = useState<SmemoThemeId>(initialTheme);
  const [sections, setSections] = useState<SectionId[]>(initialSections);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSelectProfile = (id: ProfilePresetId) => {
    const preset = PROFILE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setProfileId(id);
    setSections(preset.defaultSections);
    setTheme(preset.defaultTheme);
    if (!userName.trim() || PROFILE_PRESETS.some((p) => p.defaultUserName === userName)) {
      setUserName(preset.defaultUserName);
    }
  };

  const toggleSection = (id: SectionId) => {
    if (id === 'oggi') return; // Smemo Diario resta sempre attivo
    setSections((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const preset = PROFILE_PRESETS.find((p) => p.id === profileId) ?? PROFILE_PRESETS[0];
      await onComplete({
        profileId,
        userName: userName.trim() || preset.defaultUserName,
        theme,
        enabledSections: Array.from(new Set<SectionId>(['oggi', ...sections])),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs sm:p-5"
      onClick={!isFirstRun ? onClose : undefined}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="smemo-paper-card flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)] shadow-xl"
      >
        <TricolorBar className="h-[3px]" />

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--smemo-border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <SmemoWordmark variant="black" size="md" className="dark:brightness-0 dark:invert" />
            <span className="rounded-md bg-[#FEC502] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#111111]">
              {isFirstRun ? 'Benvenuto' : 'Personalizza'}
            </span>
          </div>
          {!isFirstRun && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[var(--smemo-border)] px-3 py-1 text-xs font-semibold hover:border-[var(--smemo-ink)]"
            >
              Chiudi
            </button>
          )}
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* 1. Scelta Profilo Preimpostato */}
          <div className="space-y-2.5">
            <div>
              <h2 className="font-display text-lg uppercase sm:text-xl">
                1. Come vuoi usare SMEMO?
              </h2>
              <p className="text-xs text-[var(--smemo-text-muted)]">
                Scegli un profilo preimpostato: adatteremo moduli, etichette e layout. Potrai cambiarlo quando vuoi.
              </p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {PROFILE_PRESETS.map((preset) => {
                const selected = profileId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectProfile(preset.id)}
                    className={cn(
                      'flex flex-col items-start rounded-lg border p-4 text-left transition',
                      selected
                        ? 'border-[#111111] bg-[#FEC502] text-[#111111] ring-1 ring-[#111111]'
                        : 'border-[var(--smemo-border)] bg-[var(--smemo-bg)] hover:border-[var(--smemo-border-strong)]'
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-xl">{preset.emoji}</span>
                      {selected && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#080808] text-[#FEC502]">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="mt-2 text-sm font-black uppercase leading-tight">
                      {preset.label}
                    </div>
                    <p
                      className={cn(
                        'mt-1 text-xs leading-snug',
                        selected ? 'text-[#080808]/80' : 'text-[var(--smemo-text-muted)]'
                      )}
                    >
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Personalizza Moduli Attivi */}
          <div className="space-y-2.5">
            <div>
              <h2 className="font-display text-base uppercase sm:text-lg">
                2. Scegli i moduli visibili nell’interfaccia
              </h2>
              <p className="text-xs text-[var(--smemo-text-muted)]">
                Attiva solo gli strumenti che ti servono davvero (i dati non vengono mai cancellati se nascondi un modulo).
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {NAV_ITEMS.map((item) => {
                const active = sections.includes(item.id);
                const locked = item.id === 'oggi';
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={locked}
                    onClick={() => toggleSection(item.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition',
                      active
                        ? 'border-[#111111] bg-[#111111] text-[#FEC502]'
                        : 'border-[var(--smemo-border)] bg-[var(--smemo-bg)] text-[var(--smemo-text-muted)] hover:border-[var(--smemo-border-strong)]',
                      locked && 'cursor-default opacity-80'
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Nome & Copertina */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-wider text-[var(--smemo-text-muted)]">
                3. Il tuo nome o titolo diario
              </label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Es. Marco, Studio Design, 5ª B..."
                className="w-full rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-2 text-sm font-medium outline-none focus:border-[var(--smemo-ink)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-wider text-[var(--smemo-text-muted)]">
                4. Copertina SMEMO
              </label>
              <div className="grid grid-cols-4 gap-2">
                {SMEMO_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    onClick={() => setTheme(t.id)}
                    className={cn(
                      'flex h-10 items-center justify-center rounded-lg border transition',
                      theme === t.id
                        ? 'border-[#080808] ring-2 ring-[#23B5D7]'
                        : 'border-black/25'
                    )}
                    style={{ backgroundColor: t.swatchBg }}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-black/20"
                      style={{ backgroundColor: t.swatchAccent }}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-6 py-4">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--smemo-text-muted)]">
            <span className="inline-flex h-2.5 w-4 shrink-0 overflow-hidden rounded-[2px] border border-black/15" aria-hidden="true">
              <span className="flex-1 bg-[#009246]" />
              <span className="flex-1 bg-white" />
              <span className="flex-1 bg-[#CE2B37]" />
            </span>
            <span>100% Made in Italy · I tuoi dati restano tuoi</span>
          </span>
          <button
            type="submit"
            disabled={saving}
            className="smemo-pop-btn inline-flex items-center gap-2 bg-[#FEC502] px-5 py-2.5 text-xs font-black uppercase text-[#080808] disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {isFirstRun ? 'Inizia con SMEMO' : 'Salva Personalizzazione'}
          </button>
        </div>
      </form>
    </div>
  );
};
