import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  db,
  exportWorkspaceBackup,
  importWorkspaceBackup,
  setSetting,
} from './database';
import { clearWorkspaceData } from './seed';
import type { SmemoBackupPayload } from './types';

describe('Backup e ripristino locale .smemo.json (IndexedDB)', () => {
  beforeEach(async () => {
    await clearWorkspaceData();
    await db.settings.clear();
  });

  it('esporta e reimporta fedelmente tutte le tabelle incluse pagine journaling e rimando cartaceo', async () => {
    await db.notes.add({
      id: 'n1',
      title: 'Nota di test',
      emoji: '💡',
      course: 'Lavoro',
      blocksJson: '[]',
      plainText: 'Contenuto di prova',
      pinned: true,
      createdAt: 1000,
      updatedAt: 2000,
    });
    await db.exams.add({
      id: 'e1',
      name: 'Lancio v1',
      professor: 'Team',
      cfu: 6,
      semester: 'Q4',
      status: 'passed',
      grade: 30,
      cumLaude: true,
      examDate: '2026-12-17',
      priority: 'high',
      notes: 'Tutto pronto',
      order: 0,
      updatedAt: 2000,
    });
    await db.quickNotes.add({
      id: 'q1',
      text: 'Comprare quaderno',
      color: 'yellow',
      done: false,
      createdAt: 1500,
    });
    await db.calendarEvents.add({
      id: 'ev1',
      title: 'Call Santoro',
      start: '2026-12-16 10:00',
      end: '2026-12-16 11:00',
      category: 'appello',
      location: 'Online',
      description: 'Review concept',
      paperRef: 'Edizione 2027 · 16 dicembre',
    });
    await db.journalEntries.add({
      date: '2026-12-19',
      mood: 'energy',
      content: 'Ottima sessione di lavoro sul diario digitale!',
      highlight: 'Nuove animazioni online',
      paperRef: 'Edizione 2027 · 19 dicembre',
      updatedAt: 2500,
    });
    await db.editions.add({
      year: 2027,
      title: 'Smemo 27 · Test',
      tagline: 'Edizione attiva di prova',
      coverStyle: 'all-black',
      themeColor: '#FEC502',
      status: 'active',
      memoriesNote: 'Ricordo speciale 2027',
      updatedAt: 3000,
    });
    await db.scannedPages.add({
      id: 'scan1',
      date: '2026-12-19',
      editionYear: 2027,
      noteId: 'n1',
      title: 'Appunti lavagna',
      paperRef: 'Ed. 2027 · 19 dic',
      dataUrl: 'data:image/jpeg;base64,/9j/4AAQ',
      mimeType: 'image/jpeg',
      width: 900,
      height: 1200,
      byteSize: 12000,
      filter: 'clean',
      createdAt: 3100,
    });
    await setSetting('profileId', 'lavoro');
    await setSetting('planTier', 'pro');
    await setSetting('theme', 'dark-punk');

    const backup = await exportWorkspaceBackup();
    expect(backup.app).toBe('SMEMO');
    expect(backup.schemaVersion).toBe(1);
    expect(backup.data.notes).toHaveLength(1);
    expect(backup.data.exams).toHaveLength(1);
    expect(backup.data.quickNotes).toHaveLength(1);
    expect(backup.data.calendarEvents).toHaveLength(1);
    expect(backup.data.calendarEvents[0].paperRef).toBe('Edizione 2027 · 16 dicembre');
    expect(backup.data.journalEntries).toHaveLength(1);
    expect(backup.data.editions).toHaveLength(1);
    expect(backup.data.scannedPages).toHaveLength(1);

    const lightBackup = await exportWorkspaceBackup({ includeScans: false });
    expect(lightBackup.data.scannedPages).toBeUndefined();

    // Svuota tutto e verifica che il DB sia vuoto
    await clearWorkspaceData();
    await db.settings.clear();
    expect(await db.notes.count()).toBe(0);
    expect(await db.exams.count()).toBe(0);
    expect(await db.journalEntries.count()).toBe(0);
    expect(await db.editions.count()).toBe(0);
    expect(await db.scannedPages.count()).toBe(0);

    // Reimporta il backup
    await importWorkspaceBackup(backup);

    const restoredNotes = await db.notes.toArray();
    const restoredExams = await db.exams.toArray();
    const restoredEvents = await db.calendarEvents.toArray();
    const restoredJournal = await db.journalEntries.toArray();
    const restoredEditions = await db.editions.toArray();
    const restoredScans = await db.scannedPages.toArray();
    const restoredProfile = await db.settings.get('profileId');
    const restoredPlan = await db.settings.get('planTier');

    expect(restoredNotes).toHaveLength(1);
    expect(restoredNotes[0].title).toBe('Nota di test');
    expect(restoredExams).toHaveLength(1);
    expect(restoredExams[0].cumLaude).toBe(true);
    expect(restoredEvents[0].paperRef).toBe('Edizione 2027 · 16 dicembre');
    expect(restoredJournal).toHaveLength(1);
    expect(restoredJournal[0].content).toBe('Ottima sessione di lavoro sul diario digitale!');
    expect(restoredEditions).toHaveLength(1);
    expect(restoredEditions[0].memoriesNote).toBe('Ricordo speciale 2027');
    expect(restoredScans).toHaveLength(1);
    expect(restoredScans[0].noteId).toBe('n1');
    expect(restoredProfile?.value).toBe('lavoro');
    expect(restoredPlan?.value).toBe('pro');
  });

  it('supporta backup precedenti senza journalEntries', async () => {
    const legacyBackup: SmemoBackupPayload = {
      app: 'SMEMO',
      schemaVersion: 1,
      exportedAt: '2026-12-16T00:00:00.000Z',
      data: {
        notes: [],
        exams: [],
        whiteboards: [],
        calendarEvents: [],
        flashcards: [],
        quickNotes: [],
        settings: [{ key: 'theme', value: 'classic' }],
      },
    };
    await importWorkspaceBackup(legacyBackup);
    expect(await db.journalEntries.count()).toBe(0);
    expect((await db.settings.get('theme'))?.value).toBe('classic');
  });

  it('rifiuta file di backup non validi o di altre app', async () => {
    const invalidPayload = { app: 'AltraApp', data: {} } as unknown as SmemoBackupPayload;
    await expect(importWorkspaceBackup(invalidPayload)).rejects.toThrow(
      'File di backup SMEMO non valido.'
    );
  });
});
