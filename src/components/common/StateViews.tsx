import React from 'react';
import { AlertTriangle, FolderOpen, Loader2, RefreshCw } from 'lucide-react';

const primaryButtonClass =
  'inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-[4px] bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer';

interface LoadingStateProps {
  message?: string;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Loading...',
  className = 'py-16',
}) => (
  <div
    role="status"
    aria-live="polite"
    className={`w-full flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400 ${className}`}
  >
    <Loader2 className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
    <span className="text-xs font-semibold">{message}</span>
  </div>
);

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'No items found',
  description = 'There are no records to display at this time.',
  actionLabel,
  onAction,
  icon,
  className = 'py-12',
}) => (
  <div className={`w-full flex flex-col items-center justify-center text-center px-4 text-slate-400 ${className}`}>
    <span className="mb-2 text-slate-300 dark:text-slate-700 [&>svg]:w-10 [&>svg]:h-10">
      {icon || <FolderOpen aria-hidden="true" />}
    </span>
    <p className="font-semibold text-base text-slate-600 dark:text-slate-300">{title}</p>
    <p className="text-xs text-slate-400 mt-1 max-w-sm">{description}</p>
    {actionLabel && onAction && (
      <button type="button" onClick={onAction} className={`mt-4 ${primaryButtonClass}`}>
        {actionLabel}
      </button>
    )}
  </div>
);

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Failed to load data',
  message = 'An unexpected network error occurred. Please try again.',
  onRetry,
  className = 'py-12',
}) => (
  <div role="alert" className={`w-full flex flex-col items-center justify-center text-center px-4 ${className}`}>
    <div className="w-10 h-10 mb-3 rounded-[4px] bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center">
      <AlertTriangle className="w-5 h-5" aria-hidden="true" />
    </div>
    <p className="font-semibold text-base text-slate-600 dark:text-slate-300">{title}</p>
    <p className="text-xs text-slate-400 mt-1 max-w-sm break-words">{message}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} className={`mt-4 ${primaryButtonClass}`}>
        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
        Retry
      </button>
    )}
  </div>
);
