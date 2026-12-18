import { useEffect, useState } from 'react';

/**
 * Rileva l'apertura della tastiera virtuale su smartphone (iOS Safari / Android Chrome / WebView)
 * usando VisualViewport API, così da nascondere la bottom nav e adattare lo spazio utile.
 */
export function useKeyboardOpen(): boolean {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const handleResize = () => {
      const heightDiff = window.innerHeight - vv.height;
      // Soglia > 140px indica ragionevolmente la tastiera virtuale aperta su mobile
      setKeyboardOpen(window.innerWidth < 1024 && heightDiff > 140);
    };

    vv.addEventListener('resize', handleResize);
    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      vv.removeEventListener('resize', handleResize);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return keyboardOpen;
}

/**
 * Restituisce true quando il viewport corrisponde al breakpoint desktop (`>= 1024px`, Tailwind `lg`).
 */
export function useIsDesktopViewport(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}
