import React from 'react';
import { FIRESTORE_UPGRADE_URL, isQuotaExceededError } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let parsedMsg = this.state.message;
      let rawError = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed.error) {
          rawError = parsed.error;
          parsedMsg = `${parsed.error} (${parsed.operationType || 'operation'} on ${parsed.path || 'unknown'})`;
        }
      } catch {
        // plain error message
      }

      const quotaHit = isQuotaExceededError(rawError);
      const offlineHit =
        rawError.toLowerCase().includes('client is offline') ||
        rawError.toLowerCase().includes('unavailable');

      return (
        <div className="min-h-screen bg-[#07080D] text-[#F4F6FB] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#10121C] border border-white/10 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              {quotaHit
                ? 'Daily Sync Limit Reached'
                : offlineHit
                ? 'Connection Lost'
                : 'Session Interrupted'}
            </h2>
            <p className="text-sm text-[#9AA4B8] leading-relaxed">
              {quotaHit
                ? 'This project hit its daily Firestore usage limit. Free quotas reset automatically at midnight Pacific time, or you can upgrade the database plan to resume immediately.'
                : offlineHit
                ? 'Unable to reach Firebase right now. Check your network connection and reload to continue syncing.'
                : parsedMsg}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-[#5B7CFF] hover:bg-[#4969F5] text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap"
              >
                Reload Application
              </button>
              {quotaHit && (
                <a
                  href={FIRESTORE_UPGRADE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/15 text-white text-sm font-medium rounded-xl transition-colors whitespace-nowrap"
                >
                  Open Firebase Console
                </a>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
