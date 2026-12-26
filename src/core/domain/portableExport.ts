import { strToU8, zipSync } from 'fflate';
import type { PartialBlock } from '@blocknote/core';
import { isActiveRecord } from '@/core/db/database';
import type { NotePage } from '@/core/db/types';

export type BlocksToMarkdownFn = (blocks: PartialBlock[]) => string | Promise<string>;

export interface MarkdownZipExportOptions {
  /**
   * Injectable serializer for pure Node testing.
   * On Web/PWA, defaults to BlockNote's native `blocksToMarkdownLossy`.
   */
  blocksToMarkdown?: BlocksToMarkdownFn;
  exportedAt?: string;
}

function escapeYamlString(value: string): string {
  return `"${value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ')}"`;
}

export function slugifyFilename(title: string, fallback = 'nota'): string {
  const slug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug || fallback;
}

export function buildYamlFrontmatter(note: NotePage): string {
  const lines = [
    '---',
    `id: ${escapeYamlString(note.id)}`,
    `title: ${escapeYamlString(note.title || 'Senza titolo')}`,
    `emoji: ${escapeYamlString(note.emoji || '📝')}`,
    `course: ${escapeYamlString(note.course || 'Generale')}`,
    `pinned: ${Boolean(note.pinned)}`,
    `localOnly: ${Boolean(note.localOnly)}`,
    `createdAt: ${escapeYamlString(new Date(note.createdAt).toISOString())}`,
    `updatedAt: ${escapeYamlString(new Date(note.updatedAt).toISOString())}`,
    '---',
  ];
  return lines.join('\n');
}

/**
 * Creates a lazy headless BlockNote Markdown serializer using
 * BlockNote's native `blocksToMarkdownLossy` method (no custom converter).
 * Dynamically imports `@blocknote/core` only when an export is actually run
 * so the main mobile bundle stays lightweight.
 */
export function createBrowserBlockNoteMarkdownSerializer(): BlocksToMarkdownFn {
  let editorPromise: Promise<{ blocksToMarkdownLossy: (blocks?: PartialBlock[]) => string }> | null =
    null;
  return async (blocks: PartialBlock[]) => {
    if (!editorPromise) {
      editorPromise = import('@blocknote/core').then(({ BlockNoteEditor }) =>
        BlockNoteEditor.create()
      );
    }
    const editor = await editorPromise;
    return editor.blocksToMarkdownLossy(blocks);
  };
}

export async function renderNoteToMarkdown(
  note: NotePage,
  blocksToMarkdown?: BlocksToMarkdownFn
): Promise<string> {
  const frontmatter = buildYamlFrontmatter(note);
  let body = '';

  try {
    const parsed = JSON.parse(note.blocksJson);
    if (Array.isArray(parsed) && parsed.length > 0 && blocksToMarkdown) {
      body = (await blocksToMarkdown(parsed as PartialBlock[])).trim();
    } else if (note.plainText.trim()) {
      body = note.plainText.trim();
    }
  } catch {
    body = note.plainText.trim();
  }

  const heading = `# ${note.title || 'Senza titolo'}`;
  return body ? `${frontmatter}\n\n${heading}\n\n${body}\n` : `${frontmatter}\n\n${heading}\n`;
}

/**
 * Packs all active (non-soft-deleted) notes into a single portable `.zip` archive
 * containing UTF-8 Markdown files with YAML frontmatter (compatible with Obsidian
 * and any standard text editor).
 */
export async function exportNotesMarkdownZip(
  notes: NotePage[],
  options: MarkdownZipExportOptions = {}
): Promise<{ bytes: Uint8Array; fileCount: number }> {
  const activeNotes = notes.filter(isActiveRecord);
  const serializer =
    options.blocksToMarkdown ??
    (typeof document !== 'undefined' ? createBrowserBlockNoteMarkdownSerializer() : undefined);

  const files: Record<string, Uint8Array> = {};
  const usedNames = new Set<string>();

  for (const note of activeNotes) {
    const baseSlug = slugifyFilename(note.title);
    let candidate = `notes/${baseSlug}.md`;
    let suffix = 2;
    while (usedNames.has(candidate)) {
      candidate = `notes/${baseSlug}-${suffix}.md`;
      suffix += 1;
    }
    usedNames.add(candidate);

    const markdown = await renderNoteToMarkdown(note, serializer);
    files[candidate] = strToU8(markdown);
  }

  const exportedAt = options.exportedAt ?? new Date().toISOString();
  files['README.md'] = strToU8(
    [
      '# SMEMO — Export Markdown Portabile',
      '',
      `- Esportato il: ${exportedAt}`,
      `- Note incluse: ${activeNotes.length}`,
      '- Formato: Markdown UTF-8 con YAML frontmatter (compatibile con Obsidian e editor standard)',
      '- Per un backup completo lossless di tutte le tabelle (scansioni, voti, lavagne, calendario, flashcard), usa il file `.smemo.json`.',
      '',
    ].join('\n')
  );

  return {
    bytes: zipSync(files, { level: 6 }),
    fileCount: activeNotes.length,
  };
}
