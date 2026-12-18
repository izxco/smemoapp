export type VignetteIllustrationKey =
  | 'coffee'
  | 'alarm'
  | 'idea'
  | 'hourglass'
  | 'notebook'
  | 'pencil';

export interface SmemoVignette {
  id: string;
  title: string;
  caption: string;
  credit: string;
  illustrationKey: VignetteIllustrationKey;
  /** Campo opzionale pronto per inserire file immagine ufficiali (PNG/SVG) con licenza Smemoranda */
  imageUrl?: string;
}

/**
 * Catalogo data-driven delle vignette a piè di pagina.
 * Sostituibile o estendibile in futuro con gli asset editoriali ufficiali Smemoranda tramite `imageUrl`.
 */
export const SMEMO_VIGNETTES: SmemoVignette[] = [
  {
    id: 'v-coffee',
    title: 'Piano della mattina',
    caption: '«Prima il caffè, poi salvo il mondo. O almeno apro gli appunti.»',
    credit: 'Diario SMEMO · Striscia #01',
    illustrationKey: 'coffee',
  },
  {
    id: 'v-alarm',
    title: 'Cinque minuti ancora',
    caption: '«La sveglia delle 7:00 è solo un suggerimento filosofico per quella delle 7:35.»',
    credit: 'Diario SMEMO · Striscia #02',
    illustrationKey: 'alarm',
  },
  {
    id: 'v-idea',
    title: 'Genio notturno',
    caption: '«Le idee migliori arrivano alle 2:14 di notte: scrivile subito o domani spariscono.»',
    credit: 'Diario SMEMO · Striscia #03',
    illustrationKey: 'idea',
  },
  {
    id: 'v-hourglass',
    title: 'Procrastinazione scientifica',
    caption: '«Non sto rimandando: sto lasciando decantare l’urgenza finché non diventa ispirazione.»',
    credit: 'Diario SMEMO · Striscia #04',
    illustrationKey: 'hourglass',
  },
  {
    id: 'v-notebook',
    title: 'Pagina bianca',
    caption: '«Ogni grande progetto comincia da uno scarabocchio sul margine a quadretti.»',
    credit: 'Diario SMEMO · Striscia #05',
    illustrationKey: 'notebook',
  },
  {
    id: 'v-pencil',
    title: 'Appunti perfetti',
    caption: '«Scrivo bene solo la prima riga del quaderno. Dalla seconda in poi è arte astratta.»',
    credit: 'Diario SMEMO · Striscia #06',
    illustrationKey: 'pencil',
  },
];

export function getDailyVignetteIndex(date = new Date()): number {
  const daySeed =
    date.getFullYear() * 1000 + (date.getMonth() + 1) * 40 + date.getDate();
  return daySeed % SMEMO_VIGNETTES.length;
}
