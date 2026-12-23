"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { error: Error | null };

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return <RecoveryFallback message={this.state.error.message} onReload={() => window.location.reload()} />;
  }
}

export function RecoveryFallback({ message, onReload }: { message?: string; onReload: () => void }) {
  return (
    <main className="earthlens-app" role="alert" translate="no">
      <section className="chart-state chart-error" style={{ margin: "48px auto", maxWidth: 560, padding: 24 }}>
        <h1>This page could not stay in sync</h1>
        <p>The screen hit a browser display error and stopped updating. Reload to continue.</p>
        {message ? <p>{message}</p> : null}
        <button type="button" className="button-primary" onClick={onReload}>Reload</button>
      </section>
    </main>
  );
}
