/**
 * useOnlineStatus Hook Tests
 * 
 * Tests cover:
 * - Initial online status
 * - Online/offline transitions
 * - Event listener setup and cleanup
 * - Edge cases
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

describe('useOnlineStatus', () => {
  // Store original navigator.onLine
  const originalOnLine = navigator.onLine;

  beforeEach(() => {
    // Reset to online state before each test
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: true,
    });
  });

  afterEach(() => {
    // Restore original value
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: originalOnLine,
    });
  });

  describe('Initial State', () => {
    it('should return true when initially online', () => {
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: true,
      });

      const { result } = renderHook(() => useOnlineStatus());
      expect(result.current).toBe(true);
    });

    it('should return false when initially offline', () => {
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false,
      });

      const { result } = renderHook(() => useOnlineStatus());
      expect(result.current).toBe(false);
    });

    it('should handle onLine property correctly', () => {
      // Just verify the hook reads navigator.onLine correctly
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: true,
      });

      const { result } = renderHook(() => useOnlineStatus());
      expect(result.current).toBe(true);
    });
  });

  describe('Online/Offline Transitions', () => {
    it('should update to false when going offline', () => {
      const { result } = renderHook(() => useOnlineStatus());
      expect(result.current).toBe(true);

      act(() => {
        window.dispatchEvent(new Event('offline'));
      });

      expect(result.current).toBe(false);
    });

    it('should update to true when coming back online', () => {
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false,
      });

      const { result } = renderHook(() => useOnlineStatus());
      expect(result.current).toBe(false);

      act(() => {
        window.dispatchEvent(new Event('online'));
      });

      expect(result.current).toBe(true);
    });

    it('should handle multiple offline/online transitions', () => {
      const { result } = renderHook(() => useOnlineStatus());
      
      // Start online
      expect(result.current).toBe(true);

      // Go offline
      act(() => {
        window.dispatchEvent(new Event('offline'));
      });
      expect(result.current).toBe(false);

      // Come back online
      act(() => {
        window.dispatchEvent(new Event('online'));
      });
      expect(result.current).toBe(true);

      // Go offline again
      act(() => {
        window.dispatchEvent(new Event('offline'));
      });
      expect(result.current).toBe(false);

      // Come back online again
      act(() => {
        window.dispatchEvent(new Event('online'));
      });
      expect(result.current).toBe(true);
    });
  });

  describe('Event Listeners', () => {
    it('should add online event listener', () => {
      const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
      
      const { unmount } = renderHook(() => useOnlineStatus());
      
      expect(addEventListenerSpy).toHaveBeenCalledWith('online', expect.any(Function));
      
      unmount();
      addEventListenerSpy.mockRestore();
    });

    it('should add offline event listener', () => {
      const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
      
      const { unmount } = renderHook(() => useOnlineStatus());
      
      expect(addEventListenerSpy).toHaveBeenCalledWith('offline', expect.any(Function));
      
      unmount();
      addEventListenerSpy.mockRestore();
    });

    it('should remove event listeners on unmount', () => {
      const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');
      
      const { unmount } = renderHook(() => useOnlineStatus());
      
      unmount();
      
      expect(removeEventListenerSpy).toHaveBeenCalledWith('online', expect.any(Function));
      expect(removeEventListenerSpy).toHaveBeenCalledWith('offline', expect.any(Function));
      
      removeEventListenerSpy.mockRestore();
    });

    it('should not respond to events after unmount', () => {
      const { result, unmount } = renderHook(() => useOnlineStatus());
      
      expect(result.current).toBe(true);
      
      unmount();
      
      // Try to trigger event after unmount
      act(() => {
        window.dispatchEvent(new Event('offline'));
      });
      
      // State should not have changed (component unmounted)
      // Note: We can't check result.current after unmount as it throws
      // This test just ensures no errors are thrown
    });
  });

  describe('Edge Cases', () => {
    it('should handle rapid online/offline changes', () => {
      const { result } = renderHook(() => useOnlineStatus());
      
      // Rapidly toggle status
      act(() => {
        window.dispatchEvent(new Event('offline'));
        window.dispatchEvent(new Event('online'));
        window.dispatchEvent(new Event('offline'));
        window.dispatchEvent(new Event('online'));
      });
      
      // Should end up online
      expect(result.current).toBe(true);
    });

    it('should work with multiple hook instances', () => {
      const { result: result1 } = renderHook(() => useOnlineStatus());
      const { result: result2 } = renderHook(() => useOnlineStatus());
      
      expect(result1.current).toBe(true);
      expect(result2.current).toBe(true);
      
      act(() => {
        window.dispatchEvent(new Event('offline'));
      });
      
      expect(result1.current).toBe(false);
      expect(result2.current).toBe(false);
    });

    it('should maintain consistent state across rerenders', () => {
      const { result, rerender } = renderHook(() => useOnlineStatus());
      
      expect(result.current).toBe(true);
      
      rerender();
      expect(result.current).toBe(true);
      
      act(() => {
        window.dispatchEvent(new Event('offline'));
      });
      
      expect(result.current).toBe(false);
      
      rerender();
      expect(result.current).toBe(false);
    });
  });

  describe('Browser Compatibility', () => {
    it('should work when window events are supported', () => {
      const { result } = renderHook(() => useOnlineStatus());
      
      // Verify window object is available
      expect(typeof window).toBe('object');
      expect(typeof window.addEventListener).toBe('function');
      
      // Should be able to dispatch events
      act(() => {
        window.dispatchEvent(new Event('offline'));
      });
      
      expect(result.current).toBe(false);
    });
  });

  describe('State Persistence', () => {
    it('should maintain state when props change', () => {
      const { result, rerender } = renderHook(
        ({ someProp }) => useOnlineStatus(),
        { initialProps: { someProp: 'initial' } }
      );
      
      act(() => {
        window.dispatchEvent(new Event('offline'));
      });
      
      expect(result.current).toBe(false);
      
      // Rerender with different props
      rerender({ someProp: 'changed' });
      
      // Status should persist
      expect(result.current).toBe(false);
    });

    it('should update state independently of external factors', () => {
      const { result } = renderHook(() => useOnlineStatus());
      
      // Change navigator.onLine (shouldn't affect current state until event)
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false,
      });
      
      // State should still be true (event not dispatched)
      expect(result.current).toBe(true);
      
      // Now dispatch event
      act(() => {
        window.dispatchEvent(new Event('offline'));
      });
      
      // Now it should be false
      expect(result.current).toBe(false);
    });
  });
});
