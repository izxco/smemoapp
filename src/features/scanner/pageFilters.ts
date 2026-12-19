import type { ScanFilterMode } from '@/core/db/types';

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

/**
 * Calcola percentili bassi/alti sulla luminanza (campionati per velocità) per auto-livelli morbidi.
 */
function estimateLuminanceBounds(data: Uint8ClampedArray): { low: number; high: number } {
  const hist = new Uint32Array(256);
  const step = Math.max(4, Math.floor(data.length / (4 * 40000)) * 4);
  let samples = 0;

  for (let i = 0; i < data.length; i += step) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    hist[lum]++;
    samples++;
  }

  const lowTarget = samples * 0.015;
  const highTarget = samples * 0.96;

  let acc = 0;
  let low = 12;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= lowTarget) {
      low = v;
      break;
    }
  }

  acc = 0;
  let high = 240;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= highTarget) {
      high = v;
      break;
    }
  }

  if (high - low < 40) return { low: 0, high: 255 };
  return { low, high };
}

/**
 * Applica un filtro ottimizzato per pagine cartacee a quadretti Smemoranda.
 * - `original`: invariata.
 * - `clean` (default): auto-livelli + leggero contrasto preservando colori e quadretti.
 * - `bw`: bianco e nero nitido ad alto contrasto per appunti fitti a penna.
 */
export function applyScanFilter(
  sourceCanvas: HTMLCanvasElement,
  mode: ScanFilterMode
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = sourceCanvas.width;
  out.height = sourceCanvas.height;
  const ctx = out.getContext('2d');
  if (!ctx) return sourceCanvas;

  ctx.drawImage(sourceCanvas, 0, 0);
  if (mode === 'original') return out;

  const img = ctx.getImageData(0, 0, out.width, out.height);
  const data = img.data;
  const { low, high } = estimateLuminanceBounds(data);
  const range = Math.max(40, high - low);

  if (mode === 'clean') {
    for (let i = 0; i < data.length; i += 4) {
      let r = ((data[i] - low) / range) * 255;
      let g = ((data[i + 1] - low) / range) * 255;
      let b = ((data[i + 2] - low) / range) * 255;

      // Leggera spinta sul contrasto senza distruggere quadretti o evidenziatori
      r = (r - 128) * 1.12 + 132;
      g = (g - 128) * 1.12 + 132;
      b = (b - 128) * 1.12 + 132;

      data[i] = clampByte(r);
      data[i + 1] = clampByte(g);
      data[i + 2] = clampByte(b);
    }
  } else {
    // 'bw': bianco e nero nitido per fogli di testo
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      let v = ((lum - low) / range) * 255;
      // Curva a S morbida per sbiancare il fondo e scurire l'inchiostro
      v = (v - 148) * 1.65 + 158;
      const byte = clampByte(v);
      data[i] = byte;
      data[i + 1] = byte;
      data[i + 2] = byte;
    }
  }

  ctx.putImageData(img, 0, 0);
  return out;
}

/**
 * Comprime il canvas in WebP (se supportato dal browser) o JPEG con calcolo esatto della dimensione in byte.
 */
export function compressCanvas(
  canvas: HTMLCanvasElement,
  quality = 0.8
): { dataUrl: string; mimeType: 'image/webp' | 'image/jpeg'; byteSize: number } {
  const webpUrl = canvas.toDataURL('image/webp', quality);
  const supportsWebp = webpUrl.startsWith('data:image/webp');
  const dataUrl = supportsWebp ? webpUrl : canvas.toDataURL('image/jpeg', quality);
  const mimeType: 'image/webp' | 'image/jpeg' = supportsWebp ? 'image/webp' : 'image/jpeg';

  const base64Idx = dataUrl.indexOf(',');
  const base64Len = base64Idx >= 0 ? dataUrl.length - base64Idx - 1 : dataUrl.length;
  const byteSize = Math.round((base64Len * 3) / 4);

  return { dataUrl, mimeType, byteSize };
}
