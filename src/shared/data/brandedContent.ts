/**
 * Catalogo data-driven degli Slot Branded Content / Sponsor (call 16 dicembre — Clara [38:21]).
 * Progettato per ospitare sia le linee ufficiali Smemoranda sia future partnership/contest esterni
 * con attivazione per posizione, priorità e finestra temporale senza modificare i componenti UI.
 */

export type BrandedPlacement = 'dashboard' | 'archive' | 'shop';

export type BrandedIconKey = 'next' | 'accessories' | 'collab' | 'backpack';

export interface BrandedContentSlot {
  id: string;
  badge: string;
  sponsorName: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  url: string;
  accentColor: string;
  accentTextColor: string;
  iconKey: BrandedIconKey;
  coverImageUrl?: string;
  coverObjectPosition?: string;
  placements: BrandedPlacement[];
  active: boolean;
  priority: number;
  startsAt?: string; // YYYY-MM-DD opzionale
  endsAt?: string; // YYYY-MM-DD opzionale
}

export const BRANDED_CONTENT_SLOTS: BrandedContentSlot[] = [
  {
    id: 'smemo-next-2027',
    badge: 'Nuova linea',
    sponsorName: 'Smemoranda',
    title: 'Smemo Next',
    subtitle: 'La nuova collezione 2027 pensata per chi vuole andare oltre.',
    ctaLabel: 'Scopri',
    url: 'https://smemoranda.it/smemo-next-2027/',
    accentColor: '#23B5D7',
    accentTextColor: '#111111',
    iconKey: 'next',
    coverImageUrl: './branded/smemo-next.jpg',
    coverObjectPosition: 'object-top',
    placements: ['dashboard', 'archive', 'shop'],
    active: true,
    priority: 1,
  },
  {
    id: 'smemo-x-octopus-2027',
    badge: 'Collab',
    sponsorName: 'Smemoranda × Octopus',
    title: 'Smemo x Octopus',
    subtitle: 'Edizione speciale streetwear nata dalla collaborazione 2027.',
    ctaLabel: 'Esplora',
    url: 'https://smemoranda.it/smemo-octopus-2027/',
    accentColor: '#E75792',
    accentTextColor: '#FFFFFF',
    iconKey: 'collab',
    coverImageUrl: './branded/smemo-octopus.jpg',
    coverObjectPosition: 'object-center',
    placements: ['dashboard', 'archive', 'shop'],
    active: true,
    priority: 2,
  },
  {
    id: 'zaini-astucci-2027',
    badge: 'Collezione',
    sponsorName: 'Smemoranda',
    title: 'Zaini e Astucci',
    subtitle: 'Stile e organizzazione per ogni giorno, a scuola e in giro.',
    ctaLabel: 'Vedi linea',
    url: 'https://smemoranda.it/zaini-astucci-stile-ogni-giorno/',
    accentColor: '#FEC502',
    accentTextColor: '#111111',
    iconKey: 'backpack',
    coverImageUrl: './branded/zaini-astucci.png',
    coverObjectPosition: 'object-center',
    placements: ['dashboard', 'archive', 'shop'],
    active: true,
    priority: 3,
  },
  {
    id: 'accessori-smemo',
    badge: 'Accessori',
    sponsorName: 'Smemoranda',
    title: 'Accessori',
    subtitle: 'Cartoleria, gadget e dettagli originali firmati Smemo.',
    ctaLabel: 'Apri',
    url: 'https://smemoranda.it/accessori-smemo/',
    accentColor: '#111111',
    accentTextColor: '#FEC502',
    iconKey: 'accessories',
    coverImageUrl: './branded/accessori.jpg',
    coverObjectPosition: 'object-top',
    placements: ['dashboard', 'archive', 'shop'],
    active: true,
    priority: 4,
  },
];

export function getActiveBrandedSlots(
  placement: BrandedPlacement,
  nowIsoDate?: string,
  slots: BrandedContentSlot[] = BRANDED_CONTENT_SLOTS
): BrandedContentSlot[] {
  const refDate = nowIsoDate ?? new Date().toISOString().slice(0, 10);
  return slots
    .filter((slot) => {
      if (!slot.active) return false;
      if (!slot.placements.includes(placement)) return false;
      if (slot.startsAt && refDate < slot.startsAt) return false;
      if (slot.endsAt && refDate > slot.endsAt) return false;
      return true;
    })
    .sort((a, b) => a.priority - b.priority);
}
