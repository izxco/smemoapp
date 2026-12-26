import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronDown,
  Crown,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { cn, uid } from '@/shared/lib/utils';
import { createCustomSection, deleteCustomSection } from '@/core/domain/workspaceService';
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

type OnboardingStep = 1 | 2 | 3;

const CUSTOM_EMOJIS = ['✈️', '📚', '🏋️', '💸', '🎯', '🎧', '🍳', '🌿'];

const STEP_META: Record<
  OnboardingStep,
  { num: string; titleTop: string; titleMuted: string; ctaLabel: string }
> = {
  1: {
    num: '01',
    titleTop: 'Come vuoi usare',
    titleMuted: 'la tua SMEMO?',
    ctaLabel: 'Avanti: scegli i moduli',
  },
  2: {
    num: '02',
    titleTop: 'Quali strumenti',
    titleMuted: 'vuoi tenere attivi?',
    ctaLabel: 'Avanti: nome e tema',
  },
  3: {
    num: '03',
    titleTop: 'Personalizza nome',
    titleMuted: 'e tema del diario',
    ctaLabel: 'Inizia con SMEMO',
  },
};

/**
 * Sfondo editoriale scuro ad alto contrasto per la card profilo selezionata
 * (ispirato allo stile minimal del riferimento, 100% locale/offline).
 */
const PROFILE_SELECTED_SURFACE: Record<
  ProfilePresetId,
  { background: string; glow: string; badge: string }
> = {
  personale: {
    background:
      'linear-gradient(125deg, #1E1915 0%, #3A2A20 52%, #6E4935 100%)',
    glow: 'radial-gradient(circle at 82% 35%, rgba(254, 197, 2, 0.28), transparent 58%)',
    badge: 'Diario',
  },
  studente: {
    background:
      'linear-gradient(125deg, #16181D 0%, #262E3D 54%, #3B4963 100%)',
    glow: 'radial-gradient(circle at 84% 38%, rgba(254, 197, 2, 0.34), transparent 56%)',
    badge: 'Studio',
  },
  lavoro: {
    background:
      'linear-gradient(125deg, #111827 0%, #17243D 54%, #1E3A5F 100%)',
    glow: 'radial-gradient(circle at 82% 35%, rgba(35, 181, 215, 0.32), transparent 56%)',
    badge: 'Focus',
  },
};

const RadioCircle: React.FC<{ selected: boolean; onDark?: boolean }> = ({
  selected,
  onDark = false,
}) => (
  <span
    aria-hidden="true"
    className={cn(
      'flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border transition-all duration-200',
      selected
        ? onDark
          ? 'border-white/75 bg-white/10'
          : 'border-[var(--smemo-ink)] bg-[var(--smemo-ink)]'
        : onDark
          ? 'border-white/40 bg-transparent'
          : 'border-[var(--smemo-border-strong)] bg-transparent'
    )}
  >
    {selected && (
      <span
        className={cn(
          'h-[8px] w-[8px] rounded-full transition-transform duration-200',
          onDark ? 'bg-white' : 'bg-[var(--smemo-bg)]'
        )}
      />
    )}
  </span>
);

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
  const [step, setStep] = useState<OnboardingStep>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [profileId, setProfileId] = useState<ProfilePresetId>(initialProfileId);
  const [studentLevel, setStudentLevel] = useState<StudentLevel>(initialStudentLevel);
  const [userName, setUserName] = useState(initialUserName);
  const [theme, setTheme] = useState<SmemoThemeId>(initialTheme);
  const [sections, setSections] = useState<SectionId[]>(initialSections);
  const [hideBranded, setHideBranded] = useState(initialHideBranded);
  const [fontPreset, setFontPreset] = useState<FontPresetId>(initialFontPreset);
  const [homeLayout, setHomeLayout] = useState<HomeLayoutConfig>(initialHomeLayout);
  const [showProOptions, setShowProOptions] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionEmoji, setNewSectionEmoji] = useState('✈️');
  const [newSectionColor, setNewSectionColor] = useState(CUSTOM_SECTION_COLORS[0]);

  if (!open) return null;

  const isPro = plan === 'pro';
  const currentMeta = STEP_META[step];

  const goToStep = (next: OnboardingStep) => {
    if (next === step) return;
    playSmemoSound('pop');
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };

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
    playSmemoSound('pop');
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
    await createCustomSection({
      id: uid('cs'),
      title,
      emoji: newSectionEmoji,
      accentColor: newSectionColor,
      notesText: '',
      checklistJson: '[]',
      order: customSections.length,
    });
    playSmemoSound('success');
    setNewSectionTitle('');
  };

  const handleDeleteCustomSection = async (id: string) => {
    playSmemoSound('pop');
    await deleteCustomSection(id);
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const preset = PROFILE_PRESETS.find((p) => p.id === profileId) ?? PROFILE_PRESETS[0];
      playSmemoSound('success');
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

  const handlePrimaryAction = async () => {
    if (step < 3) {
      goToStep((step + 1) as OnboardingStep);
      return;
    }
    await handleSave();
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handlePrimaryAction();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/35 p-0 backdrop-blur-md sm:p-6"
      onClick={!isFirstRun ? onClose : undefined}
    >
      <form
        onSubmit={handleFormSubmit}
        onClick={(e) => e.stopPropagation()}
        className="smemo-grid-bg relative flex h-[100dvh] w-full flex-col overflow-hidden text-[var(--smemo-text)] sm:h-[760px] sm:max-h-[92dvh] sm:w-[440px] sm:rounded-[36px] sm:border sm:border-[var(--smemo-glass-border)] sm:shadow-[0_24px_70px_rgba(0,0,0,0.22)]"
      >
        {/* Top bar: Stepper minimal stile `01 ─── 02 03` */}
        <header className="relative z-10 flex shrink-0 items-center justify-between px-6 pt-7 pb-3 sm:pt-8">
          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => goToStep((step - 1) as OnboardingStep)}
                aria-label="Torna allo step precedente"
                className="mr-1 -ml-1.5 flex h-7 w-7 items-center justify-center rounded-full text-[var(--smemo-text-muted)] transition hover:bg-black/[0.06] hover:text-[var(--smemo-text)] dark:hover:bg-white/[0.1]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}

            <nav aria-label="Avanzamento configurazione" className="flex items-center gap-2.5">
              {([1, 2, 3] as OnboardingStep[]).map((num) => {
                const isActive = step === num;
                const isCompleted = num < step;
                const canJump = !isFirstRun || num <= step;
                return (
                  <React.Fragment key={num}>
                    <button
                      type="button"
                      disabled={!canJump}
                      onClick={() => canJump && goToStep(num)}
                      className={cn(
                        'tabular-nums text-[12px] tracking-[0.04em] transition-colors',
                        isActive
                          ? 'font-semibold text-[var(--smemo-text)]'
                          : isCompleted
                            ? 'font-medium text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]'
                            : 'font-normal text-[var(--smemo-text)]/30',
                        !canJump && 'cursor-default'
                      )}
                    >
                      {STEP_META[num].num}
                    </button>
                    {isActive && (
                      <motion.span
                        layoutId="smemo-onboarding-line"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="h-[1.5px] w-7 rounded-full bg-[var(--smemo-ink)]"
                        aria-hidden="true"
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          {!isFirstRun && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Chiudi personalizzazione"
              className="smemo-glass-card flex h-8 w-8 items-center justify-center rounded-full text-[var(--smemo-text-muted)] transition hover:text-[var(--smemo-text)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </header>

        {/* Area centrale scorrevole con transizione tra gli step */}
        <div className="relative z-10 flex-1 overflow-y-auto px-6 pt-3 pb-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: direction * 22 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -22 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col"
            >
              {/* Headline editoriale a doppio tono (con vero logo SMEMO nello step 01) */}
              <h2 className="mb-7 text-[30px] leading-[1.14] font-medium tracking-[-0.025em] sm:text-[32px]">
                <span className="block text-[var(--smemo-text)]">{currentMeta.titleTop}</span>
                {step === 1 ? (
                  <span className="mt-1 inline-flex flex-wrap items-center gap-2 text-[var(--smemo-text)]/45">
                    <span>la tua</span>
                    <SmemoWordmark
                      variant="black"
                      size="sm"
                      className="inline-flex translate-y-[1px] opacity-65 dark:brightness-0 dark:invert"
                    />
                    <span>?</span>
                  </span>
                ) : (
                  <span className="block text-[var(--smemo-text)]/45">{currentMeta.titleMuted}</span>
                )}
              </h2>

              {/* STEP 01 — Macro-Profilo */}
              {step === 1 && (
                <div className="space-y-3.5">
                  {PROFILE_PRESETS.map((preset) => {
                    const selected = profileId === preset.id;
                    const surface = PROFILE_SELECTED_SURFACE[preset.id];
                    return (
                      <div key={preset.id} className="space-y-2.5">
                        <button
                          type="button"
                          onClick={() => handleSelectProfile(preset.id)}
                          aria-pressed={selected}
                          className={cn(
                            'group relative flex min-h-[126px] w-full flex-col justify-between overflow-hidden rounded-[26px] p-5 text-left transition-all duration-200',
                            selected
                              ? 'smemo-glass-dark border border-white/15 shadow-[0_14px_32px_rgba(17,17,17,0.22)]'
                              : 'smemo-glass-card smemo-spring-card'
                          )}
                          style={selected ? { background: surface.background } : undefined}
                        >
                          {/* Texture editoriale visibile sulla card selezionata */}
                          {selected && (
                            <>
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0"
                                style={{ backgroundImage: surface.glow }}
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 opacity-[0.12]"
                                style={{
                                  backgroundImage:
                                    'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
                                  backgroundSize: '20px 20px',
                                }}
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute right-5 bottom-4 text-[44px] leading-none opacity-25 grayscale contrast-125 select-none"
                              >
                                {preset.emoji}
                              </span>
                            </>
                          )}

                          <div className="relative z-10 flex w-full items-center justify-between">
                            <RadioCircle selected={selected} onDark={selected} />
                            {selected ? (
                              <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-sm">
                                {surface.badge}
                              </span>
                            ) : (
                              <span className="text-[18px] opacity-80">{preset.emoji}</span>
                            )}
                          </div>

                          <div className="relative z-10 mt-5 pr-8">
                            <div
                              className={cn(
                                'text-[17px] font-semibold tracking-[-0.01em]',
                                selected ? 'text-white' : 'text-[var(--smemo-text)]'
                              )}
                            >
                              {preset.label}
                            </div>
                            <p
                              className={cn(
                                'mt-1 text-[13px] leading-[1.4]',
                                selected ? 'text-white/75' : 'text-[var(--smemo-text-muted)]'
                              )}
                            >
                              {preset.description}
                            </p>
                          </div>
                        </button>

                        {/* Sotto-selettore percorso di studio (solo per Studente selezionato) */}
                        <AnimatePresence initial={false}>
                          {selected && preset.id === 'studente' && (
                            <motion.div
                              initial={{ opacity: 0, height: 0, y: -4 }}
                              animate={{ opacity: 1, height: 'auto', y: 0 }}
                              exit={{ opacity: 0, height: 0, y: -4 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <div className="smemo-glass-card grid grid-cols-2 gap-1.5 rounded-[20px] p-1.5">
                                {(
                                  [
                                    ['superiori', 'Superiori · 1–10'],
                                    ['universita', 'Università · 18–30'],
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
                                      'rounded-[14px] px-3 py-2.5 text-[12px] font-semibold transition',
                                      studentLevel === lvl
                                        ? 'bg-[#111111] text-white dark:bg-[#FEC502] dark:text-[#111111]'
                                        : 'text-[var(--smemo-text-muted)] hover:bg-black/[0.04] hover:text-[var(--smemo-text)] dark:hover:bg-white/[0.08]'
                                    )}
                                  >
                                    {label}
                                  </button>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* STEP 02 — Moduli attivi */}
              {step === 2 && (
                <div className="space-y-3">
                  <p className="mb-2 text-[13px] leading-snug text-[var(--smemo-text-muted)]">
                    Tutti i moduli sono inclusi nel piano Base. Potrai attivarli o nasconderli in qualsiasi momento senza perdere dati.
                  </p>

                  <div className="space-y-2.5">
                    {NAV_ITEMS.map((item) => {
                      const active = sections.includes(item.id);
                      const locked = item.id === 'oggi';
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={locked}
                          onClick={() => toggleSection(item.id)}
                          aria-pressed={active}
                          className={cn(
                            'flex w-full items-center gap-3.5 rounded-[22px] px-4 py-3.5 text-left transition-all duration-200',
                            active
                              ? 'smemo-glass-dark text-white'
                              : 'smemo-glass-card text-[var(--smemo-text)]',
                            locked && 'cursor-default opacity-90'
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              'flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border transition',
                              active
                                ? 'border-white/75 bg-white text-[#111111]'
                                : 'border-[var(--smemo-border-strong)] bg-transparent'
                            )}
                          >
                            {active && <Check className="h-3.5 w-3.5 stroke-[2.6]" />}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[15px] font-semibold leading-tight">
                                {item.shortLabel}
                              </span>
                              {locked && (
                                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/85">
                                  Sempre attiva
                                </span>
                              )}
                            </div>
                            <div
                              className={cn(
                                'mt-0.5 truncate text-[12px]',
                                active ? 'text-white/65' : 'text-[var(--smemo-text-muted)]'
                              )}
                            >
                              {item.tagline}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 03 — Nome & Tema */}
              {step === 3 && (
                <div className="space-y-6">
                  {/* Nome diario */}
                  <div className="smemo-glass-card rounded-[24px] p-4">
                    <label
                      htmlFor="smemo-onboarding-name"
                      className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--smemo-text-muted)]"
                    >
                      Il tuo nome o titolo diario
                    </label>
                    <input
                      id="smemo-onboarding-name"
                      type="text"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      placeholder="Es. Marco, Diario 2027, 5ª B..."
                      className="mt-2 w-full bg-transparent text-[18px] font-medium text-[var(--smemo-text)] placeholder:text-[var(--smemo-text-muted)]/55 outline-none"
                    />
                  </div>

                  {/* 4 Temi */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--smemo-text-muted)]">
                      <span>Tema</span>
                      <SmemoWordmark
                        variant="black"
                        size="sm"
                        className="h-3.5 opacity-60 [&_img]:h-3.5 dark:brightness-0 dark:invert"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {SMEMO_THEMES.map((t) => {
                        const selected = theme === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              playSmemoSound('pop');
                              setTheme(t.id);
                            }}
                            aria-pressed={selected}
                            className={cn(
                              'flex flex-col items-start justify-between rounded-[24px] p-4 text-left transition-all duration-200',
                              selected
                                ? 'smemo-glass-dark text-white'
                                : 'smemo-glass-card smemo-spring-card text-[var(--smemo-text)]'
                            )}
                          >
                            <div className="flex w-full items-center justify-between">
                              <RadioCircle selected={selected} onDark={selected} />
                              <span
                                className="flex h-6 w-6 items-center justify-center rounded-full border border-black/15 shadow-xs"
                                style={{ backgroundColor: t.swatchBg }}
                              >
                                <span
                                  className="h-2.5 w-2.5 rounded-full border border-black/15"
                                  style={{ backgroundColor: t.swatchAccent }}
                                />
                              </span>
                            </div>
                            <span className="mt-4 text-[15px] font-semibold">
                              {t.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Opzioni Pro & Ad-Free (solo quando si modifica dalle impostazioni) */}
                  {!isFirstRun && (
                    <div className="smemo-glass-card overflow-hidden rounded-[24px]">
                      <button
                        type="button"
                        onClick={() => setShowProOptions((v) => !v)}
                        className="flex w-full items-center justify-between px-4 py-3.5 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <Crown className="h-4 w-4 text-[#E75792]" />
                          <span className="text-[14px] font-semibold text-[var(--smemo-text)]">
                            Personalizzazione Pro & Ad-Free
                          </span>
                        </div>
                        <ChevronDown
                          className={cn(
                            'h-4 w-4 text-[var(--smemo-text-muted)] transition-transform',
                            showProOptions && 'rotate-180'
                          )}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {showProOptions && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden"
                          >
                            <div className="space-y-4 border-t border-[var(--smemo-border-subtle)] px-4 pt-4 pb-5">
                              {/* Switch anteprima Base / Pro */}
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[12px] font-semibold text-[var(--smemo-text-muted)]">
                                  Piano anteprima
                                </span>
                                <div className="inline-flex rounded-full border border-[var(--smemo-border-subtle)] bg-black/[0.04] p-1 dark:bg-white/[0.08]">
                                  {(['base', 'pro'] as const).map((tier) => (
                                    <button
                                      key={tier}
                                      type="button"
                                      onClick={() => {
                                        playSmemoSound('pop');
                                        onChangePlan(tier);
                                      }}
                                      className={cn(
                                        'rounded-full px-3 py-1 text-[11px] font-semibold uppercase transition',
                                        plan === tier
                                          ? 'bg-[#111111] text-white dark:bg-[#FEC502] dark:text-[#111111]'
                                          : 'text-[var(--smemo-text-muted)]'
                                      )}
                                    >
                                      {tier === 'pro' ? 'Pro' : 'Base'}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Ad-Free Toggle */}
                              <div className="flex items-center justify-between gap-3 rounded-2xl bg-black/[0.04] px-3.5 py-3 dark:bg-white/[0.06]">
                                <div>
                                  <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                                    <span>Nascondi spazi Branded</span>
                                    {!isPro && (
                                      <span className="rounded-full bg-[#FEC502] px-1.5 py-0.5 text-[9px] font-black uppercase text-[#111111]">
                                        PRO
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-[var(--smemo-text-muted)]">
                                    Rimuove le card sponsor da Diario e Archivio.
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={handleToggleAdFree}
                                  aria-pressed={isPro && hideBranded}
                                  className={cn(
                                    'relative h-6 w-11 shrink-0 rounded-full transition-colors',
                                    isPro && hideBranded
                                      ? 'bg-[#111111] dark:bg-[#FEC502]'
                                      : 'bg-black/15 dark:bg-white/20'
                                  )}
                                >
                                  <span
                                    className={cn(
                                      'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all',
                                      isPro && hideBranded ? 'left-[22px]' : 'left-0.5'
                                    )}
                                  />
                                </button>
                              </div>

                              {/* Scelta Font */}
                              <div className="space-y-2">
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--smemo-text-muted)]">
                                  <span>Font interfaccia</span>
                                  {!isPro && (
                                    <span className="rounded-full bg-[#FEC502] px-1.5 py-0.5 text-[9px] font-black text-[#111111]">
                                      PRO
                                    </span>
                                  )}
                                </div>
                                <div className="grid grid-cols-2 gap-1.5">
                                  {FONT_PRESETS.map((fp) => {
                                    const selected =
                                      (isPro ? fontPreset : 'smemo-digital') === fp.id;
                                    const locked = fp.proOnly && !isPro;
                                    return (
                                      <button
                                        key={fp.id}
                                        type="button"
                                        onClick={() => handleSelectFont(fp.id, fp.proOnly)}
                                        className={cn(
                                          'flex flex-col items-start rounded-2xl px-3 py-2 text-left transition',
                                          selected
                                            ? 'bg-[#111111] text-white dark:bg-[#FEC502] dark:text-[#111111]'
                                            : 'bg-black/[0.04] text-[var(--smemo-text)] hover:bg-black/[0.08] dark:bg-white/[0.06] dark:hover:bg-white/[0.12]',
                                          locked && 'opacity-70'
                                        )}
                                      >
                                        <span className="text-[12px] font-semibold">{fp.label}</span>
                                        <span className="text-[10px] opacity-65">{fp.subtitle}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Ordine widget Home */}
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--smemo-text-muted)]">
                                  <span>Widget Home</span>
                                  {!isPro && (
                                    <span className="rounded-full bg-[#FEC502] px-1.5 py-0.5 text-[9px] font-black text-[#111111]">
                                      PRO
                                    </span>
                                  )}
                                </div>
                                {homeLayout.order.map((widgetId, idx) => {
                                  const meta = HOME_WIDGETS.find((w) => w.id === widgetId);
                                  if (!meta) return null;
                                  const isHidden = homeLayout.hidden.includes(widgetId);
                                  return (
                                    <div
                                      key={widgetId}
                                      className="flex items-center justify-between gap-2 rounded-2xl bg-black/[0.04] px-3 py-2 dark:bg-white/[0.06]"
                                    >
                                      <span
                                        className={cn(
                                          'truncate text-[12px] font-semibold',
                                          isHidden && 'line-through opacity-45'
                                        )}
                                      >
                                        {meta.label}
                                      </span>
                                      <div className="flex shrink-0 items-center gap-1">
                                        <button
                                          type="button"
                                          disabled={idx === 0}
                                          onClick={() => handleMoveWidget(widgetId, 'up')}
                                          aria-label={`Sposta ${meta.label} su`}
                                          className="rounded-full p-1 text-[var(--smemo-text-muted)] hover:bg-black/[0.06] disabled:opacity-25 dark:hover:bg-white/[0.1]"
                                        >
                                          <ArrowUp className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={idx === homeLayout.order.length - 1}
                                          onClick={() => handleMoveWidget(widgetId, 'down')}
                                          aria-label={`Sposta ${meta.label} giù`}
                                          className="rounded-full p-1 text-[var(--smemo-text-muted)] hover:bg-black/[0.06] disabled:opacity-25 dark:hover:bg-white/[0.1]"
                                        >
                                          <ArrowDown className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleToggleWidget(widgetId)}
                                          aria-label={isHidden ? `Mostra ${meta.label}` : `Nascondi ${meta.label}`}
                                          className="rounded-full p-1 text-[var(--smemo-text-muted)] hover:bg-black/[0.06] dark:hover:bg-white/[0.1]"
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

                              {/* Sezioni personalizzate */}
                              <div className="space-y-2">
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--smemo-text-muted)]">
                                  <span>Sezioni personalizzate</span>
                                  {!isPro && (
                                    <span className="rounded-full bg-[#FEC502] px-1.5 py-0.5 text-[9px] font-black text-[#111111]">
                                      PRO
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={newSectionTitle}
                                    onChange={(e) => setNewSectionTitle(e.target.value)}
                                    placeholder="Es. Viaggi, Libri..."
                                    className="min-w-0 flex-1 rounded-full bg-black/[0.04] px-3 py-2 text-[12px] outline-none dark:bg-white/[0.08]"
                                  />
                                  <select
                                    value={newSectionEmoji}
                                    onChange={(e) => setNewSectionEmoji(e.target.value)}
                                    aria-label="Emoji sezione"
                                    className="rounded-full bg-black/[0.04] px-2 py-2 text-[12px] dark:bg-white/[0.08]"
                                  >
                                    {CUSTOM_EMOJIS.map((em) => (
                                      <option key={em} value={em}>
                                        {em}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={handleCreateCustomSection}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white dark:bg-[#FEC502] dark:text-[#111111]"
                                    aria-label="Crea sezione"
                                  >
                                    <Plus className="h-4 w-4" />
                                  </button>
                                </div>
                                <div className="flex items-center gap-1.5 px-1">
                                  {CUSTOM_SECTION_COLORS.slice(0, 4).map((hex) => (
                                    <button
                                      key={hex}
                                      type="button"
                                      onClick={() => setNewSectionColor(hex)}
                                      aria-label={`Colore ${hex}`}
                                      className={cn(
                                        'h-4 w-4 rounded-full border border-black/15',
                                        newSectionColor === hex && 'ring-2 ring-[var(--smemo-ink)] ring-offset-1'
                                      )}
                                      style={{ backgroundColor: hex }}
                                    />
                                  ))}
                                </div>
                                {customSections.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5">
                                    {customSections.map((cs) => (
                                      <span
                                        key={cs.id}
                                        className="inline-flex items-center gap-1 rounded-full bg-black/[0.04] px-2.5 py-1 text-[11px] font-medium dark:bg-white/[0.08]"
                                      >
                                        <span>{cs.emoji}</span>
                                        <span>{cs.title}</span>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteCustomSection(cs.id)}
                                          aria-label={`Elimina ${cs.title}`}
                                          className="text-[var(--smemo-text-muted)] hover:text-[#DA2222]"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer fisso con pill CTA glass scura a tutta larghezza */}
        <footer className="relative z-10 shrink-0 px-6 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] backdrop-blur-[2px]">
          {step === 3 && (
            <div className="mb-3 flex items-center justify-center gap-2 text-[11px] font-medium text-[var(--smemo-text-muted)]">
              <span
                className="inline-flex h-2.5 w-3.5 shrink-0 overflow-hidden rounded-[2px] border border-black/10"
                aria-hidden="true"
              >
                <span className="flex-1 bg-[#009246]" />
                <span className="flex-1 bg-white" />
                <span className="flex-1 bg-[#CE2B37]" />
              </span>
              <span>100% Made in Italy · I tuoi dati restano tuoi</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="smemo-glass-dark flex h-[56px] w-full items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold text-white transition active:scale-[0.985] hover:bg-[#1E1E22] disabled:opacity-60"
          >
            {saving ? (
              'Salvataggio...'
            ) : step === 3 ? (
              isFirstRun ? (
                <>
                  <span>Inizia con</span>
                  <SmemoWordmark variant="white" size="sm" className="[&_img]:h-5" />
                </>
              ) : (
                'Salva personalizzazione'
              )
            ) : (
              currentMeta.ctaLabel
            )}
          </button>
        </footer>
      </form>
    </div>
  );
};
