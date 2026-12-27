import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { SmemoBulbIcon } from '@/shared/components/brand/BrandAssets';
import { playSmemoSound } from '@/core/platform/smemoSounds';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'smemo_pwa_install_dismissed_at';
const DISMISS_COOLDOWN_MS = 1000 * 60 * 60 * 24 * 7; // 7 giorni

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return true;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function isIosSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIos && isSafari;
}

function isRecentlyDismissed(): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

interface PwaInstallPromptProps {
  /** Nasconde il banner finché l'onboarding o la splash sono aperti */
  enabled: boolean;
}

export const PwaInstallPrompt: React.FC<PwaInstallPromptProps> = ({ enabled }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(() => isRecentlyDismissed());

  useEffect(() => {
    if (typeof window === 'undefined' || isStandaloneMode()) return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
      setShowIosGuide(false);
      setDismissed(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    if (isIosSafari() && !isRecentlyDismissed()) {
      const timer = window.setTimeout(() => setShowIosGuide(true), 2500);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
        window.removeEventListener('appinstalled', handleInstalled);
      };
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleDismiss = () => {
    playSmemoSound('pop');
    setDismissed(true);
    setShowIosGuide(false);
    setDeferredPrompt(null);
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore storage errors in private mode
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    playSmemoSound('pop');
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      playSmemoSound('success');
      setDismissed(true);
    }
    setDeferredPrompt(null);
  };

  if (!enabled || dismissed || isStandaloneMode()) return null;
  if (!deferredPrompt && !showIosGuide) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[max(12px,env(safe-area-inset-top))] z-[70] flex justify-center px-3 lg:top-auto lg:right-5 lg:bottom-5 lg:left-auto lg:justify-end"
    >
      <div className="smemo-glass-card-strong pointer-events-auto flex w-full max-w-[360px] items-center gap-3 rounded-[22px] px-3.5 py-2.5 text-[var(--smemo-text)] shadow-[0_14px_34px_rgba(0,0,0,0.14)]">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEC502] p-1.5 shadow-xs">
          <SmemoBulbIcon className="h-full w-full" color="#111111" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-bold leading-tight">
            Installa SMEMO
          </div>
          {deferredPrompt ? (
            <p className="truncate text-[11px] text-[var(--smemo-text-muted)]">
              Accesso rapido offline dalla schermata Home
            </p>
          ) : (
            <p className="flex items-center gap-1 truncate text-[11px] text-[var(--smemo-text-muted)]">
              <span>Tocca</span>
              <Share className="inline h-3 w-3 shrink-0" />
              <span>Condividi → Aggiungi a Home</span>
            </p>
          )}
        </div>

        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#111111] px-3 py-1.5 text-[11px] font-bold text-white transition active:scale-95 dark:bg-[#FEC502] dark:text-[#111111]"
          >
            <Download className="h-3.5 w-3.5" />
            Installa
          </button>
        )}

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Chiudi avviso installazione"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--smemo-text-muted)] transition hover:bg-black/[0.06] hover:text-[var(--smemo-text)] dark:hover:bg-white/[0.1]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
