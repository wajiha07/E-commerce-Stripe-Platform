import { Component, type ErrorInfo, type ReactNode } from 'react';

type State = { error: Error | null };

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="container empty-state" role="alert" style={{ minHeight: '60vh', alignContent: 'center' }}>
        <p className="badge">Something went wrong</p>
        <h2>We hit an unexpected snag</h2>
        <p className="muted">Please refresh the page. If it keeps happening, contact our team.</p>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <button className="btn" onClick={() => window.location.reload()}>
            Refresh page
          </button>
          <a className="btn btn-outline" href="/">
            Go home
          </a>
        </div>
      </div>
    );
  }
}
