import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let display = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(display) as { error?: string; operationType?: string; path?: string };
      if (parsed && typeof parsed === 'object' && parsed.error) {
        display = `${parsed.error}${parsed.path ? ` (${parsed.operationType ?? 'op'} at ${parsed.path})` : ''}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: display };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-stone-950 p-6 text-stone-100">
          <div className="max-w-md rounded-2xl border border-white/12 bg-stone-900 p-6 shadow-xl">
            <h1 className="font-serif text-2xl font-medium text-stone-50">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-stone-400 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-300 transition-colors cursor-pointer"
            >
              Reload Exhibition
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
