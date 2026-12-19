import React, { useEffect, useState } from 'react';

interface ClickBurstItem {
  id: number;
  x: number;
  y: number;
  baseAngle: number;
}

const STAR_COLORS = ['#FEC502', '#23B5D7', '#E75792', '#FEC502'];
const MAX_ACTIVE_BURSTS = 5;
const BURST_DURATION_MS = 380;

/**
 * Click Starburst globale ispirato a `.cq_click_effect` di caffe.design/quizzone:
 * 4 micro-stelline SMEMO esplodono radialmente dal punto cliccato/toccato per 350ms.
 * Totalmente non-bloccante (`pointer-events-none`) e disattivato se `prefers-reduced-motion`.
 */
export const GlobalClickStarburst: React.FC = () => {
  const [bursts, setBursts] = useState<ClickBurstItem[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let nextId = 1;
    const timers: number[] = [];

    const handlePointerDown = (e: PointerEvent) => {
      if (reducedMq.matches) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      const id = nextId++;
      const burst: ClickBurstItem = {
        id,
        x: e.clientX,
        y: e.clientY,
        baseAngle: Math.floor(Math.random() * 60),
      };

      setBursts((prev) => [...prev.slice(-(MAX_ACTIVE_BURSTS - 1)), burst]);

      const timer = window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, BURST_DURATION_MS);
      timers.push(timer);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  if (bursts.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[180] overflow-hidden"
    >
      {bursts.map((burst) => (
        <div
          key={burst.id}
          className="absolute"
          style={{ left: burst.x, top: burst.y }}
        >
          {STAR_COLORS.map((color, idx) => {
            const angle = burst.baseAngle + idx * 90;
            const distance = idx % 2 === 0 ? 28 : 22;
            const size = idx % 2 === 0 ? 13 : 10;
            return (
              <svg
                key={idx}
                viewBox="0 0 24 24"
                className="smemo-click-star absolute top-0 left-0"
                style={
                  {
                    width: size,
                    height: size,
                    '--r': `${angle}deg`,
                    '--d': `${distance}px`,
                  } as React.CSSProperties
                }
              >
                <path
                  d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z"
                  fill={color}
                  stroke="#111111"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            );
          })}
        </div>
      ))}
    </div>
  );
};
