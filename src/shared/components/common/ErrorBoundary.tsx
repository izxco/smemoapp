import React from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { SmemoBulbIcon } from '@/shared/components/brand/BrandAssets';

interface State {
  hasError: boolean;
  message: string;
  isChunkError: boolean;
}

function isStaleChunkError(message: string): boolean {
  return (
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('Importing a module script failed') ||
    message.includes('ChunkLoadError')
  );
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isChunkError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    const message = error.message || '';
    return {
      hasError: true,
      message,
      isChunkError: isStaleChunkError(message),
    };
  }

  private handleHardReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update()));
      }
    } catch {
      // ignora errori di rete offline
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.state.isChunkError) {
        return (
          <div className="smemo-pop-card mx-auto my-12 flex max-w-lg flex-col items-center gap-4 rounded-2xl bg-[var(--smemo-surface-elevated)] p-8 text-center">
            <SmemoBulbIcon className="h-12 w-12" />
            <h2 className="font-display text-xl uppercase text-[var(--smemo-text)]">
              Nuova versione disponibile
            </h2>
            <p className="text-xs text-[var(--smemo-text-muted)]">
              SMEMO è stato aggiornato: ricarica la pagina per aprire l’ultima versione del modulo.
            </p>
            <button
              type="button"
              onClick={() => void this.handleHardReload()}
              className="smemo-pop-btn inline-flex items-center gap-2 bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#080808]"
            >
              <RefreshCw className="h-4 w-4" />
              Aggiorna SMEMO
            </button>
          </div>
        );
      }

      return (
        <div className="smemo-pop-card mx-auto my-12 flex max-w-lg flex-col items-center gap-4 rounded-2xl bg-[var(--smemo-surface-elevated)] p-8 text-center">
          <SmemoBulbIcon className="h-12 w-12" />
          <h2 className="font-display text-xl uppercase text-[#DA2222]">
            E SE IL PROBLEMA FOSSI TU? (Scherzo, è un bug!)
          </h2>
          <p className="text-xs text-[var(--smemo-text-muted)]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '', isChunkError: false })}
            className="smemo-pop-btn inline-flex items-center gap-2 bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#080808]"
          >
            <RotateCcw className="h-4 w-4" />
            Ricarica modulo
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
