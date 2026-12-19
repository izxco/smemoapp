/**
 * Solver puro TypeScript per omografia proiettiva 3×3 (4 angoli reali) su Canvas 2D.
 * Zero dipendenze esterne, 100% offline.
 */

export interface Point2D {
  x: number;
  y: number;
}

/** Ordine: Top-Left, Top-Right, Bottom-Right, Bottom-Left (coordinate normalizzate 0..1) */
export type QuadCorners = [Point2D, Point2D, Point2D, Point2D];

export type QuarterRotation = 0 | 90 | 180 | 270;

export function getDefaultQuadCorners(): QuadCorners {
  return [
    { x: 0.06, y: 0.06 },
    { x: 0.94, y: 0.06 },
    { x: 0.94, y: 0.94 },
    { x: 0.06, y: 0.94 },
  ];
}

export function clampNormalized(val: number): number {
  return Math.max(0.01, Math.min(0.99, val));
}

function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Calcola larghezza e altezza del rettangolo raddrizzato preservando le proporzioni
 * reali del foglio fotografato e limitando il lato lungo a `maxSide`.
 */
export function computeOutputDimensions(
  quad: QuadCorners,
  srcW: number,
  srcH: number,
  maxSide = 1500
): { width: number; height: number } {
  const px: Point2D[] = quad.map((p) => ({ x: p.x * srcW, y: p.y * srcH }));
  const topW = dist(px[0], px[1]);
  const bottomW = dist(px[3], px[2]);
  const leftH = dist(px[0], px[3]);
  const rightH = dist(px[1], px[2]);

  const rawW = Math.max(1, (topW + bottomW) / 2);
  const rawH = Math.max(1, (leftH + rightH) / 2);

  const longest = Math.max(rawW, rawH);
  const scale = longest > maxSide ? maxSide / longest : 1;

  return {
    width: Math.max(64, Math.round(rawW * scale)),
    height: Math.max(64, Math.round(rawH * scale)),
  };
}

/**
 * Risolve un sistema lineare 8×8 tramite eliminazione di Gauss con pivoting parziale.
 */
function solveLinear8x8(matrix: number[][], rhs: number[]): number[] | null {
  const n = 8;
  const a = matrix.map((row, i) => [...row, rhs[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(a[col][col]);
    for (let row = col + 1; row < n; row++) {
      const val = Math.abs(a[row][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = row;
      }
    }
    if (maxAbs < 1e-10) return null;

    if (pivotRow !== col) {
      const tmp = a[col];
      a[col] = a[pivotRow];
      a[pivotRow] = tmp;
    }

    const pivot = a[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = a[row][col] / pivot;
      for (let j = col; j <= n; j++) {
        a[row][j] -= factor * a[col][j];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = a[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= a[i][j] * x[j];
    }
    x[i] = sum / a[i][i];
  }
  return x;
}

/**
 * Calcola la matrice omografica 3×3 `H` che mappa `srcPts` -> `dstPts` (row-major, h22 = 1).
 */
export function solveHomography(
  srcPts: [Point2D, Point2D, Point2D, Point2D],
  dstPts: [Point2D, Point2D, Point2D, Point2D]
): number[] | null {
  const a: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const { x, y } = srcPts[i];
    const { x: u, y: v } = dstPts[i];
    a.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    a.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }

  const solved = solveLinear8x8(a, b);
  if (!solved) return null;
  return [...solved, 1];
}

export function applyHomography(h: number[], pt: Point2D): Point2D {
  const w = h[6] * pt.x + h[7] * pt.y + h[8];
  if (Math.abs(w) < 1e-10) return { x: 0, y: 0 };
  return {
    x: (h[0] * pt.x + h[1] * pt.y + h[2]) / w,
    y: (h[3] * pt.x + h[4] * pt.y + h[5]) / w,
  };
}

export function invert3x3(m: number[]): number[] | null {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const D = -(b * i - c * h);
  const E = a * i - c * g;
  const F = -(a * h - b * g);
  const G = b * f - c * e;
  const H = -(a * f - c * d);
  const I = a * e - b * d;

  const det = a * A + b * B + c * C;
  if (Math.abs(det) < 1e-12) return null;
  const invDet = 1 / det;

  return [
    A * invDet,
    D * invDet,
    G * invDet,
    B * invDet,
    E * invDet,
    H * invDet,
    C * invDet,
    F * invDet,
    I * invDet,
  ];
}

/**
 * Disegna l'immagine sorgente ruotata di `rotationDeg` su un canvas di lavoro limitato a `workMaxSide`.
 */
export function renderRotatedSourceCanvas(
  img: HTMLImageElement,
  rotationDeg: QuarterRotation,
  workMaxSide = 1800
): HTMLCanvasElement {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  const scale = Math.max(natW, natH) > workMaxSide ? workMaxSide / Math.max(natW, natH) : 1;
  const drawW = Math.max(1, Math.round(natW * scale));
  const drawH = Math.max(1, Math.round(natH * scale));

  const swapped = rotationDeg === 90 || rotationDeg === 270;
  const canvas = document.createElement('canvas');
  canvas.width = swapped ? drawH : drawW;
  canvas.height = swapped ? drawW : drawH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  return canvas;
}

/**
 * Esegue il raddrizzamento prospettico (inverse homography + bilinear interpolation)
 * dal canvas sorgente già ruotato verso un nuovo canvas rettangolare.
 */
export function warpPerspectiveFromCanvas(
  srcCanvas: HTMLCanvasElement,
  quad: QuadCorners,
  maxSide = 1500
): HTMLCanvasElement {
  const srcW = srcCanvas.width;
  const srcH = srcCanvas.height;
  const { width: dstW, height: dstH } = computeOutputDimensions(quad, srcW, srcH, maxSide);

  const dstCanvas = document.createElement('canvas');
  dstCanvas.width = dstW;
  dstCanvas.height = dstH;

  const srcCtx = srcCanvas.getContext('2d');
  const dstCtx = dstCanvas.getContext('2d');
  if (!srcCtx || !dstCtx) return dstCanvas;

  const srcPts: [Point2D, Point2D, Point2D, Point2D] = [
    { x: quad[0].x * (srcW - 1), y: quad[0].y * (srcH - 1) },
    { x: quad[1].x * (srcW - 1), y: quad[1].y * (srcH - 1) },
    { x: quad[2].x * (srcW - 1), y: quad[2].y * (srcH - 1) },
    { x: quad[3].x * (srcW - 1), y: quad[3].y * (srcH - 1) },
  ];

  const dstPts: [Point2D, Point2D, Point2D, Point2D] = [
    { x: 0, y: 0 },
    { x: dstW - 1, y: 0 },
    { x: dstW - 1, y: dstH - 1 },
    { x: 0, y: dstH - 1 },
  ];

  // Calcoliamo direttamente H inversa: dst -> src
  const invH = solveHomography(dstPts, srcPts);
  if (!invH) {
    dstCtx.drawImage(srcCanvas, 0, 0, dstW, dstH);
    return dstCanvas;
  }

  const srcData = srcCtx.getImageData(0, 0, srcW, srcH).data;
  const dstImg = dstCtx.createImageData(dstW, dstH);
  const dstData = dstImg.data;

  const [h0, h1, h2, h3, h4, h5, h6, h7, h8] = invH;
  const maxX = srcW - 1;
  const maxY = srcH - 1;

  for (let y = 0; y < dstH; y++) {
    const rowX = h1 * y + h2;
    const rowY = h4 * y + h5;
    const rowW = h7 * y + h8;
    let outIdx = y * dstW * 4;

    for (let x = 0; x < dstW; x++) {
      const w = h6 * x + rowW;
      const sx = (h0 * x + rowX) / w;
      const sy = (h3 * x + rowY) / w;

      if (sx >= 0 && sx <= maxX && sy >= 0 && sy <= maxY) {
        const x0 = Math.floor(sx);
        const y0 = Math.floor(sy);
        const x1 = x0 < maxX ? x0 + 1 : x0;
        const y1 = y0 < maxY ? y0 + 1 : y0;
        const fx = sx - x0;
        const fy = sy - y0;

        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;

        const i00 = (y0 * srcW + x0) * 4;
        const i10 = (y0 * srcW + x1) * 4;
        const i01 = (y1 * srcW + x0) * 4;
        const i11 = (y1 * srcW + x1) * 4;

        dstData[outIdx] =
          srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11;
        dstData[outIdx + 1] =
          srcData[i00 + 1] * w00 +
          srcData[i10 + 1] * w10 +
          srcData[i01 + 1] * w01 +
          srcData[i11 + 1] * w11;
        dstData[outIdx + 2] =
          srcData[i00 + 2] * w00 +
          srcData[i10 + 2] * w10 +
          srcData[i01 + 2] * w01 +
          srcData[i11 + 2] * w11;
        dstData[outIdx + 3] = 255;
      } else {
        dstData[outIdx] = 255;
        dstData[outIdx + 1] = 255;
        dstData[outIdx + 2] = 255;
        dstData[outIdx + 3] = 255;
      }
      outIdx += 4;
    }
  }

  dstCtx.putImageData(dstImg, 0, 0);
  return dstCanvas;
}
