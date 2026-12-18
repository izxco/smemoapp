/**
 * Platform adapter per aprire link esterni dello store Smemoranda.
 * In Web/PWA apre una nuova scheda del browser di sistema (garantendo cookie, carrello e Apple/Google Pay).
 * In Fase 2 (Capacitor iOS/Android) questo adapter userà `@capacitor/browser`
 * (SFSafariViewController / Chrome Custom Tabs) per restare nativamente in-app.
 */
export function openExternalUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const opened = window.open(url, '_blank', 'noopener,noreferrer');
  if (!opened) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  }
}
