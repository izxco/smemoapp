import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Crown,
  Eye,
  EyeOff,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { cn, uid } from '@/shared/lib/utils';
import { db } from '@/core/db/database';
import type { CustomSectionDoc } from '@/core/db/types';
import { NAV_ITEMS, type SectionId } from '@/shared/types/navigation';
import { SMEMO_THEMES, type SmemoThemeId } from '@/shared/data/brandCopy';
import {
  PROFILE_PRESETS,
  type ProfilePresetId,
  type StudentLevel,
} from '@/shared/data/profiles';
import {
  CUSTOM_SECTION_COLORS,
  FONT_PRESETS,
  HOME_WIDGETS,
  hasFeature,
  moveHomeWidget,
  toggleHomeWidgetVisibility,
  type FeatureFlagKey,
  type FontPresetId,
  type HomeLayoutConfig,
  type PlanTier,
} from '@/shared/data/plans';
import { SmemoWordmark } from '@/shared/components/brand/BrandAssets';
import { playSmemoSound } from '@/core/platform/smemoSounds';

interface ProfileOnboardingModalProps {
  open: boolean;
  isFirstRun?: boolean;
  initialProfileId: ProfilePresetId;
  initialStudentLevel: StudentLevel;
  initialUserName: string;
  initialTheme: SmemoThemeId;
  initialSections: SectionId[];
  plan: PlanTier;
  initialHideBranded: boolean;
  initialFontPreset: FontPresetId;
  initialHomeLayout: HomeLayoutConfig;
  customSections: CustomSectionDoc[];
  onRequestUpgrade: (feature: FeatureFlagKey) => void;
  onChangePlan: (plan: PlanTier) => void;
  onClose?: () => void;
  onComplete: (config: {
    profileId: ProfilePresetId;
    studentLevel: StudentLevel;
    userName: string;
    theme: SmemoThemeId;
    enabledSections: SectionId[];
    hideBranded: boolean;
    fontPreset: FontPresetId;
    homeLayout: HomeLayoutConfig;
  }) => Promise<void>;
}

const CUSTOM_EMOJIS = ['✈️', '📚', '🏋️', '💸', '🎯', '🎧', '🍳', '🌿'];

export const ProfileOnboardingModal: React.FC<ProfileOnboardingModalProps> = ({
  open,
  isFirstRun = false,
  initialProfileId,
  initialStudentLevel,
  initialUserName,
  initialTheme,
  initialSections,
  plan,
  initialHideBranded,
  initialFontPreset,
  initialHomeLayout,
  customSections,
  onRequestUpgrade,
  onChangePlan,
  onClose,
  onComplete,
}) => {
  const [profileId, setProfileId] = useState<ProfilePresetId>(initialProfileId);
  const [studentLevel, setStudentLevel] = useState<StudentLevel>(initialStudentLevel);
  const [userName, setUserName] = useState(initialUserName);
  const [theme, setTheme] = useState<SmemoThemeId>(initialTheme);
  const [sections, setSections] = useState<SectionId[]>(initialSections);
  const [hideBranded, setHideBranded] = useState(initialHideBranded);
  const [fontPreset, setFontPreset] = useState<FontPresetId>(initialFontPreset);
  const [homeLayout, setHomeLayout] = useState<HomeLayoutConfig>(initialHomeLayout);
  const [saving, setSaving] = useState(false);

  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionEmoji, setNewSectionEmoji] = useState('✈️');
  const [newSectionColor, setNewSectionColor] = useState(CUSTOM_SECTION_COLORS[0]);

  if (!open) return null;

  const isPro = plan === 'pro';

  const handleSelectProfile = (id: ProfilePresetId) => {
    const preset = PROFILE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    playSmemoSound('pop');
    setProfileId(id);
    setSections(preset.defaultSections);
    setTheme(preset.defaultTheme);
    if (!userName.trim() || PROFILE_PRESETS.some((p) => p.defaultUserName === userName)) {
      setUserName(preset.defaultUserName);
    }
  };

  const toggleSection = (id: SectionId) => {
    if (id === 'oggi') return;
    setSections((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleToggleAdFree = () => {
    if (!hasFeature(plan, 'hide_branded_content')) {
      onRequestUpgrade('hide_branded_content');
      return;
    }
    playSmemoSound('pop');
    setHideBranded((v) => !v);
  };

  const handleSelectFont = (id: FontPresetId, proOnly: boolean) => {
    if (proOnly && !hasFeature(plan, 'custom_fonts')) {
      onRequestUpgrade('custom_fonts');
      return;
    }
    playSmemoSound('pop');
    setFontPreset(id);
  };

  const handleMoveWidget = (id: HomeLayoutConfig['order'][number], dir: 'up' | 'down') => {
    if (!hasFeature(plan, 'custom_home_layout')) {
      onRequestUpgrade('custom_home_layout');
      return;
    }
    playSmemoSound('pop');
    setHomeLayout((prev) => ({ ...prev, order: moveHomeWidget(prev.order, id, dir) }));
  };

  const handleToggleWidget = (id: HomeLayoutConfig['order'][number]) => {
    if (!hasFeature(plan, 'custom_home_layout')) {
      onRequestUpgrade('custom_home_layout');
      return;
    }
    playSmemoSound('pop');
    setHomeLayout((prev) => ({
      ...prev,
      hidden: toggleHomeWidgetVisibility(prev.hidden, id),
    }));
  };

  const handleCreateCustomSection = async () => {
    if (!hasFeature(plan, 'custom_sections')) {
      onRequestUpgrade('custom_sections');
      return;
    }
    const title = newSectionTitle.trim();
    if (!title) return;
    const now = Date.now();
    await db.customSections.add({
      id: uid('cs'),
      title,
      emoji: newSectionEmoji,
      accentColor: newSectionColor,
      notesText: '',
      checklistJson: '[]',
      order: customSections.length,
      createdAt: now,
      updatedAt: now,
    });
    playSmemoSound('success');
    setNewSectionTitle('');
  };

  const handleDeleteCustomSection = async (id: string) => {
    playSmemoSound('pop');
    await db.customSections.delete(id);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const preset = PROFILE_PRESETS.find((p) => p.id === profileId) ?? PROFILE_PRESETS[0];
      await onComplete({
        profileId,
        studentLevel,
        userName: userName.trim() || preset.defaultUserName,
        theme,
        enabledSections: Array.from(new Set<SectionId>(['oggi', ...sections])),
        hideBranded,
        fontPreset,
        homeLayout,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-5"
      onClick={!isFirstRun ? onClose : undefined}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="smemo-glass-card-strong flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden text-[var(--smemo-text)] shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--smemo-border-subtle)] px-6 py-4">
          <div className="flex items-center gap-3">
            <SmemoWordmark variant="black" size="md" className="dark:brightness-0 dark:invert" />
            <span className="rounded-full bg-[#FEC502] px-3 py-0.5 text-[11px] font-bold uppercase text-[#111111]">
              {isFirstRun ? 'Benvenuto' : 'Personalizza'}
            </span>
          </div>
          {!isFirstRun && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[var(--smemo-border)] px-3.5 py-1 text-xs font-semibold hover:border-[var(--smemo-ink)]"
            >
              Chiudi
            </button>
          )}
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* 1. Scelta Macro-Profilo (Personale / Studente / Lavoro) */}
          <div className="space-y-3">
            <div>
              <h2 className="font-display text-lg uppercase sm:text-xl">
                1. Come vuoi usare SMEMO?
              </h2>
              <p className="text-xs text-[var(--smemo-text-muted)]">
                Scegli il tuo profilo principale: adatteremo linguaggio e strumenti. Potrai cambiarlo quando vuoi.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {PROFILE_PRESETS.map((preset) => {
                const selected = profileId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectProfile(preset.id)}
                    className={cn(
                      'smemo-spring-card flex flex-col items-start rounded-2xl border p-4 text-left transition',
                      selected
                        ? 'border-[#111111]/20 bg-[#FEC502] text-[#111111] shadow-[0_8px_20px_rgba(254,197,2,0.28)]'
                        : 'border-[var(--smemo-border)] bg-white/55 hover:border-[var(--smemo-ink)]/30 dark:bg-white/[0.05]'
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-2xl">{preset.emoji}</span>
                      {selected && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#111111] text-[#FEC502]">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="font-display mt-2.5 text-base uppercase leading-tight">
                      {preset.label}
                    </div>
                    <p
                      className={cn(
                        'mt-1 text-xs leading-snug',
                        selected ? 'text-[#111111]/80' : 'text-[var(--smemo-text-muted)]'
                      )}
                    >
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Livello studente (Superiori vs Università) */}
            {profileId === 'studente' && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--smemo-border)] bg-white/50 px-4 py-2.5 dark:bg-white/[0.04]">
                <span className="text-xs font-bold uppercase tracking-wide text-[var(--smemo-text-muted)]">
                  Percorso di studio
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-full border border-[var(--smemo-border-subtle)] bg-black/[0.04] p-1 dark:bg-white/[0.06]">
                  {(
                    [
                      ['superiori', '🎒 Superiori (1–10)'],
                      ['universita', '🎓 Università (18–30 + CFU)'],
                    ] as const
                  ).map(([lvl, label]) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        playSmemoSound('pop');
                        setStudentLevel(lvl);
                      }}
                      className={cn(
                        'rounded-full px-3 py-1 text-xs font-bold transition',
                        studentLevel === lvl
                          ? 'bg-[#111111] text-[#FEC502] dark:bg-[#FEC502] dark:text-[#111111]'
                          : 'text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2. Moduli attivi (TUTTI GRATIS nel piano Base) */}
          <div className="space-y-2.5">
            <div>
              <h2 className="font-display text-base uppercase sm:text-lg">
                2. Moduli attivi (tutti inclusi nel piano Base)
              </h2>
              <p className="text-xs text-[var(--smemo-text-muted)]">
                Attiva o nascondi gli strumenti che ti servono: i dati non vengono mai cancellati.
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
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                      active
                        ? 'border-[#111111] bg-[#111111] text-[#FEC502] dark:border-[#FEC502] dark:bg-[#FEC502] dark:text-[#111111]'
                        : 'border-[var(--smemo-border)] bg-white/50 text-[var(--smemo-text-muted)] hover:border-[var(--smemo-border-strong)] dark:bg-white/[0.04]',
                      locked && 'cursor-default opacity-80'
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Nome & Copertina */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--smemo-text-muted)]">
                3. Il tuo nome o titolo diario
              </label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Es. Marco, Studio Design, 5ª B..."
                className="w-full rounded-full border border-[var(--smemo-border)] bg-white/60 px-4 py-2 text-sm font-medium outline-none focus:border-[var(--smemo-ink)] dark:bg-white/[0.06]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--smemo-text-muted)]">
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
                      'flex h-10 items-center justify-center rounded-2xl border transition',
                      theme === t.id
                        ? 'border-[#111111] ring-2 ring-[#FEC502]'
                        : 'border-black/20'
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

          {/* 5. Personalizzazione Avanzata & Ad-Free (Piano Pro) */}
          {!isFirstRun && (
            <div className="smemo-glass-card smemo-glass-tint-yellow space-y-5 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display flex items-center gap-2 text-base uppercase sm:text-lg">
                    <Crown className="h-4 w-4 text-[#E75792]" />
                    5. Personalizzazione Pro & Ad-Free
                  </h2>
                  <p className="text-xs text-[var(--smemo-text-muted)]">
                    Attiva l’anteprima Pro per provare zero sponsor, font custom, layout Home e sezioni extra.
                  </p>
                </div>

                <div className="inline-flex rounded-full border border-[var(--smemo-border)] bg-white/60 p-1 dark:bg-black/30">
                  {(['base', 'pro'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => {
                        playSmemoSound('pop');
                        onChangePlan(tier);
                      }}
                      className={cn(
                        'rounded-full px-3 py-1 text-[11px] font-bold uppercase transition',
                        plan === tier
                          ? tier === 'pro'
                            ? 'bg-[#FEC502] text-[#111111]'
                            : 'bg-[#111111] text-white dark:bg-white dark:text-[#111111]'
                          : 'text-[var(--smemo-text-muted)]'
                      )}
                    >
                      {tier === 'pro' ? 'Pro (Anteprima)' : 'Base'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ad-Free Toggle */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--smemo-border-subtle)] bg-white/60 px-4 py-3 dark:bg-white/[0.05]">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span>Nascondi spazi Branded / Sponsor</span>
                    {!isPro && (
                      <span className="rounded-full bg-[#FEC502] px-1.5 py-0.5 text-[9px] font-black uppercase text-[#111111]">
                        PRO
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--smemo-text-muted)]">
                    Rimuove le card *Collezioni & Partner* da Diario, Archivio e Shop Vetrina.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleAdFree}
                  aria-pressed={isPro && hideBranded}
                  className={cn(
                    'relative h-7 w-12 shrink-0 rounded-full border transition-colors',
                    isPro && hideBranded
                      ? 'border-[#111111] bg-[#FEC502]'
                      : 'border-[var(--smemo-border-strong)] bg-black/15 dark:bg-white/15'
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all',
                      isPro && hideBranded ? 'left-6' : 'left-0.5'
                    )}
                  />
                </button>
              </div>

              {/* Scelta Font */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[var(--smemo-text-muted)]">
                  <span>Font interfaccia</span>
                  {!isPro && (
                    <span className="rounded-full bg-[#FEC502] px-1.5 py-0.5 text-[9px] font-black text-[#111111]">
                      PRO
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {FONT_PRESETS.map((fp) => {
                    const selected = (isPro ? fontPreset : 'smemo-digital') === fp.id;
                    const locked = fp.proOnly && !isPro;
                    return (
                      <button
                        key={fp.id}
                        type="button"
                        onClick={() => handleSelectFont(fp.id, fp.proOnly)}
                        className={cn(
                          'flex flex-col items-start rounded-2xl border px-3 py-2.5 text-left transition',
                          selected
                            ? 'border-[#111111] bg-[#111111] text-[#FEC502] dark:border-[#FEC502] dark:bg-[#FEC502] dark:text-[#111111]'
                            : 'border-[var(--smemo-border)] bg-white/60 hover:border-[var(--smemo-ink)]/30 dark:bg-white/[0.05]',
                          locked && 'opacity-75'
                        )}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-xs font-bold">{fp.label}</span>
                          {locked && <Crown className="h-3 w-3 text-[#FEC502]" />}
                        </div>
                        <span className="mt-0.5 text-[10px] opacity-75">{fp.subtitle}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Personalizza Home */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[var(--smemo-text-muted)]">
                  <span>Ordine & visibilità widget Home</span>
                  {!isPro && (
                    <span className="rounded-full bg-[#FEC502] px-1.5 py-0.5 text-[9px] font-black text-[#111111]">
                      PRO
                    </span>
                  )}
                </div>
                <div className="space-y-1.5">
                  {homeLayout.order.map((widgetId, idx) => {
                    const meta = HOME_WIDGETS.find((w) => w.id === widgetId);
                    if (!meta) return null;
                    const isHidden = homeLayout.hidden.includes(widgetId);
                    return (
                      <div
                        key={widgetId}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--smemo-border-subtle)] bg-white/60 px-3 py-2 dark:bg-white/[0.05]"
                      >
                        <div className="min-w-0">
                          <div className={cn('text-xs font-bold', isHidden && 'opacity-50 line-through')}>
                            {meta.label}
                          </div>
                          <div className="truncate text-[10px] text-[var(--smemo-text-muted)]">
                            {meta.description}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveWidget(widgetId, 'up')}
                            aria-label={`Sposta ${meta.label} su`}
                            className="rounded-full border border-[var(--smemo-border)] p-1 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === homeLayout.order.length - 1}
                            onClick={() => handleMoveWidget(widgetId, 'down')}
                            aria-label={`Sposta ${meta.label} giù`}
                            className="rounded-full border border-[var(--smemo-border)] p-1 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleWidget(widgetId)}
                            aria-label={isHidden ? `Mostra ${meta.label}` : `Nascondi ${meta.label}`}
                            className="rounded-full border border-[var(--smemo-border)] p-1"
                          >
                            {isHidden ? (
                              <EyeOff className="h-3.5 w-3.5 text-[#E75792]" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Nuove Sezioni Personalizzate */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[var(--smemo-text-muted)]">
                  <span>Nuove sezioni personalizzate</span>
                  {!isPro && (
                    <span className="rounded-full bg-[#FEC502] px-1.5 py-0.5 text-[9px] font-black text-[#111111]">
                      PRO
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={newSectionTitle}
                    onChange={(e) => setNewSectionTitle(e.target.value)}
                    placeholder="Es. Viaggi, Libri letti, Workout..."
                    className="min-w-[160px] flex-1 rounded-full border border-[var(--smemo-border)] bg-white/65 px-3.5 py-2 text-xs font-medium outline-none dark:bg-white/[0.06]"
                  />
                  <select
                    value={newSectionEmoji}
                    onChange={(e) => setNewSectionEmoji(e.target.value)}
                    aria-label="Emoji sezione"
                    className="rounded-full border border-[var(--smemo-border)] bg-white/65 px-2.5 py-2 text-xs dark:bg-white/[0.06]"
                  >
                    {CUSTOM_EMOJIS.map((em) => (
                      <option key={em} value={em}>
                        {em}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1">
                    {CUSTOM_SECTION_COLORS.slice(0, 4).map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setNewSectionColor(hex)}
                        aria-label={`Colore ${hex}`}
                        className={cn(
                          'h-5 w-5 rounded-full border border-black/20',
                          newSectionColor === hex && 'ring-2 ring-[#111111] dark:ring-white'
                        )}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateCustomSection}
                    className="smemo-pop-btn inline-flex items-center gap-1 bg-[#FEC502] px-3.5 py-2 text-xs font-bold uppercase text-[#111111]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Crea
                  </button>
                </div>

                {customSections.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {customSections.map((cs) => (
                      <span
                        key={cs.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--smemo-border)] bg-white/70 px-3 py-1 text-xs font-semibold dark:bg-white/[0.08]"
                      >
                        <span>{cs.emoji}</span>
                        <span>{cs.title}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomSection(cs.id)}
                          aria-label={`Elimina ${cs.title}`}
                          className="ml-0.5 text-[var(--smemo-text-muted)] hover:text-[#DA2222]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--smemo-border-subtle)] bg-black/[0.02] px-6 py-4 dark:bg-white/[0.02]">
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
            className="smemo-pop-btn inline-flex items-center gap-2 bg-[#FEC502] px-5 py-2.5 text-xs font-bold uppercase text-[#111111] disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {isFirstRun ? 'Inizia con SMEMO' : 'Salva Personalizzazione'}
          </button>
        </div>
      </form>
    </div>
  );
};
