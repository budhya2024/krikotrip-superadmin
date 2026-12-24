import React, { useEffect, useState } from 'react';
import { WifiOff, Wifi } from 'lucide-react';

const RECONNECTED_NOTICE_MS = 3500;

const bannerBaseClass =
  'w-full sticky top-0 z-50 px-4 py-2 border-b text-xs font-semibold flex items-center justify-center gap-2 transition-colors';

export const OfflineBanner: React.FC = () => {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowReconnected(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
      setShowReconnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!showReconnected) return;
    const timer = setTimeout(() => setShowReconnected(false), RECONNECTED_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [showReconnected]);

  if (!isOnline) {
    return (
      <aside
        role="alert"
        aria-live="assertive"
        className={`${bannerBaseClass} bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300`}
      >
        <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>You are currently offline. Changes cannot be synced until connection is restored.</span>
      </aside>
    );
  }

  if (showReconnected) {
    return (
      <aside
        role="status"
        aria-live="polite"
        className={`${bannerBaseClass} bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300`}
      >
        <Wifi className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Connection restored. Back online.</span>
      </aside>
    );
  }

  return null;
};
