import { db } from './database';
import { getDefaultEditions } from '@/features/archive/archiveHelpers';
import { normalizeLegacyProfile } from '@/shared/data/profiles';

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

  // Inizializza le edizioni annuali 2026, 2027 e 2028 e abilita Smemo Archivio (una sola volta)
  const archiveMigrated = await db.settings.get('archiveModuleAdded');
  if (!archiveMigrated) {
    const editionsCount = await db.editions.count();
    if (editionsCount === 0) {
      await db.editions.bulkPut(getDefaultEditions());
    }
    const existingActive = await db.settings.get('activeEditionYear');
    if (!existingActive) {
      await db.settings.put({ key: 'activeEditionYear', value: '2027' });
    }
    const existingSections = await db.settings.get('enabledSections');
    if (existingSections?.value) {
      try {
        const parsed = JSON.parse(existingSections.value);
        if (Array.isArray(parsed) && !parsed.includes('archivio')) {
          await db.settings.put({
            key: 'enabledSections',
            value: JSON.stringify([...parsed, 'archivio']),
          });
        }
      } catch {
        // ignora JSON malformato
      }
    }
    await db.settings.put({ key: 'archiveModuleAdded', value: 'true' });
  }

  // Abilita automaticamente Smemo Timer e migra l'eventuale vecchio profilo 'creativo' a 'personale'
  const timerMigrated = await db.settings.get('timerModuleAdded');
  if (!timerMigrated) {
    const existingProfile = await db.settings.get('profileId');
    if (existingProfile?.value === 'creativo') {
      await db.settings.put({ key: 'profileId', value: 'personale' });
    }
    const existingSections = await db.settings.get('enabledSections');
    if (existingSections?.value) {
      try {
        const parsed = JSON.parse(existingSections.value);
        if (Array.isArray(parsed) && !parsed.includes('timer')) {
          await db.settings.put({
            key: 'enabledSections',
            value: JSON.stringify([...parsed, 'timer']),
          });
        }
      } catch {
        // ignora JSON malformato
      }
    }
    await db.settings.put({ key: 'timerModuleAdded', value: 'true' });
  }

  // Migrazione v2: riordino in 3 macro-profili (personale, studente con livello, lavoro)
  const profilesV2Migrated = await db.settings.get('profilesV2Migrated');
  if (!profilesV2Migrated) {
    const existingProfile = await db.settings.get('profileId');
    if (existingProfile?.value) {
      const normalized = normalizeLegacyProfile(existingProfile.value);
      await db.settings.put({ key: 'profileId', value: normalized.profileId });
      if (normalized.studentLevel) {
        await db.settings.put({ key: 'studentLevel', value: normalized.studentLevel });
      }
    }
    const existingPlan = await db.settings.get('planTier');
    if (!existingPlan) {
      await db.settings.put({ key: 'planTier', value: 'base' });
    }
    await db.settings.put({ key: 'profilesV2Migrated', value: 'true' });
  }

  // Migrazione archivio storico 2020-2027: aggiunge copertine reali 2020-2026 e rimuove 2028/2029
  const coversMigrated = await db.settings.get('archiveCovers2020To2027');
  if (!coversMigrated) {
    const defaults = getDefaultEditions();
    const existing = await db.editions.toArray();
    const existingMap = new Map(existing.map((e) => [e.year, e]));

    await db.editions.bulkDelete([2028, 2029]);
    await db.editions.bulkPut(
      defaults.map((def) => {
        const prev = existingMap.get(def.year);
        return prev
          ? {
              ...def,
              memoriesNote: prev.memoriesNote || '',
              status: prev.year === 2027 ? 'active' : 'archived',
            }
          : def;
      })
    );
    const activeYr = await db.settings.get('activeEditionYear');
    if (activeYr && Number(activeYr.value) >= 2028) {
      await db.settings.put({ key: 'activeEditionYear', value: '2027' });
    }
    await db.settings.put({ key: 'archiveCovers2020To2027', value: 'true' });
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
      db.editions,
      db.scannedPages,
      db.customSections,
      db.entityLinks,
      db.syncOutbox,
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
        db.editions.clear(),
        db.scannedPages.clear(),
        db.customSections.clear(),
        db.entityLinks.clear(),
        db.syncOutbox.clear(),
      ]);
    }
  );
}
