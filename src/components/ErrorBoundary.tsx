import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Ocorreu um erro inesperado na interface.',
    };
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Error captured by ErrorBoundary state for safe user recovery UI
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetDemoData = () => {
    try {
      const keysToClear = Object.keys(localStorage).filter((k) => k.startsWith('jam_'));
      keysToClear.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage access errors
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center px-4 py-12 bg-app text-primary">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-theme p-6 sm:p-8 text-center space-y-5 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-2">
              <h2 className="font-sans text-xl font-extrabold text-primary">
                Algo correu mal ao apresentar esta página
              </h2>
              <p className="font-sans text-sm text-secondary leading-relaxed">
                Pode tentar recarregar a aplicação ou repor os dados locais de demonstração caso exista algum estado guardado inválido.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="btn-accent flex-1 min-h-[44px] px-4 py-2.5 rounded-xl font-sans text-sm inline-flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Recarregar
              </button>
              <button
                type="button"
                onClick={this.handleResetDemoData}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-sm font-bold text-primary inline-flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4 text-[#FF7900]" />
                Repor Dados Demo
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
