import { describe, expect, it } from 'vitest';
import {
  BRANDED_CONTENT_SLOTS,
  getActiveBrandedSlots,
  type BrandedContentSlot,
} from './brandedContent';

describe('brandedContent slots', () => {
  it('include i 4 slot ufficiali richiesti ordinati per priorità', () => {
    const slots = getActiveBrandedSlots('dashboard', '2026-12-19');
    expect(slots).toHaveLength(4);
    expect(slots.map((s) => s.title)).toEqual([
      'Smemo Next',
      'Smemo x Octopus',
      'Zaini e Astucci',
      'Accessori',
    ]);
    expect(slots.map((s) => s.url)).toEqual([
      'https://smemoranda.it/smemo-next-2027/',
      'https://smemoranda.it/smemo-octopus-2027/',
      'https://smemoranda.it/zaini-astucci-stile-ogni-giorno/',
      'https://smemoranda.it/accessori-smemo/',
    ]);
    for (const slot of slots) {
      expect(slot.coverImageUrl).toMatch(/^\.\/branded\/.+\.(jpg|jpeg|png|webp)$/);
    }
  });

  it('filtra correttamente slot inattivi, fuori data o destinati ad altri placement', () => {
    const sample: BrandedContentSlot[] = [
      ...BRANDED_CONTENT_SLOTS.slice(0, 1),
      {
        id: 'inactive',
        badge: 'Sponsor',
        sponsorName: 'Partner',
        title: 'Disattivato',
        subtitle: '',
        ctaLabel: 'Apri',
        url: 'https://smemoranda.it/',
        accentColor: '#FEC502',
        accentTextColor: '#111111',
        iconKey: 'next',
        placements: ['dashboard'],
        active: false,
        priority: 0,
      },
      {
        id: 'expired',
        badge: 'Contest',
        sponsorName: 'Partner',
        title: 'Scaduto',
        subtitle: '',
        ctaLabel: 'Apri',
        url: 'https://smemoranda.it/',
        accentColor: '#E75792',
        accentTextColor: '#FFFFFF',
        iconKey: 'collab',
        placements: ['dashboard'],
        active: true,
        priority: 0,
        startsAt: '2026-01-01',
        endsAt: '2026-06-01',
      },
      {
        id: 'shop-only',
        badge: 'Promo',
        sponsorName: 'Partner',
        title: 'Solo Shop',
        subtitle: '',
        ctaLabel: 'Apri',
        url: 'https://smemoranda.it/',
        accentColor: '#23B5D7',
        accentTextColor: '#111111',
        iconKey: 'accessories',
        placements: ['shop'],
        active: true,
        priority: 0,
      },
    ];

    expect(getActiveBrandedSlots('dashboard', '2026-12-19', sample).map((s) => s.id)).toEqual([
      'smemo-next-2027',
    ]);
    expect(getActiveBrandedSlots('shop', '2026-12-19', sample).map((s) => s.id)).toEqual([
      'shop-only',
      'smemo-next-2027',
    ]);
  });
});
