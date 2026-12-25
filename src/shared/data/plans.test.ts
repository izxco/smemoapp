import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HOME_ORDER,
  hasFeature,
  moveHomeWidget,
  parseFontPreset,
  parseHomeLayout,
  parsePlanTier,
  toggleHomeWidgetVisibility,
} from './plans';

describe('plans & feature flags', () => {
  it('blocca le 4 feature Pro nel piano base e le sblocca nel piano pro', () => {
    expect(parsePlanTier('pro')).toBe('pro');
    expect(parsePlanTier('altro')).toBe('base');
    expect(parsePlanTier(undefined)).toBe('base');

    for (const key of [
      'hide_branded_content',
      'custom_fonts',
      'custom_home_layout',
      'custom_sections',
    ] as const) {
      expect(hasFeature('base', key)).toBe(false);
      expect(hasFeature('pro', key)).toBe(true);
    }
  });

  it('fa fallback al font default in piano base anche se salvato un font Pro', () => {
    expect(parseFontPreset('editorial', 'base')).toBe('smemo-digital');
    expect(parseFontPreset('editorial', 'pro')).toBe('editorial');
    expect(parseFontPreset('sconosciuto', 'pro')).toBe('smemo-digital');
  });

  it('parsa, riordina e nasconde correttamente i widget della Home', () => {
    const parsed = parseHomeLayout(
      JSON.stringify({ order: ['postit', 'hero', 'invalido'], hidden: ['branded'] })
    );
    expect(parsed.order[0]).toBe('postit');
    expect(parsed.order[1]).toBe('hero');
    expect(parsed.order).toHaveLength(DEFAULT_HOME_ORDER.length);
    expect(parsed.hidden).toEqual(['branded']);

    const moved = moveHomeWidget(['hero', 'kpis', 'postit'], 'postit', 'up');
    expect(moved).toEqual(['hero', 'postit', 'kpis']);

    expect(toggleHomeWidgetVisibility([], 'branded')).toEqual(['branded']);
    expect(toggleHomeWidgetVisibility(['branded'], 'branded')).toEqual([]);
  });
});
