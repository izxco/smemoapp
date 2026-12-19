import { describe, expect, it } from 'vitest';
import {
  applyHomography,
  computeOutputDimensions,
  getDefaultQuadCorners,
  invert3x3,
  solveHomography,
  type Point2D,
} from './perspectiveTransform';

describe('perspectiveTransform', () => {
  it('computes an identity homography when source and destination match', () => {
    const quad: [Point2D, Point2D, Point2D, Point2D] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 140 },
      { x: 0, y: 140 },
    ];
    const h = solveHomography(quad, quad);
    expect(h).not.toBeNull();
    for (const pt of quad) {
      const mapped = applyHomography(h!, pt);
      expect(mapped.x).toBeCloseTo(pt.x, 3);
      expect(mapped.y).toBeCloseTo(pt.y, 3);
    }
  });

  it('maps a trapezoid accurately onto a rectangle', () => {
    const src: [Point2D, Point2D, Point2D, Point2D] = [
      { x: 120, y: 80 },
      { x: 880, y: 60 },
      { x: 960, y: 1280 },
      { x: 40, y: 1260 },
    ];
    const dst: [Point2D, Point2D, Point2D, Point2D] = [
      { x: 0, y: 0 },
      { x: 800, y: 0 },
      { x: 800, y: 1200 },
      { x: 0, y: 1200 },
    ];

    const h = solveHomography(src, dst);
    expect(h).not.toBeNull();

    for (let i = 0; i < 4; i++) {
      const mapped = applyHomography(h!, src[i]);
      expect(mapped.x).toBeCloseTo(dst[i].x, 2);
      expect(mapped.y).toBeCloseTo(dst[i].y, 2);
    }
  });

  it('inverts a 3x3 matrix and handles singular matrices', () => {
    const m = [2, 1, 0, 0, 3, 4, 1, 0, 2];
    const inv = invert3x3(m);
    expect(inv).not.toBeNull();

    // Product M * inv should equal Identity 3x3
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const val =
          m[r * 3] * inv![c] + m[r * 3 + 1] * inv![3 + c] + m[r * 3 + 2] * inv![6 + c];
        expect(val).toBeCloseTo(r === c ? 1 : 0, 6);
      }
    }

    expect(invert3x3([1, 2, 3, 2, 4, 6, 3, 6, 9])).toBeNull();
  });

  it('caps output dimensions at maxSide while preserving aspect ratio', () => {
    const dims = computeOutputDimensions(getDefaultQuadCorners(), 3000, 4000, 1500);
    expect(dims.height).toBe(1500);
    expect(dims.width).toBe(1125);
  });
});
