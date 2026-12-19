import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ImagePlus,
  Loader2,
  RotateCcw,
  RotateCw,
  ScanLine,
  Sparkles,
  X,
} from 'lucide-react';
import { db } from '@/core/db/database';
import type { ScanFilterMode, ScannedPage } from '@/core/db/types';
import { cn, uid } from '@/shared/lib/utils';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import {
  formatBytesCompact,
  loadImageElement,
  readImageFileAsDataUrl,
} from '@/core/platform/documentScanner';
import { toLocalIsoDate } from '@/features/dashboard/journalDate';
import {
  SelectionBoxFrame,
} from '@/shared/components/brand/SmemoStickers';
import { TricolorBar } from '@/shared/components/brand/BrandAssets';
import {
  clampNormalized,
  getDefaultQuadCorners,
  renderRotatedSourceCanvas,
  warpPerspectiveFromCanvas,
  type QuadCorners,
  type QuarterRotation,
} from './perspectiveTransform';
import { applyScanFilter, compressCanvas } from './pageFilters';

interface PageScannerModalProps {
  open: boolean;
  onClose: () => void;
  defaultEditionYear: number;
  defaultDate?: string;
  noteId?: string;
  defaultTitle?: string;
  defaultPaperRef?: string;
  onSaved?: (scan: ScannedPage) => void;
}

type ScannerStep = 'pick' | 'crop' | 'preview';

const FILTER_OPTIONS: { id: ScanFilterMode; label: string; desc: string }[] = [
  { id: 'original', label: 'Originale', desc: 'Solo raddrizzata' },
  { id: 'clean', label: 'Pagina pulita', desc: 'Mantiene quadretti e colori' },
  { id: 'bw', label: 'B/N nitido', desc: 'Testo ad alto contrasto' },
];

const HANDLE_LABELS = ['TL', 'TR', 'BR', 'BL'];

export const PageScannerModal: React.FC<PageScannerModalProps> = ({
  open,
  onClose,
  defaultEditionYear,
  defaultDate,
  noteId,
  defaultTitle = '',
  defaultPaperRef = '',
  onSaved,
}) => {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cropBoxRef = useRef<HTMLDivElement>(null);
  const sourceImgRef = useRef<HTMLImageElement | null>(null);
  const rotatedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const warpedCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [step, setStep] = useState<ScannerStep>('pick');
  const [rotation, setRotation] = useState<QuarterRotation>(0);
  const [rotatedPreviewUrl, setRotatedPreviewUrl] = useState<string | null>(null);
  const [corners, setCorners] = useState<QuadCorners>(() => getDefaultQuadCorners());
  const [activeHandle, setActiveHandle] = useState<number | null>(null);

  const [filter, setFilter] = useState<ScanFilterMode>('clean');
  const [processed, setProcessed] = useState<{
    dataUrl: string;
    mimeType: 'image/webp' | 'image/jpeg';
    width: number;
    height: number;
    byteSize: number;
  } | null>(null);

  const [title, setTitle] = useState(defaultTitle);
  const [paperRef, setPaperRef] = useState(defaultPaperRef);
  const [editionYear, setEditionYear] = useState(String(defaultEditionYear));
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Reset quando si apre la modale
  useEffect(() => {
    if (!open) return;
    setStep('pick');
    setRotation(0);
    setRotatedPreviewUrl(null);
    setCorners(getDefaultQuadCorners());
    setActiveHandle(null);
    setFilter('clean');
    setProcessed(null);
    setTitle(defaultTitle);
    setPaperRef(defaultPaperRef);
    setEditionYear(String(defaultEditionYear));
    setBusy(false);
    setErrorMsg(null);
    sourceImgRef.current = null;
    rotatedCanvasRef.current = null;
    warpedCanvasRef.current = null;
  }, [open, defaultEditionYear, defaultTitle, defaultPaperRef]);

  if (!open) return null;

  const updateRotatedCanvas = (img: HTMLImageElement, rot: QuarterRotation) => {
    const canvas = renderRotatedSourceCanvas(img, rot, 1600);
    rotatedCanvasRef.current = canvas;
    setRotatedPreviewUrl(canvas.toDataURL('image/jpeg', 0.85));
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setBusy(true);
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      const img = await loadImageElement(dataUrl);
      sourceImgRef.current = img;
      setRotation(0);
      setCorners(getDefaultQuadCorners());
      updateRotatedCanvas(img, 0);
      playSmemoSound('pop');
      setStep('crop');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossibile aprire la foto.');
    } finally {
      setBusy(false);
    }
  };

  const handleRotate = () => {
    const img = sourceImgRef.current;
    if (!img) return;
    playSmemoSound('pop');
    const nextRot = ((rotation + 90) % 360) as QuarterRotation;
    setRotation(nextRot);
    setCorners(getDefaultQuadCorners());
    updateRotatedCanvas(img, nextRot);
  };

  const handlePointerMoveHandle = (e: React.PointerEvent<HTMLButtonElement>, idx: number) => {
    if (activeHandle !== idx || !cropBoxRef.current) return;
    const rect = cropBoxRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = clampNormalized((e.clientX - rect.left) / rect.width);
    const ny = clampNormalized((e.clientY - rect.top) / rect.height);

    setCorners((prev) => {
      const next = [...prev] as QuadCorners;
      next[idx] = { x: nx, y: ny };
      return next;
    });
  };

  const applyWarpAndFilter = async (mode: ScanFilterMode, reuseWarp: boolean) => {
    const srcCanvas = rotatedCanvasRef.current;
    if (!srcCanvas) return;

    setBusy(true);
    // Lascia un frame al browser per disegnare lo spinner
    await new Promise((r) => window.setTimeout(r, 16));
    try {
      const warped =
        reuseWarp && warpedCanvasRef.current
          ? warpedCanvasRef.current
          : warpPerspectiveFromCanvas(srcCanvas, corners, 1500);
      warpedCanvasRef.current = warped;

      const filtered = applyScanFilter(warped, mode);
      const compressed = compressCanvas(filtered, 0.8);

      setProcessed({
        dataUrl: compressed.dataUrl,
        mimeType: compressed.mimeType,
        width: filtered.width,
        height: filtered.height,
        byteSize: compressed.byteSize,
      });
    } catch {
      setErrorMsg('Errore durante l’elaborazione della pagina.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoPreview = async () => {
    playSmemoSound('pop');
    setStep('preview');
    await applyWarpAndFilter(filter, false);
  };

  const handleChangeFilter = async (nextFilter: ScanFilterMode) => {
    playSmemoSound('pop');
    setFilter(nextFilter);
    await applyWarpAndFilter(nextFilter, true);
  };

  const handleSave = async () => {
    if (!processed) return;
    setBusy(true);
    try {
      const yearNum = Math.round(Number(editionYear)) || defaultEditionYear;
      const scan: ScannedPage = {
        id: uid('scan'),
        date: defaultDate || toLocalIsoDate(),
        editionYear: yearNum,
        noteId,
        title: title.trim() || `Pagina scansionata · ${new Date().toLocaleDateString('it-IT')}`,
        paperRef: paperRef.trim() || undefined,
        dataUrl: processed.dataUrl,
        mimeType: processed.mimeType,
        width: processed.width,
        height: processed.height,
        byteSize: processed.byteSize,
        filter,
        createdAt: Date.now(),
      };
      await db.scannedPages.add(scan);
      playSmemoSound('success');
      onSaved?.(scan);
      onClose();
    } catch {
      setErrorMsg('Errore durante il salvataggio locale.');
    } finally {
      setBusy(false);
    }
  };

  const polygonPoints = corners.map((c) => `${(c.x * 100).toFixed(2)},${(c.y * 100).toFixed(2)}`).join(' ');

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-2 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="smemo-paper-card flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)] shadow-2xl"
      >
        <TricolorBar className="h-[3px]" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--smemo-border)] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#111111]/20 bg-[#FEC502] text-[#111111]">
              <ScanLine className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base uppercase leading-none sm:text-lg">
                Scansiona pagina Smemo
              </h2>
              <p className="mt-0.5 text-[11px] text-[var(--smemo-text-muted)]">
                {step === 'pick' && 'Passo 1/3 · Fotografa o scegli una foto'}
                {step === 'crop' && 'Passo 2/3 · Trascina i 4 angoli del foglio'}
                {step === 'preview' && 'Passo 3/3 · Scegli filtro e salva in locale'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi scanner"
            className="smemo-spring-press rounded-full border border-[var(--smemo-border)] p-1.5 hover:border-[var(--smemo-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {errorMsg && (
            <div className="mb-3 rounded-md border border-[#DA2222]/50 bg-[#DA2222]/10 px-3 py-2 text-xs font-semibold text-[#DA2222]">
              {errorMsg}
            </div>
          )}

          {/* STEP 1: Acquisizione */}
          {step === 'pick' && (
            <div className="smemo-notebook-paper flex flex-col items-center justify-center gap-5 rounded-lg border border-dashed border-[var(--smemo-border-strong)] p-8 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#111111] bg-[#FEC502] text-[#111111] shadow-[3px_3px_0px_#111111]">
                {busy ? <Loader2 className="h-7 w-7 animate-spin" /> : <Camera className="h-7 w-7" />}
              </span>
              <div className="max-w-sm space-y-1.5">
                <h3 className="font-display text-xl uppercase">Dalla carta al digitale</h3>
                <p className="font-hand text-[17px] leading-snug text-[var(--smemo-text-muted)]">
                  Fotografa una pagina della tua agenda a quadretti: la raddrizziamo, la puliamo e
                  la salviamo solo sul tuo dispositivo.
                </p>
              </div>

              <div className="flex w-full max-w-xs flex-col gap-2.5 sm:max-w-sm sm:flex-row sm:justify-center">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => cameraInputRef.current?.click()}
                  className="smemo-pop-btn inline-flex flex-1 items-center justify-center gap-2 bg-[#FEC502] px-4 py-3 text-xs font-black uppercase text-[#111111]"
                >
                  <Camera className="h-4 w-4" />
                  Scatta foto
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => galleryInputRef.current?.click()}
                  className="smemo-spring-press inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-surface-elevated)] px-4 py-3 text-xs font-bold uppercase hover:border-[var(--smemo-ink)]"
                >
                  <ImagePlus className="h-4 w-4 text-[#23B5D7]" />
                  Scegli foto
                </button>
              </div>

              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChosen}
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChosen}
              />
            </div>
          )}

          {/* STEP 2: Ritaglio 4 angoli + Rotazione */}
          {step === 'crop' && rotatedPreviewUrl && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[var(--smemo-text-muted)]">
                  Trascina i 4 pallini gialli sugli angoli della pagina.
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleRotate}
                    className="smemo-spring-press inline-flex items-center gap-1 rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-2.5 py-1.5 text-xs font-semibold hover:border-[var(--smemo-ink)]"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    Ruota 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSmemoSound('pop');
                      setCorners(getDefaultQuadCorners());
                    }}
                    className="smemo-spring-press inline-flex items-center gap-1 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--smemo-text-muted)] hover:border-[var(--smemo-ink)] hover:text-[var(--smemo-text)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                </div>
              </div>

              <div className="flex justify-center rounded-lg border border-[var(--smemo-border)] bg-[#111111]/90 p-3">
                <div
                  ref={cropBoxRef}
                  className="relative inline-block max-h-[54dvh] select-none touch-none"
                >
                  <img
                    src={rotatedPreviewUrl}
                    alt="Anteprima pagina da ritagliare"
                    draggable={false}
                    className="block max-h-[54dvh] max-w-full rounded-sm object-contain"
                  />

                  {/* Contorno quadrilatero SVG */}
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    <polygon
                      points={polygonPoints}
                      fill="rgba(254, 197, 2, 0.14)"
                      stroke="#FEC502"
                      strokeWidth="0.9"
                    />
                  </svg>

                  {/* 4 maniglie touch grandi */}
                  {corners.map((corner, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Angolo ${HANDLE_LABELS[idx]}`}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setActiveHandle(idx);
                      }}
                      onPointerMove={(e) => handlePointerMoveHandle(e, idx)}
                      onPointerUp={(e) => {
                        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                          e.currentTarget.releasePointerCapture(e.pointerId);
                        }
                        setActiveHandle(null);
                      }}
                      onPointerCancel={() => setActiveHandle(null)}
                      style={{
                        left: `${corner.x * 100}%`,
                        top: `${corner.y * 100}%`,
                      }}
                      className={cn(
                        'absolute z-20 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full border-2 border-[#111111] bg-[#FEC502] text-[10px] font-black text-[#111111] shadow-[0_2px_8px_rgba(0,0,0,0.45)] active:scale-110 active:cursor-grabbing',
                        activeHandle === idx && 'scale-110 ring-2 ring-white'
                      )}
                    >
                      {HANDLE_LABELS[idx]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Anteprima raddrizzata + filtri + metadati */}
          {step === 'preview' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={busy}
                      onClick={() => handleChangeFilter(opt.id)}
                      className={cn(
                        'smemo-spring-press rounded-md border px-3 py-1.5 text-xs font-bold transition-colors',
                        filter === opt.id
                          ? 'border-[#111111] bg-[#FEC502] text-[#111111]'
                          : 'border-[var(--smemo-border)] bg-[var(--smemo-bg)] text-[var(--smemo-text-muted)] hover:border-[var(--smemo-ink)]'
                      )}
                      title={opt.desc}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {processed && (
                  <span className="text-[11px] font-semibold text-[var(--smemo-text-muted)]">
                    {processed.width}×{processed.height} ·{' '}
                    {processed.mimeType === 'image/webp' ? 'WebP' : 'JPEG'} ·{' '}
                    ~{formatBytesCompact(processed.byteSize)}
                  </span>
                )}
              </div>

              <div className="flex justify-center rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-4">
                {busy || !processed ? (
                  <div className="flex h-56 flex-col items-center justify-center gap-2 text-xs font-semibold text-[var(--smemo-text-muted)]">
                    <span
                      className="smemo-conic-spin flex h-11 w-11 items-center justify-center rounded-lg"
                      style={{ '--smemo-spin-fill': 'var(--smemo-surface-elevated)' } as React.CSSProperties}
                    >
                      <Sparkles className="h-5 w-5 text-[#E75792]" />
                    </span>
                    <span>Raddrizzamento pagina...</span>
                  </div>
                ) : (
                  <SelectionBoxFrame active badgeText="Scansione" className="rounded-sm bg-white p-1">
                    <img
                      src={processed.dataUrl}
                      alt="Pagina raddrizzata"
                      className="block max-h-[42dvh] max-w-full object-contain"
                    />
                  </SelectionBoxFrame>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1 text-xs font-bold uppercase sm:col-span-2">
                  <span>Titolo scansione</span>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="es. Appunti riunione 19 dic"
                    className="w-full rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-2 text-sm font-normal outline-none focus:border-[#23B5D7]"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold uppercase">
                  <span>Anno Smemo</span>
                  <input
                    type="number"
                    min={1979}
                    max={2100}
                    value={editionYear}
                    onChange={(e) => setEditionYear(e.target.value)}
                    className="w-full rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-2 text-sm font-normal outline-none focus:border-[#FEC502]"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold uppercase sm:col-span-3">
                  <span>Rimando pagina cartacea (opzionale)</span>
                  <input
                    value={paperRef}
                    onChange={(e) => setPaperRef(e.target.value)}
                    placeholder="es. Edizione 2027 · 19 dicembre"
                    className="w-full rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2 text-sm font-normal outline-none focus:border-[#E75792]"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer azioni */}
        <div className="flex items-center justify-between gap-2 border-t border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-4 py-3 sm:px-5">
          {step === 'pick' ? (
            <>
              <span className="text-[11px] font-medium text-[var(--smemo-text-muted)]">
                Elaborazione 100% locale e privata
              </span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[var(--smemo-border-strong)] px-3.5 py-2 text-xs font-bold uppercase"
              >
                Chiudi
              </button>
            </>
          ) : step === 'crop' ? (
            <>
              <button
                type="button"
                onClick={() => setStep('pick')}
                className="rounded-md border border-[var(--smemo-border-strong)] px-3.5 py-2 text-xs font-bold uppercase"
              >
                Cambia foto
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleGoPreview}
                className="smemo-pop-btn inline-flex items-center gap-1.5 bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#111111]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Raddrizza & Anteprima
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => setStep('crop')}
                className="rounded-md border border-[var(--smemo-border-strong)] px-3.5 py-2 text-xs font-bold uppercase"
              >
                ← Ritaglia
              </button>
              <button
                type="button"
                disabled={busy || !processed}
                onClick={handleSave}
                className="smemo-pop-btn inline-flex items-center gap-1.5 bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#111111] disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                Salva pagina
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
