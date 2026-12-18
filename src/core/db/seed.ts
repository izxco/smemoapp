import { db } from './database';

/**
 * Inizializza le impostazioni base al primo avvio senza popolare dati demo finti.
 * L'utente parte sempre con un diario pulito e sceglie il proprio profilo nell'onboarding.
 */
export async function ensureInitialized(): Promise<void> {
  const existingTheme = await db.settings.get('theme');
  if (!existingTheme) {
    await db.settings.put({ key: 'theme', value: 'classic' });
  }
}

/**
 * Svuota tutti i contenuti del workspace locale mantenendo le preferenze di profilo e tema.
 */
export async function clearWorkspaceData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.notes,
      db.exams,
      db.whiteboards,
      db.calendarEvents,
      db.flashcards,
      db.quickNotes,
    ],
    async () => {
      await Promise.all([
        db.notes.clear(),
        db.exams.clear(),
        db.whiteboards.clear(),
        db.calendarEvents.clear(),
        db.flashcards.clear(),
        db.quickNotes.clear(),
      ]);
    }
  );
}
