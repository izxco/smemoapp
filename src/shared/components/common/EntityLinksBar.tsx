import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  AtSign,
  BookOpen,
  Calendar,
  FileText,
  Kanban,
  Layers,
  Link2,
  PenTool,
  ScanLine,
  Search,
  X,
} from 'lucide-react';
import {
  getLinksForEntity,
  linkEntities,
  listLinkableTargets,
  unlinkEntityLink,
  type LinkableEntityType,
  type LinkableTarget,
} from '@/core/domain/workspaceService';
import type { SectionId } from '@/shared/types/navigation';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import { cn } from '@/shared/lib/utils';

interface EntityLinksBarProps {
  entityType: LinkableEntityType;
  entityId: string;
  onNavigate?: (section: SectionId, targetId?: string) => void;
  compact?: boolean;
  className?: string;
}

export function iconForEntityType(type: LinkableEntityType) {
  switch (type) {
    case 'notes':
      return FileText;
    case 'exams':
      return Kanban;
    case 'calendarEvents':
      return Calendar;
    case 'whiteboards':
      return PenTool;
    case 'flashcards':
      return Layers;
    case 'journalEntries':
      return BookOpen;
    case 'scannedPages':
      return ScanLine;
  }
}

/**
 * Reusable bidirectional links & backlinks bar with `@` searchable picker.
 * Reads live from Dexie `entityLinks` so any link created or removed in one
 * module immediately updates both sides across the entire workspace.
 */
export const EntityLinksBar: React.FC<EntityLinksBarProps> = ({
  entityType,
  entityId,
  onNavigate,
  compact = false,
  className,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState('');

  const links =
    useLiveQuery(() => getLinksForEntity(entityType, entityId), [entityType, entityId]) ?? [];

  const candidates =
    useLiveQuery(
      () => (pickerOpen ? listLinkableTargets(query, { entityType, entityId }) : Promise.resolve([])),
      [pickerOpen, query, entityType, entityId]
    ) ?? [];

  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickerOpen]);

  const linkedKeys = new Set(links.map((l) => `${l.target.entityType}:${l.target.entityId}`));

  const handleSelectTarget = async (target: LinkableTarget) => {
    playSmemoSound('pop');
    await linkEntities(entityType, entityId, target.entityType, target.entityId, target.title);
    setPickerOpen(false);
    setQuery('');
  };

  const handleUnlink = async (linkId: string) => {
    playSmemoSound('pop');
    await unlinkEntityLink(linkId);
  };

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-1.5',
        compact ? 'py-1' : 'rounded-xl border border-[var(--smemo-border-subtle)] bg-white/35 px-3 py-2 dark:bg-white/[0.03]',
        className
      )}
    >
      <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[var(--smemo-text-muted)]">
        <Link2 className="h-3 w-3" />
        {!compact && <span>Collegati</span>}
      </span>

      {links.map((link) => {
        const Icon = iconForEntityType(link.target.entityType);
        return (
          <span
            key={link.linkId}
            className="group inline-flex max-w-[200px] items-center gap-1 rounded-full border border-[var(--smemo-border)] bg-white/75 px-2 py-0.5 text-[11px] font-semibold text-[var(--smemo-text)] transition hover:border-[var(--smemo-ink)]/40 dark:bg-white/[0.08]"
          >
            <button
              type="button"
              onClick={() => onNavigate?.(link.target.section, link.target.targetId)}
              disabled={!onNavigate}
              className={cn(
                'flex min-w-0 items-center gap-1 text-left',
                onNavigate ? 'cursor-pointer' : 'cursor-default'
              )}
              title={`${link.direction === 'in' ? 'Backlink da' : 'Collegato a'} ${link.target.kindLabel}: ${link.target.title}`}
            >
              {link.direction === 'in' && (
                <ArrowLeft className="h-2.5 w-2.5 shrink-0 text-[var(--smemo-text-muted)]" />
              )}
              <Icon
                className="h-3 w-3 shrink-0"
                style={{ color: link.target.badgeColor }}
              />
              <span className="truncate">{link.target.title}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleUnlink(link.linkId)}
              className="rounded-full p-0.5 text-[var(--smemo-text-muted)] opacity-60 hover:bg-black/10 hover:text-[#DA2222] hover:opacity-100"
              title="Rimuovi collegamento"
              aria-label={`Scollega ${link.target.title}`}
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </span>
        );
      })}

      <button
        type="button"
        onClick={() => {
          playSmemoSound('pop');
          setQuery('');
          setPickerOpen(true);
        }}
        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-[var(--smemo-border-strong)] bg-white/40 px-2.5 py-0.5 text-[11px] font-bold text-[var(--smemo-text-muted)] transition hover:border-[#23B5D7] hover:bg-[#23B5D7]/15 hover:text-[var(--smemo-text)] dark:bg-white/[0.04]"
        title="Collega nota, obiettivo, evento, lavagna o flashcard"
      >
        <AtSign className="h-3 w-3 text-[#23B5D7]" />
        <span>Collega</span>
      </button>

      {pickerOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-start justify-center bg-black/55 p-4 pt-[12vh] backdrop-blur-xs"
          onClick={() => setPickerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="smemo-glass-card-strong w-full max-w-md overflow-hidden shadow-2xl"
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--smemo-border)] px-4 py-3">
              <AtSign className="h-4 w-4 shrink-0 text-[#23B5D7]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Collega nota, obiettivo, evento, lavagna..."
                className="w-full bg-transparent text-sm text-[var(--smemo-text)] outline-none placeholder:text-[var(--smemo-text-muted)]"
              />
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded p-1 text-[var(--smemo-text-muted)] hover:bg-black/10"
                aria-label="Chiudi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[320px] space-y-1 overflow-y-auto p-2">
              {candidates.length === 0 ? (
                <div className="flex items-center gap-2 px-3 py-6 text-center text-xs text-[var(--smemo-text-muted)]">
                  <Search className="h-4 w-4 shrink-0" />
                  <span>Nessun elemento trovato. Crea prima una nota, obiettivo o evento.</span>
                </div>
              ) : (
                candidates.map((target) => {
                  const Icon = iconForEntityType(target.entityType);
                  const alreadyLinked = linkedKeys.has(`${target.entityType}:${target.entityId}`);
                  return (
                    <button
                      key={`${target.entityType}:${target.entityId}`}
                      type="button"
                      disabled={alreadyLinked}
                      onClick={() => void handleSelectTarget(target)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition',
                        alreadyLinked
                          ? 'cursor-default opacity-50'
                          : 'cursor-pointer hover:bg-[#FEC502]/25'
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" style={{ color: target.badgeColor }} />
                        <div className="min-w-0">
                          <div className="truncate font-bold text-[var(--smemo-text)]">
                            {target.emoji ? `${target.emoji} ` : ''}
                            {target.title}
                          </div>
                          <div className="truncate text-[11px] text-[var(--smemo-text-muted)]">
                            {target.subtitle}
                          </div>
                        </div>
                      </div>
                      <span
                        className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-black uppercase text-[#080808]"
                        style={{ backgroundColor: target.badgeColor }}
                      >
                        {alreadyLinked ? 'Collegato' : target.kindLabel}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
