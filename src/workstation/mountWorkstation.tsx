import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { WorkstationApp } from './WorkstationApp';
import './workstation.css';
import type { StudentSession } from './types';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class WorkstationErrorBoundary extends React.Component<
  { children: React.ReactNode; onLogout: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected workstation error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Workstation boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
            color: '#f8fafc',
            background: '#050b18',
          }}
        >
          <div
            style={{
              maxWidth: '28rem',
              width: '100%',
              padding: '1.5rem',
              borderRadius: '1rem',
              border: '1px solid rgba(148, 226, 255, 0.28)',
              background: 'rgba(10, 22, 46, 0.9)',
            }}
          >
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              Something went wrong
            </h2>
            <p style={{ fontSize: '0.875rem', opacity: 0.85, marginBottom: '1rem' }}>
              Your workspace encountered an unexpected error. Try reloading or returning to sign in.
            </p>
            <div style={{ display: 'flex', gap: '0.625rem' }}>
              <button
                type="button"
                className="ws-btn ws-btn-primary"
                onClick={() => this.setState({ hasError: false, message: '' })}
              >
                Retry
              </button>
              <button
                type="button"
                className="ws-btn ws-btn-ghost"
                onClick={this.props.onLogout}
              >
                Back to Sign In
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

let workstationRoot: Root | null = null;

export function mountStudentWorkstation(
  container: HTMLElement,
  student: StudentSession,
  onLogout: () => void
): void {
  if (!workstationRoot) {
    workstationRoot = createRoot(container);
  }
  workstationRoot.render(
    <React.StrictMode>
      <WorkstationErrorBoundary onLogout={onLogout}>
        <WorkstationApp student={student} onLogout={onLogout} />
      </WorkstationErrorBoundary>
    </React.StrictMode>
  );
}

export function unmountStudentWorkstation(): void {
  if (workstationRoot) {
    workstationRoot.unmount();
    workstationRoot = null;
  }
}
