import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it, vi } from 'vitest';
import type { NotePage } from '@/core/db/types';
import {
  buildYamlFrontmatter,
  exportNotesMarkdownZip,
  slugifyFilename,
} from './portableExport';

function makeNote(overrides: Partial<NotePage>): NotePage {
  return {
    id: overrides.id ?? 'note-1',
    title: overrides.title ?? 'Appunti di Test',
    emoji: overrides.emoji ?? '📘',
    course: overrides.course ?? 'Informatica',
    blocksJson:
      overrides.blocksJson ??
      JSON.stringify([{ type: 'paragraph', content: [{ type: 'text', text: 'Ciao mondo' }] }]),
    plainText: overrides.plainText ?? 'Ciao mondo',
    pinned: overrides.pinned ?? false,
    localOnly: overrides.localOnly ?? false,
    createdAt: overrides.createdAt ?? Date.UTC(2026, 11, 20, 10, 0, 0),
    updatedAt: overrides.updatedAt ?? Date.UTC(2026, 11, 26, 12, 0, 0),
    deletedAt: overrides.deletedAt ?? null,
    version: overrides.version ?? 1,
  };
}

describe('portableExport (Markdown + YAML frontmatter in .zip via fflate)', () => {
  it('sanitizza i nomi file e genera YAML frontmatter valido', () => {
    expect(slugifyFilename('Analisi Matematica: Esercizi #1!')).toBe('analisi-matematica-esercizi-1');
    const fm = buildYamlFrontmatter(makeNote({ title: 'Nota con "virgolette"\ne a capo' }));
    expect(fm).toContain('---');
    expect(fm).toContain('title: "Nota con \\"virgolette\\" e a capo"');
    expect(fm).toContain('localOnly: false');
  });

  it('impacchetta tutte le note attive in un unico zip usando il serializzatore BlockNote iniettato ed esclude note eliminate', async () => {
    const mockBlockNoteSerializer = vi.fn((blocks: unknown[]) => {
      return `SERIALIZZATO_BLOCKNOTE(${blocks.length})`;
    });

    const notes: NotePage[] = [
      makeNote({ id: 'n1', title: 'Appunti' }),
      makeNote({ id: 'n2', title: 'Appunti', course: 'Fisica', localOnly: true }),
      makeNote({ id: 'n3', title: 'Cancellata', deletedAt: Date.now() }),
    ];

    const { bytes, fileCount } = await exportNotesMarkdownZip(notes, {
      blocksToMarkdown: mockBlockNoteSerializer,
      exportedAt: '2026-12-26T17:00:00.000Z',
    });

    expect(fileCount).toBe(2);
    expect(mockBlockNoteSerializer).toHaveBeenCalledTimes(2);

    const unzipped = unzipSync(bytes);
    const paths = Object.keys(unzipped).sort();
    expect(paths).toEqual(['README.md', 'notes/appunti-2.md', 'notes/appunti.md']);

    const firstMd = strFromU8(unzipped['notes/appunti.md']);
    expect(firstMd).toContain('# Appunti');
    expect(firstMd).toContain('SERIALIZZATO_BLOCKNOTE(1)');
    expect(firstMd).toContain('course: "Informatica"');

    const secondMd = strFromU8(unzipped['notes/appunti-2.md']);
    expect(secondMd).toContain('localOnly: true');

    const readme = strFromU8(unzipped['README.md']);
    expect(readme).toContain('Note incluse: 2');
  });
});
