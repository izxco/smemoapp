/**
 * Sistema Piani & Feature Flags SMEMO (v1 locale, pronto per store/abbonamenti futuri).
 * Strategia:
 * - Piano BASE (Gratis): tutte le funzioni produttività/core sbloccate.
 * - Piano PRO: esperienza Ad-Free (nascondi spazi Branded) + Alta Personalizzazione
 *   (font custom, riordino/visibilità widget Home, creazione nuove sezioni personalizzate).
 */

export type PlanTier = 'base' | 'pro';

export type FeatureFlagKey =
  | 'hide_branded_content'
  | 'custom_fonts'
  | 'custom_home_layout'
  | 'custom_sections';

export interface FeatureMeta {
  key: FeatureFlagKey;
  title: string;
  description: string;
  proOnly: boolean;
}

export const PLAN_FEATURES: FeatureMeta[] = [
  {
    key: 'hide_branded_content',
    title: 'Zero spazi Branded / Sponsor',
    description: 'Nascondi le card promozionali da Diario, Archivio e Shop Vetrina per un’esperienza pulita.',
    proOnly: true,
  },
  {
    key: 'custom_fonts',
    title: 'Font personalizzabili',
    description: 'Scegli tra 5 coppie tipografiche per adattare l’identità del tuo diario digitale.',
    proOnly: true,
  },
  {
    key: 'custom_home_layout',
    title: 'Home personalizzabile',
    description: 'Mostra, nascondi e riordina liberamente i widget della tua pagina Diario.',
    proOnly: true,
  },
  {
    key: 'custom_sections',
    title: 'Sezioni personalizzate',
    description: 'Crea nuove pagine su misura nel menu (es. Viaggi, Libri, Workout, Idee).',
    proOnly: true,
  },
];

export type HomeWidgetId =
  | 'hero'
  | 'kpis'
  | 'carousel'
  | 'postit'
  | 'recentNotes'
  | 'upcomingAgenda'
  | 'branded';

export interface HomeWidgetMeta {
  id: HomeWidgetId;
  label: string;
  description: string;
}

export const HOME_WIDGETS: HomeWidgetMeta[] = [
  { id: 'hero', label: 'Benvenuto', description: 'Titolo, data e azioni rapide' },
  { id: 'kpis', label: 'Statistiche rapide', description: 'Media, CFU/voti o contatori del profilo' },
  { id: 'carousel', label: 'Carosello moduli', description: 'Scorciatoie agli strumenti attivi' },
  { id: 'postit', label: 'Scrivi! · Post-it', description: 'Promemoria rapidi sulla pagina di oggi' },
  { id: 'recentNotes', label: 'Note recenti', description: 'Ultime pagine salvate in Smemo Note' },
  { id: 'upcomingAgenda', label: 'In Agenda', description: 'Prossimi impegni dal calendario' },
  { id: 'branded', label: 'Collezioni & Partner', description: 'Spazio Branded / smemoranda.it' },
];

export const DEFAULT_HOME_ORDER: HomeWidgetId[] = HOME_WIDGETS.map((w) => w.id);

export interface HomeLayoutConfig {
  order: HomeWidgetId[];
  hidden: HomeWidgetId[];
}

export const DEFAULT_HOME_LAYOUT: HomeLayoutConfig = {
  order: [...DEFAULT_HOME_ORDER],
  hidden: [],
};

export type FontPresetId =
  | 'smemo-digital'
  | 'minimal-soft'
  | 'mono-tech'
  | 'editorial'
  | 'handwritten';

export interface FontPresetMeta {
  id: FontPresetId;
  label: string;
  subtitle: string;
  sample: string;
  proOnly: boolean;
}

export const FONT_PRESETS: FontPresetMeta[] = [
  {
    id: 'smemo-digital',
    label: 'Digital Geometric',
    subtitle: 'Space Grotesk + Poppins',
    sample: 'Aa 27',
    proOnly: false,
  },
  {
    id: 'minimal-soft',
    label: 'Minimal Soft',
    subtitle: 'Plus Jakarta Sans',
    sample: 'Aa 27',
    proOnly: true,
  },
  {
    id: 'mono-tech',
    label: 'Tech Mono',
    subtitle: 'DM Mono + Space Grotesk',
    sample: 'Aa 27',
    proOnly: true,
  },
  {
    id: 'editorial',
    label: 'Editoriale',
    subtitle: 'Playfair Display + Poppins',
    sample: 'Aa 27',
    proOnly: true,
  },
  {
    id: 'handwritten',
    label: 'Handwritten Pop',
    subtitle: 'Patrick Hand + Poppins',
    sample: 'Aa 27',
    proOnly: true,
  },
];

export const CUSTOM_SECTION_COLORS = [
  '#FEC502',
  '#23B5D7',
  '#E75792',
  '#111111',
  '#22C55E',
  '#8B5CF6',
];

export function parsePlanTier(raw?: string | null): PlanTier {
  return raw === 'pro' ? 'pro' : 'base';
}

export function hasFeature(plan: PlanTier, feature: FeatureFlagKey): boolean {
  const meta = PLAN_FEATURES.find((f) => f.key === feature);
  if (!meta) return false;
  if (!meta.proOnly) return true;
  return plan === 'pro';
}

export function parseFontPreset(raw?: string | null, plan: PlanTier = 'pro'): FontPresetId {
  const found = FONT_PRESETS.find((f) => f.id === raw);
  if (!found) return 'smemo-digital';
  if (found.proOnly && plan !== 'pro') return 'smemo-digital';
  return found.id;
}

export function parseHomeLayout(raw?: string | null): HomeLayoutConfig {
  if (!raw) return { order: [...DEFAULT_HOME_ORDER], hidden: [] };
  try {
    const parsed = JSON.parse(raw) as Partial<HomeLayoutConfig>;
    const validIds = new Set<HomeWidgetId>(DEFAULT_HOME_ORDER);
    const seen = new Set<HomeWidgetId>();
    const order: HomeWidgetId[] = [];
    if (Array.isArray(parsed.order)) {
      for (const id of parsed.order) {
        if (validIds.has(id) && !seen.has(id)) {
          order.push(id);
          seen.add(id);
        }
      }
    }
    for (const id of DEFAULT_HOME_ORDER) {
      if (!seen.has(id)) order.push(id);
    }
    const hidden = Array.isArray(parsed.hidden)
      ? Array.from(new Set(parsed.hidden.filter((id): id is HomeWidgetId => validIds.has(id))))
      : [];
    return { order, hidden };
  } catch {
    return { order: [...DEFAULT_HOME_ORDER], hidden: [] };
  }
}

export function moveHomeWidget(
  order: HomeWidgetId[],
  id: HomeWidgetId,
  direction: 'up' | 'down'
): HomeWidgetId[] {
  const idx = order.indexOf(id);
  if (idx === -1) return order;
  const target = direction === 'up' ? idx - 1 : idx + 1;
  if (target < 0 || target >= order.length) return order;
  const next = [...order];
  const [item] = next.splice(idx, 1);
  next.splice(target, 0, item);
  return next;
}

export function toggleHomeWidgetVisibility(
  hidden: HomeWidgetId[],
  id: HomeWidgetId
): HomeWidgetId[] {
  return hidden.includes(id) ? hidden.filter((w) => w !== id) : [...hidden, id];
}
