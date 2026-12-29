import { Component, type ReactNode } from "react";

export function Spinner() {
  return (
    <div className="flex min-h-screen justify-center py-24">
      <div
        role="status"
        aria-label="Loading"
        className="h-8 w-8 animate-spin rounded-full border-2 border-amber-500 border-t-transparent"
      />
    </div>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <h2 className="text-lg font-semibold text-stone-900">Something went wrong</h2>
      <p className="text-sm text-stone-500">The content did not load</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-lg bg-stone-900 px-4 py-2 text-sm text-white transition hover:bg-stone-800"
      >
        Try again
      </button>
    </div>
  );
}

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    const { children, fallback = <LoadError onRetry={() => location.reload()} /> } = this.props;
    return this.state.failed ? fallback : children;
  }
}
