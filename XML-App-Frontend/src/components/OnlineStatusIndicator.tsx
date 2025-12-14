import React, { useEffect, useState } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import './OnlineStatusIndicator.css';

/**
 * Online Status Indicator Component
 * 
 * Displays a notification banner when the user's connection status changes.
 * 
 * Features:
 * - Shows banner when user goes offline
 * - Shows success banner when user comes back online
 * - Auto-dismisses online notification after 5 seconds
 * - Keeps offline notification visible until connection restored
 * - Smooth slide-in/out animations
 * - Accessible with ARIA attributes
 * 
 * Usage:
 * ```tsx
 * <OnlineStatusIndicator />
 * ```
 */
export const OnlineStatusIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [showNotification, setShowNotification] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    // If user goes offline, show notification
    if (!isOnline) {
      setShowNotification(true);
      setWasOffline(true);
    }
    // If user comes back online (and was offline before), show success notification
    else if (isOnline && wasOffline) {
      setShowNotification(true);
      
      // Auto-hide success notification after 5 seconds
      const timer = setTimeout(() => {
        setShowNotification(false);
        setWasOffline(false);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  // Don't render if no notification to show
  if (!showNotification) {
    return null;
  }

  return (
    <div
      className={`online-status-indicator ${isOnline ? 'online' : 'offline'}`}
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
    >
      <div className="status-content">
        <span className="status-icon">
          {isOnline ? '✓' : '⚠️'}
        </span>
        <span className="status-message">
          {isOnline ? (
            <>
              <strong>Back Online</strong> – Your connection has been restored
            </>
          ) : (
            <>
              <strong>No Internet Connection</strong> – You're currently offline
            </>
          )}
        </span>
        {isOnline && (
          <button
            className="status-dismiss"
            onClick={() => setShowNotification(false)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
};
