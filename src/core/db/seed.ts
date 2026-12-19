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

  // Abilita automaticamente il nuovo modulo Smemo Shop sui profili già salvati (una sola volta)
  const shopMigrated = await db.settings.get('shopModuleAdded');
  if (!shopMigrated) {
    const existingSections = await db.settings.get('enabledSections');
    if (existingSections?.value) {
      try {
        const parsed = JSON.parse(existingSections.value);
        if (Array.isArray(parsed) && !parsed.includes('shop')) {
          await db.settings.put({
            key: 'enabledSections',
            value: JSON.stringify([...parsed, 'shop']),
          });
        }
      } catch {
        // ignora JSON malformato
      }
    }
    await db.settings.put({ key: 'shopModuleAdded', value: 'true' });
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
      db.journalEntries,
    ],
    async () => {
      await Promise.all([
        db.notes.clear(),
        db.exams.clear(),
        db.whiteboards.clear(),
        db.calendarEvents.clear(),
        db.flashcards.clear(),
        db.quickNotes.clear(),
        db.journalEntries.clear(),
      ]);
    }
  );
}
