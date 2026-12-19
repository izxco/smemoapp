import React from 'react';
import { BookMarked, Download, Trash2, X } from 'lucide-react';
import type { ScannedPage } from '@/core/db/types';
import { downloadDataUrl, formatBytesCompact } from '@/core/platform/documentScanner';
import { TricolorBar } from '@/shared/components/brand/BrandAssets';

interface ScanLightboxModalProps {
  scan: ScannedPage | null;
  onClose: () => void;
  onDelete: (id: string) => void;
}

export const ScanLightboxModal: React.FC<ScanLightboxModalProps> = ({
  scan,
  onClose,
  onDelete,
}) => {
  if (!scan) return null;

  const ext = scan.mimeType === 'image/webp' ? 'webp' : 'jpg';
  const filename = `${scan.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'smemo-scan'}.${ext}`;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="smemo-paper-card flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)] shadow-2xl"
      >
        <TricolorBar className="h-[3px]" />

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--smemo-border)] px-4 py-3">
          <div className="min-w-0">
            <h3 className="truncate font-display text-lg uppercase leading-tight">
              {scan.title}
            </h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--smemo-text-muted)]">
              <span>{scan.date}</span>
              <span>·</span>
              <span>Ed. {scan.editionYear}</span>
              <span>·</span>
              <span>{formatBytesCompact(scan.byteSize)}</span>
              {scan.paperRef && (
                <span className="inline-flex items-center gap-1 rounded border border-[#111111]/20 bg-[#FEC502]/35 px-1.5 py-0.5 text-[10px] font-bold text-[#111111] dark:text-[#FEC502]">
                  <BookMarked className="h-2.5 w-2.5" />
                  {scan.paperRef}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => downloadDataUrl(scan.dataUrl, filename)}
              className="smemo-spring-press inline-flex items-center gap-1 rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-2.5 py-1.5 text-xs font-bold hover:border-[var(--smemo-ink)]"
              title="Scarica immagine"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Scarica</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(scan.id)}
              className="smemo-spring-press inline-flex items-center gap-1 rounded-md border border-[#DA2222]/50 bg-[#DA2222]/10 px-2.5 py-1.5 text-xs font-bold text-[#DA2222] hover:bg-[#DA2222] hover:text-white"
              title="Elimina scansione"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Elimina</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Chiudi"
              className="smemo-spring-press rounded-full border border-[var(--smemo-border)] p-1.5 hover:border-[var(--smemo-ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-[#111111]/90 p-4">
          <img
            src={scan.dataUrl}
            alt={scan.title}
            className="max-h-[75dvh] max-w-full rounded-sm bg-white object-contain shadow-lg"
          />
        </div>
      </div>
    </div>
  );
};
