import React, { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { create, insertMultiple, search } from '@orama/orama';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  Calendar,
  Download,
  FileText,
  GraduationCap,
  Kanban,
  Layers,
  Library,
  PenTool,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  Timer,
} from 'lucide-react';
import { db } from '@/core/db/database';
import type { NavItemConfig, SectionId } from '@/shared/types/navigation';
import { SmemoBulbIcon, TricolorBar } from '@/shared/components/brand/BrandAssets';

interface SearchDoc {
  id: string;
  kind: 'note' | 'exam' | 'whiteboard' | 'event' | 'flashcard';
  title: string;
  subtitle: string;
  body: string;
  section: SectionId;
  targetId: string;
}

interface CommandPaletteProps {
  open: boolean;
  navItems: NavItemConfig[];
  onOpenChange: (open: boolean) => void;
  onNavigate: (section: SectionId, targetId?: string) => void;
  onCreateNote: () => void;
  onCreateWhiteboard: () => void;
  onOpenSettings: () => void;
  onExportBackup: () => void;
}

const GROUP_CLS =
  'mt-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-black [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--smemo-text-muted)]';

const SECTION_ICONS: Record<SectionId, React.ComponentType<{ className?: string }>> = {
  oggi: Sun,
  appunti: BookOpen,
  lavagna: PenTool,
  kanban: Kanban,
  libretto: GraduationCap,
  calendario: Calendar,
  timer: Timer,
  flashcard: Layers,
  archivio: Library,
  shop: ShoppingBag,
};

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  navItems,
  onOpenChange,
  onNavigate,
  onCreateNote,
  onCreateWhiteboard,
  onOpenSettings,
  onExportBackup,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchDoc[]>([]);

  const notes = useLiveQuery(() => db.notes.toArray(), []) ?? [];
  const exams = useLiveQuery(() => db.exams.toArray(), []) ?? [];
  const whiteboards = useLiveQuery(() => db.whiteboards.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.calendarEvents.toArray(), []) ?? [];
  const flashcards = useLiveQuery(() => db.flashcards.toArray(), []) ?? [];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function runOramaSearch() {
      const docs: SearchDoc[] = [
        ...notes.map((n) => ({
          id: `note:${n.id}`,
          kind: 'note' as const,
          title: `${n.emoji} ${n.title}`,
          subtitle: `Smemo Note · ${n.course}`,
          body: `${n.title} ${n.course} ${n.plainText}`,
          section: 'appunti' as const,
          targetId: n.id,
        })),
        ...exams.map((e) => ({
          id: `exam:${e.id}`,
          kind: 'exam' as const,
          title: e.name,
          subtitle: `Smemo Bacheca · ${e.professor || e.semester}`,
          body: `${e.name} ${e.professor} ${e.notes} ${e.semester}`,
          section: 'kanban' as const,
          targetId: e.id,
        })),
        ...whiteboards.map((w) => ({
          id: `wb:${w.id}`,
          kind: 'whiteboard' as const,
          title: w.title,
          subtitle: `Smemo Lavagna · ${w.course}`,
          body: `${w.title} ${w.course}`,
          section: 'lavagna' as const,
          targetId: w.id,
        })),
        ...events.map((ev) => ({
          id: `ev:${ev.id}`,
          kind: 'event' as const,
          title: ev.title,
          subtitle: `Smemo Calendario · ${ev.start}`,
          body: `${ev.title} ${ev.location} ${ev.description}`,
          section: 'calendario' as const,
          targetId: ev.id,
        })),
        ...flashcards.map((fc) => ({
          id: `fc:${fc.id}`,
          kind: 'flashcard' as const,
          title: fc.front,
          subtitle: `Smemo Ripasso · ${fc.deck}`,
          body: `${fc.deck} ${fc.front} ${fc.back}`,
          section: 'flashcard' as const,
          targetId: fc.id,
        })),
      ];

      if (!query.trim()) {
        if (!cancelled) setResults(docs.slice(0, 8));
        return;
      }

      const oramaDb = create({
        schema: {
          id: 'string',
          kind: 'string',
          title: 'string',
          subtitle: 'string',
          body: 'string',
          section: 'string',
          targetId: 'string',
        },
      });

      await insertMultiple(oramaDb, docs);
      const found = await search(oramaDb, {
        term: query.trim(),
        limit: 12,
        tolerance: 1,
      });

      if (!cancelled) {
        setResults(found.hits.map((h) => h.document as unknown as SearchDoc));
      }
    }

    runOramaSearch();
    return () => {
      cancelled = true;
    };
  }, [open, query, notes, exams, whiteboards, events, flashcards]);

  if (!open) return null;

  const iconForKind = (kind: SearchDoc['kind']) => {
    switch (kind) {
      case 'note':
        return <FileText className="h-4 w-4 text-[#23B5D7]" />;
      case 'exam':
        return <Kanban className="h-4 w-4 text-[#E75792]" />;
      case 'whiteboard':
        return <PenTool className="h-4 w-4 text-[#FEC502]" />;
      case 'event':
        return <Calendar className="h-4 w-4 text-[#23B5D7]" />;
      case 'flashcard':
        return <Layers className="h-4 w-4 text-[#E75792]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 p-4 pt-[10vh] backdrop-blur-xs"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="smemo-paper-card w-full max-w-xl overflow-hidden bg-[var(--smemo-surface-elevated)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <TricolorBar className="h-[3px]" />

        <Command shouldFilter={false} className="w-full">
          <div className="flex items-center gap-3 border-b border-[var(--smemo-border)] px-4 py-3">
            <Search className="h-4 w-4 shrink-0 text-[var(--smemo-text-muted)]" />
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Cerca in note, bacheca, lavagne, calendario e schede..."
              className="w-full bg-transparent text-sm text-[var(--smemo-text)] outline-none placeholder:text-[var(--smemo-text-muted)]"
            />
            <kbd className="rounded border border-[var(--smemo-border)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--smemo-text-muted)]">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[380px] overflow-y-auto p-2">
            {query.trim() && (
              <Command.Group
                heading={`Risultati Smemo Cerca (${results.length})`}
                className={GROUP_CLS}
              >
                {results.length === 0 ? (
                  <div className="flex items-center gap-3 rounded-xl px-3 py-4 text-sm text-[var(--smemo-text-muted)]">
                    <SmemoBulbIcon className="h-6 w-6 shrink-0" />
                    <span>Nessun risultato trovato per “{query}”.</span>
                  </div>
                ) : (
                  results.map((doc) => (
                    <Command.Item
                      key={doc.id}
                      onSelect={() => {
                        onNavigate(doc.section, doc.targetId);
                        onOpenChange(false);
                      }}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm text-[var(--smemo-text)] hover:bg-[#FEC502]/25 aria-selected:bg-[#FEC502]/25"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {iconForKind(doc.kind)}
                        <div className="min-w-0">
                          <div className="truncate font-bold">{doc.title}</div>
                          <div className="truncate text-xs text-[var(--smemo-text-muted)]">
                            {doc.subtitle}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded border border-[#080808] bg-[#FEC502] px-2 py-0.5 text-[10px] font-black uppercase text-[#080808]">
                        {doc.section}
                      </span>
                    </Command.Item>
                  ))
                )}
              </Command.Group>
            )}

            {!query.trim() && (
              <>
                <Command.Group heading="Azioni rapide" className={GROUP_CLS}>
                  <Command.Item
                    onSelect={() => {
                      onCreateNote();
                      onOpenChange(false);
                    }}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--smemo-text)] hover:bg-[#FEC502]/25 aria-selected:bg-[#FEC502]/25"
                  >
                    <Plus className="h-4 w-4 text-[#23B5D7]" />
                    <span>Nuova Smemo Nota</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => {
                      onCreateWhiteboard();
                      onOpenChange(false);
                    }}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--smemo-text)] hover:bg-[#FEC502]/25 aria-selected:bg-[#FEC502]/25"
                  >
                    <PenTool className="h-4 w-4 text-[#FEC502]" />
                    <span>Nuova Smemo Lavagna</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => {
                      onExportBackup();
                      onOpenChange(false);
                    }}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--smemo-text)] hover:bg-[#FEC502]/25 aria-selected:bg-[#FEC502]/25"
                  >
                    <Download className="h-4 w-4 text-[#23B5D7]" />
                    <span>Esporta backup locale (.smemo.json)</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => {
                      onOpenSettings();
                      onOpenChange(false);
                    }}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--smemo-text)] hover:bg-[#FEC502]/25 aria-selected:bg-[#FEC502]/25"
                  >
                    <Sparkles className="h-4 w-4 text-[#E75792]" />
                    <span>Impostazioni, Copertine & Moduli SMEMO</span>
                  </Command.Item>
                </Command.Group>

                <Command.Group heading="Vai alla sezione" className={GROUP_CLS}>
                  {navItems.map((item) => {
                    const Icon = SECTION_ICONS[item.id];
                    return (
                      <Command.Item
                        key={item.id}
                        onSelect={() => {
                          onNavigate(item.id);
                          onOpenChange(false);
                        }}
                        className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--smemo-text)] hover:bg-[#FEC502]/25 aria-selected:bg-[#FEC502]/25"
                      >
                        <Icon className="h-4 w-4 text-[#23B5D7]" />
                        <span>{item.label}</span>
                      </Command.Item>
                    );
                  })}
                </Command.Group>

                {results.length > 0 && (
                  <Command.Group heading="Contenuti recenti" className={GROUP_CLS}>
                    {results.map((doc) => (
                      <Command.Item
                        key={doc.id}
                        onSelect={() => {
                          onNavigate(doc.section, doc.targetId);
                          onOpenChange(false);
                        }}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm text-[var(--smemo-text)] hover:bg-[#FEC502]/25 aria-selected:bg-[#FEC502]/25"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {iconForKind(doc.kind)}
                          <div className="min-w-0">
                            <div className="truncate font-bold">{doc.title}</div>
                            <div className="truncate text-xs text-[var(--smemo-text-muted)]">
                              {doc.subtitle}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded border border-[#080808] bg-[#FEC502] px-2 py-0.5 text-[10px] font-black uppercase text-[#080808]">
                          {doc.section}
                        </span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}
              </>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
};
