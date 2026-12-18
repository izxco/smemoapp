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

  it('esporta e reimporta fedelmente tutte le tabelle del workspace', async () => {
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
    await setSetting('profileId', 'professionista');
    await setSetting('theme', 'dark-punk');

    const backup = await exportWorkspaceBackup();
    expect(backup.app).toBe('SMEMO');
    expect(backup.schemaVersion).toBe(1);
    expect(backup.data.notes).toHaveLength(1);
    expect(backup.data.exams).toHaveLength(1);
    expect(backup.data.quickNotes).toHaveLength(1);

    // Svuota tutto e verifica che il DB sia vuoto
    await clearWorkspaceData();
    await db.settings.clear();
    expect(await db.notes.count()).toBe(0);
    expect(await db.exams.count()).toBe(0);

    // Reimporta il backup
    await importWorkspaceBackup(backup);

    const restoredNotes = await db.notes.toArray();
    const restoredExams = await db.exams.toArray();
    const restoredProfile = await db.settings.get('profileId');

    expect(restoredNotes).toHaveLength(1);
    expect(restoredNotes[0].title).toBe('Nota di test');
    expect(restoredExams).toHaveLength(1);
    expect(restoredExams[0].cumLaude).toBe(true);
    expect(restoredProfile?.value).toBe('professionista');
  });

  it('rifiuta file di backup non validi o di altre app', async () => {
    const invalidPayload = { app: 'AltraApp', data: {} } as unknown as SmemoBackupPayload;
    await expect(importWorkspaceBackup(invalidPayload)).rejects.toThrow(
      'File di backup SMEMO non valido.'
    );
  });
});
