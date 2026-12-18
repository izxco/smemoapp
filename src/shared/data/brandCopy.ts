export interface BrandQuote {
  headline: string;
  subline: string;
  official?: boolean;
}

/**
 * Frasi ufficiali approvate da branding/utile/copy/ + estensioni nello stesso tono irriverente.
 */
export const OFFICIAL_BRAND_QUOTES: BrandQuote[] = [
  {
    headline: 'PROCRASTINATORE SERIALE? TI AIUTIAMO NOI!',
    subline: 'Un passo alla volta: apri SMEMO prima di perderti nei social.',
    official: true,
  },
  {
    headline: 'APP-RENDI CON NOI!',
    subline: 'Fissa idee, concetti e obiettivi senza dimenticare ciò che conta.',
    official: true,
  },
  {
    headline: 'APP-UNTI PERFETTI',
    subline: 'Note chiare, ordinate e sempre disponibili offline su ogni dispositivo.',
    official: true,
  },
  {
    headline: 'NON SALTARE PIÙ NESSUNA SCADENZA (O QUASI)',
    subline: 'Calendario, bacheca e promemoria: zero scuse dell’ultimo minuto.',
    official: true,
  },
  {
    headline: 'TI MANCA IL TEMPO? TE LO CREIAMO NOI',
    subline: '25 minuti con Smemo Timer valgono più di 4 ore di distrazioni.',
    official: true,
  },
  {
    headline: 'E SE IL PROBLEMA FOSSI TU?',
    subline: 'Spoiler: no, ti serviva solo il diario digitale giusto.',
    official: true,
  },
];

export type SmemoThemeId = 'classic' | 'blu-smemo' | 'giallo-pop' | 'dark-punk';

export interface SmemoThemeOption {
  id: SmemoThemeId;
  label: string;
  description: string;
  swatchBg: string;
  swatchAccent: string;
}

export const SMEMO_THEMES: SmemoThemeOption[] = [
  {
    id: 'classic',
    label: 'Quadretti Classic',
    description: 'Foglio a quadretti, inchiostro nero #080808 e giallo #FEC502',
    swatchBg: '#fcfcfc',
    swatchAccent: '#080808',
  },
  {
    id: 'giallo-pop',
    label: 'Giallo Smemo',
    description: 'Copertina giallo iconico #FEC502 con dettagli neri',
    swatchBg: '#fec502',
    swatchAccent: '#080808',
  },
  {
    id: 'blu-smemo',
    label: 'Navy & Cyan Pop',
    description: 'Deep Navy #17243D con accenti Cyan #23B5D7',
    swatchBg: '#17243d',
    swatchAccent: '#23b5d7',
  },
  {
    id: 'dark-punk',
    label: 'All Black Smemo',
    description: 'Nero assoluto #080808 con quadretti sottili e giallo',
    swatchBg: '#080808',
    swatchAccent: '#fec502',
  },
];
