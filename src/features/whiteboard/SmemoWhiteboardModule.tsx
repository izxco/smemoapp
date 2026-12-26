import React, { useEffect, useMemo, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Excalidraw } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import { PenTool, Plus, Trash2 } from 'lucide-react';
import { db, isActiveRecord } from '@/core/db/database';
import {
  createWhiteboard,
  deleteWhiteboard,
  updateWhiteboard,
} from '@/core/domain/workspaceService';
import { EntityLinksBar } from '@/shared/components/common/EntityLinksBar';
import type { SectionId } from '@/shared/types/navigation';
import type { WhiteboardDoc } from '@/core/db/types';
import { cn, uid } from '@/shared/lib/utils';
import { SectionPrimaryCta } from '@/shared/components/common/SectionPrimaryCta';

interface WhiteboardModuleProps {
  selectedBoardId: string | null;
  onSelectBoardId: (id: string | null) => void;
  isDark: boolean;
}

interface WhiteboardModuleProps {
  selectedBoardId: string | null;
  onSelectBoardId: (id: string | null) => void;
  isDark: boolean;
  onNavigate?: (section: SectionId, targetId?: string) => void;
}

export const SmemoWhiteboardModule: React.FC<WhiteboardModuleProps> = ({
  selectedBoardId,
  onSelectBoardId,
  isDark,
  onNavigate,
}) => {
  const boards =
    useLiveQuery(
      async () =>
        (await db.whiteboards.orderBy('updatedAt').reverse().toArray()).filter(isActiveRecord),
      []
    ) ?? [];
  const activeBoard = boards.find((b) => b.id === selectedBoardId) ?? boards[0] ?? null;

  const saveTimerRef = useRef<number | null>(null);
  const lastSavedHashRef = useRef<string>('');

  useEffect(() => {
    if (!selectedBoardId && activeBoard) {
      onSelectBoardId(activeBoard.id);
    }
  }, [selectedBoardId, activeBoard, onSelectBoardId]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const initialData = useMemo(() => {
    if (!activeBoard) return undefined;
    try {
      const parsed = JSON.parse(activeBoard.sceneJson);
      return {
        elements: Array.isArray(parsed.elements) ? parsed.elements : [],
        appState: {
          viewBackgroundColor: parsed.appState?.viewBackgroundColor ?? (isDark ? '#121212' : '#ffffff'),
        },
      };
    } catch {
      return { elements: [] };
    }
  }, [activeBoard?.id]);

  const handleCreateBoard = async () => {
    const doc = await createWhiteboard({
      id: uid('wb'),
      title: `Lavagna ${boards.length + 1}`,
      course: 'Appunti visivi',
      sceneJson: JSON.stringify({ elements: [], appState: { viewBackgroundColor: '#ffffff' } }),
    });
    onSelectBoardId(doc.id);
  };

  const handleDeleteBoard = async (id: string) => {
    if (!window.confirm('Eliminare questa lavagna?')) return;
    await deleteWhiteboard(id);
    if (selectedBoardId === id) {
      const next = boards.find((b) => b.id !== id);
      onSelectBoardId(next?.id ?? null);
    }
  };

  const handleSceneChange = (
    elements: readonly unknown[],
    appState: { viewBackgroundColor?: string }
  ) => {
    if (!activeBoard) return;
    const hash = `${activeBoard.id}:${elements.length}:${elements
      .map((e) => (e as { versionNonce?: number }).versionNonce ?? 0)
      .join(',')}:${appState.viewBackgroundColor ?? ''}`;

    if (hash === lastSavedHashRef.current) return;
    lastSavedHashRef.current = hash;

    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    const boardId = activeBoard.id;
    saveTimerRef.current = window.setTimeout(() => {
      const sceneJson = JSON.stringify({
        elements,
        appState: { viewBackgroundColor: appState.viewBackgroundColor ?? '#ffffff' },
      });
      void updateWhiteboard(boardId, { sceneJson });
    }, 650);
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 pb-6">
      <div className="flex flex-col items-start gap-3">
        <div>
          <h1 className="font-display text-2xl uppercase text-[var(--smemo-text)]">
            SMEMO LAVAGNA · DISEGNO & MAPPE
          </h1>
          <p className="text-sm text-[var(--smemo-text-muted)]">
            Pagine da scarabocchiare a mano libera per schemi, grafi e mappe concettuali. Tutto salvato in locale.
          </p>
        </div>

        <SectionPrimaryCta
          label="Nuova Lavagna"
          icon={Plus}
          onClick={handleCreateBoard}
          hiddenOnMobile={Boolean(activeBoard)}
        />
      </div>

      {/* Tabs delle lavagne */}
      <div className="flex flex-wrap items-center gap-2">
        {boards.map((b) => {
          const isSelected = activeBoard?.id === b.id;
          return (
            <div
              key={b.id}
              onClick={() => onSelectBoardId(b.id)}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-bold transition',
                isSelected
                  ? 'border-[#080808] bg-[#FEC502] text-[#080808] '
                  : 'border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] hover:border-[var(--smemo-border-strong)]'
              )}
            >
              <PenTool className="h-3.5 w-3.5" />
              <span>{b.title}</span>
              {boards.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteBoard(b.id);
                  }}
                  className="rounded p-0.5 opacity-75 hover:bg-black/15 hover:opacity-100"
                  title="Elimina lavagna"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Canvas Excalidraw */}
      {activeBoard ? (
        <div className="excalidraw-wrapper smemo-glass-card flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--smemo-border)] px-4 py-2.5">
            <input
              value={activeBoard.title}
              onChange={(e) => void updateWhiteboard(activeBoard.id, { title: e.target.value })}
              className="min-w-[140px] flex-1 bg-transparent text-sm font-bold outline-none"
              placeholder="Titolo lavagna..."
            />
            <EntityLinksBar
              compact
              entityType="whiteboards"
              entityId={activeBoard.id}
              onNavigate={onNavigate}
            />
            <span className="hidden text-[11px] font-semibold text-[var(--smemo-text-muted)] xl:inline">
              Auto-salvataggio IndexedDB attivo
            </span>
          </div>
          <div className="h-[calc(100dvh-310px)] min-h-[380px] w-full sm:h-[calc(100dvh-250px)] sm:min-h-[480px]">
            <Excalidraw
              key={activeBoard.id}
              initialData={initialData}
              theme={isDark ? 'dark' : 'light'}
              langCode="it-IT"
              onChange={(elements, appState) => handleSceneChange(elements, appState)}
            />
          </div>
        </div>
      ) : (
        <div className="smemo-glass-card flex h-80 flex-col items-center justify-center gap-3">
          <p className="text-sm text-[var(--smemo-text-muted)]">Nessuna lavagna presente.</p>
          <button
            type="button"
            onClick={handleCreateBoard}
            className="smemo-pop-btn bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#080808]"
          >
            Crea prima lavagna
          </button>
        </div>
      )}
    </div>
  );
};
