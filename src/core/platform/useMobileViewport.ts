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
