import { useState, useEffect } from 'react';

/**
 * Custom Hook: useOnlineStatus
 * 
 * Detects and monitors the user's online/offline connection status.
 * 
 * Features:
 * - Real-time connection status monitoring
 * - Listens to browser online/offline events
 * - Returns current online status
 * - Automatically updates when connection changes
 * - Works across all modern browsers
 * - Handles edge cases (initial state, multiple tabs, etc.)
 * 
 * Browser Compatibility:
 * - Uses navigator.onLine API (supported in all modern browsers)
 * - Falls back gracefully if API not available
 * 
 * Usage:
 * ```tsx
 * const isOnline = useOnlineStatus();
 * 
 * if (!isOnline) {
 *   return <div>You are offline. Please check your connection.</div>;
 * }
 * ```
 * 
 * @returns {boolean} - True if online, false if offline
 */
export const useOnlineStatus = (): boolean => {
  // Initialize with current online status
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    // Check if navigator.onLine is available (server-side rendering safety)
    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      return navigator.onLine;
    }
    // Default to online if API not available
    return true;
  });

  useEffect(() => {
    // Event handler for when connection comes back online
    const handleOnline = () => {
      setIsOnline(true);
    };

    // Event handler for when connection goes offline
    const handleOffline = () => {
      setIsOnline(false);
    };

    // Add event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Cleanup: Remove event listeners on unmount
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []); // Empty dependency array - setup only once

  return isOnline;
};
