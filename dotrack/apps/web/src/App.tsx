import { BrowserRouter } from 'react-router-dom';
import AppRouter from './router';
import { Component, type ReactNode } from 'react';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';

class ErrorBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null };
  static getDerivedStateFromError(e: Error) { return { error: e.message + '\n' + e.stack }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 32, fontFamily: 'monospace', color: 'red', whiteSpace: 'pre-wrap' }}>
          <h2>App crashed — check console for details</h2>
          <pre>{this.state.error}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// Inner component — hooks are always called unconditionally
function InnerApp() {
  useKeyboardShortcuts(); // guard inside the hook, not here
  return <AppRouter />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <InnerApp />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
