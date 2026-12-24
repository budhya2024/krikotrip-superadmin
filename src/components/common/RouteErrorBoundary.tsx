import React from 'react';
import { isRouteErrorResponse, useRouteError, useNavigate } from 'react-router-dom';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { ErrorState } from './StateViews';

const describeRouteError = (error: unknown): { statusText: string; message: string } => {
  const fallbackMessage = 'An unexpected error occurred.';
  if (isRouteErrorResponse(error)) {
    return {
      statusText: `${error.status} ${error.statusText}`,
      message: error.data?.message || error.statusText || fallbackMessage,
    };
  }
  if (error instanceof Error) {
    return { statusText: 'Error', message: error.message };
  }
  return { statusText: 'Error', message: fallbackMessage };
};

export const RouteErrorBoundary: React.FC = () => {
  const error = useRouteError();
  const navigate = useNavigate();
  const { statusText, message } = describeRouteError(error);

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-slate-100/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="max-w-md w-full rounded-[4px] border shadow-xs p-6 text-center bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <div className="mx-auto w-10 h-10 rounded-[4px] bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-4">
          <AlertTriangle className="w-5 h-5" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-1">
          {statusText}
        </p>
        <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white mb-1.5">Something went wrong</h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-5 break-words">{message}</p>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-[4px] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            Return Home
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2 text-xs sm:text-sm font-semibold rounded-[4px] bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Reload Page
          </button>
        </div>
      </div>
    </div>
  );
};

interface ViewErrorBoundaryProps {
  children: React.ReactNode;
  viewName?: string;
}

interface ViewErrorBoundaryState {
  error: Error | null;
}

export class ViewErrorBoundary extends React.Component<ViewErrorBoundaryProps, ViewErrorBoundaryState> {
  state: ViewErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ViewErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Unhandled view error caught by ViewErrorBoundary:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (error) {
      return (
        <div className="w-full rounded-[4px] border shadow-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <ErrorState
            title={`Failed to render ${this.props.viewName || 'section'}`}
            message={error.message || 'An unexpected error occurred in this view.'}
            onRetry={this.handleReset}
          />
        </div>
      );
    }

    return this.props.children;
  }
}
