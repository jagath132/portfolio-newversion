import { Component, StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import './portfolio.css';
import { PortfolioProvider } from './context/PortfolioContext';

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) {
      return (
        <main className="min-h-screen bg-slate-950 p-8 text-slate-100">
          <h1 className="text-xl font-bold">The portfolio could not load</h1>
          <a href="/" className="mt-4 inline-block text-cyan-300 underline">Reload portfolio</a>
        </main>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><ErrorBoundary><PortfolioProvider><App /></PortfolioProvider></ErrorBoundary></StrictMode>,
);

