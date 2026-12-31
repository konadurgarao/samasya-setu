import React from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected application error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#17324D] text-white">
          <div className="glass-panel rounded-3xl max-w-lg w-full p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-display font-bold">System Render Interruption</h1>
            <p className="text-sm text-slate-400 mt-2">{this.state.errorMessage}</p>
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                onClick={() => window.location.reload()}
                className="smart-btn-primary text-sm"
              >
                <RefreshCw className="w-4 h-4" />
                Reload Platform
              </button>
              <a
                href="/"
                className="px-4 py-2.5 rounded-xl border border-[#287C78]/25 text-sm text-[#287C78] hover:bg-[#287C78] inline-flex items-center gap-2"
              >
                <Home className="w-4 h-4" />
                Home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
