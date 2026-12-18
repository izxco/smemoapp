import React from 'react';
import { RotateCcw } from 'lucide-react';
import { SmemoBulbIcon } from '@/shared/components/brand/BrandAssets';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="smemo-pop-card mx-auto my-12 flex max-w-lg flex-col items-center gap-4 rounded-2xl bg-[var(--smemo-surface-elevated)] p-8 text-center">
          <SmemoBulbIcon className="h-12 w-12" />
          <h2 className="font-display text-xl uppercase text-[#DA2222]">
            E SE IL PROBLEMA FOSSI TU? (Scherzo, è un bug!)
          </h2>
          <p className="text-xs text-[var(--smemo-text-muted)]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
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
