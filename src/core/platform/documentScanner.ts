import type { ScanFilterMode } from '@/core/db/types';

/**
 * Platform adapter per la cattura e scansione di pagine dell'agenda cartacea.
 * - Web / PWA (v1): usa `<input type="file" accept="image/*" capture="environment">`
 *   abbinato a Canvas 2D (omografia 4 angoli reale + filtri pagina a quadretti + JPEG/WebP).
 * - Capacitor iOS / Android (Fase 2): questo è l'unico punto da sostituire con
 *   `@capgo/capacitor-document-scanner` (Apple VisionKit / Google ML Kit Document Scanner),
 *   mantenendo invariati IndexedDB, Smemo Note, Smemo Archivio e backup `.smemo.json`.
 */

export type ScannerProviderMode = 'web' | 'native';

export interface ScannedPageResult {
  dataUrl: string;
  width: number;
  height: number;
  mimeType: 'image/webp' | 'image/jpeg';
  byteSize: number;
  filter: ScanFilterMode;
}

export function getScannerProviderMode(): ScannerProviderMode {
  return 'web';
}

export function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Impossibile leggere il file immagine.'));
      }
    };
    reader.onerror = () => reject(new Error('Errore durante la lettura della foto.'));
    reader.readAsDataURL(file);
  });
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Impossibile decodificare l’immagine selezionata.'));
    img.src = src;
  });
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  link.click();
}
