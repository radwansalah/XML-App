/**
 * useDebounce Hook Tests
 * 
 * Tests cover:
 * - Basic debouncing behavior
 * - Delay variations
 * - Value updates
 * - Cleanup on unmount
 * - Edge cases
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDebounce } from '../hooks/useDebounce';

describe('useDebounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  describe('Initial Value', () => {
    it('should return initial value immediately', () => {
      const { result } = renderHook(() => useDebounce('test', 500));
      expect(result.current).toBe('test');
    });

    it('should handle different types', () => {
      const { result: stringResult } = renderHook(() => useDebounce('string', 500));
      expect(stringResult.current).toBe('string');

      const { result: numberResult } = renderHook(() => useDebounce(42, 500));
      expect(numberResult.current).toBe(42);

      const { result: boolResult } = renderHook(() => useDebounce(true, 500));
      expect(boolResult.current).toBe(true);

      const { result: objResult } = renderHook(() => useDebounce({ key: 'value' }, 500));
      expect(objResult.current).toEqual({ key: 'value' });
    });

    it('should handle null and undefined', () => {
      const { result: nullResult } = renderHook(() => useDebounce(null, 500));
      expect(nullResult.current).toBe(null);

      const { result: undefinedResult } = renderHook(() => useDebounce(undefined, 500));
      expect(undefinedResult.current).toBe(undefined);
    });
  });

  describe('Debouncing Behavior', () => {
    it('should not update value immediately', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 500),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'updated' });
      expect(result.current).toBe('initial');
    });

    it('should update value after delay expires', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 500),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'updated' });
      
      act(() => {
        vi.advanceTimersByTime(500);
      });
      
      expect(result.current).toBe('updated');
    });

    it('should reset timer on value change', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 500),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'first' });
      act(() => vi.advanceTimersByTime(250));
      
      rerender({ value: 'second' });
      act(() => vi.advanceTimersByTime(250));
      
      expect(result.current).toBe('initial');
      
      act(() => {
        vi.advanceTimersByTime(250);
      });
      
      expect(result.current).toBe('second');
    });

    it('should handle rapid value changes', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 500),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'v1' });
      act(() => vi.advanceTimersByTime(100));
      rerender({ value: 'v2' });
      act(() => vi.advanceTimersByTime(100));
      rerender({ value: 'v3' });
      
      expect(result.current).toBe('initial');
      
      act(() => {
        vi.advanceTimersByTime(500);
      });
      
      expect(result.current).toBe('v3');
    });
  });

  describe('Custom Delays', () => {
    it('should use default delay of 500ms', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'updated' });
      
      act(() => {
        vi.advanceTimersByTime(499);
      });
      expect(result.current).toBe('initial');
      
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(result.current).toBe('updated');
    });

    it('should respect custom delay', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 1000),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'updated' });
      
      act(() => {
        vi.advanceTimersByTime(999);
      });
      expect(result.current).toBe('initial');
      
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(result.current).toBe('updated');
    });

    it('should work with very short delays', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 50),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'updated' });
      
      act(() => {
        vi.advanceTimersByTime(50);
      });
      
      expect(result.current).toBe('updated');
    });

    it('should handle zero delay', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 0),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'updated' });
      
      act(() => {
        vi.advanceTimersByTime(0);
      });
      
      expect(result.current).toBe('updated');
    });
  });

  describe('Cleanup', () => {
    it('should clean up timer on unmount', () => {
      const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');
      
      const { rerender, unmount } = renderHook(
        ({ value }) => useDebounce(value, 500),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'updated' });
      unmount();
      
      expect(clearTimeoutSpy).toHaveBeenCalled();
      clearTimeoutSpy.mockRestore();
    });

    it('should not update after unmount', () => {
      const { result, rerender, unmount } = renderHook(
        ({ value }) => useDebounce(value, 500),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'updated' });
      unmount();
      
      act(() => {
        vi.advanceTimersByTime(500);
      });
      
      expect(result.current).toBe('initial');
    });
  });

  describe('Edge Cases', () => {
    it('should not update if value stays the same', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 500),
        { initialProps: { value: 'test' } }
      );

      rerender({ value: 'test' });
      
      act(() => {
        vi.advanceTimersByTime(500);
      });
      
      expect(result.current).toBe('test');
    });

    it('should handle empty strings', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 500),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: '' });
      
      act(() => {
        vi.advanceTimersByTime(500);
      });
      
      expect(result.current).toBe('');
    });

    it('should handle array values', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 500),
        { initialProps: { value: [1, 2, 3] } }
      );

      rerender({ value: [4, 5, 6] });
      
      act(() => {
        vi.advanceTimersByTime(500);
      });
      
      expect(result.current).toEqual([4, 5, 6]);
    });

    it('should handle object values', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 500),
        { initialProps: { value: { a: 1 } } }
      );

      rerender({ value: { b: 2 } });
      
      act(() => {
        vi.advanceTimersByTime(500);
      });
      
      expect(result.current).toEqual({ b: 2 });
    });

    it('should handle transition from null to value', () => {
      const { result, rerender } = renderHook(
        ({ value }) => useDebounce(value, 500),
        { initialProps: { value: null } }
      );

      rerender({ value: 'test' });
      
      act(() => {
        vi.advanceTimersByTime(500);
      });
      
      expect(result.current).toBe('test');
    });
  });

  describe('Dynamic Delay', () => {
    it('should respect delay changes', () => {
      const { result, rerender } = renderHook(
        ({ value, delay }) => useDebounce(value, delay),
        { initialProps: { value: 'initial', delay: 500 } }
      );

      rerender({ value: 'updated', delay: 1000 });
      
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(result.current).toBe('initial');
      
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(result.current).toBe('updated');
    });
  });

  describe('Real-world Scenarios', () => {
    it('should debounce search input', () => {
      const { result, rerender } = renderHook(
        ({ searchTerm }) => useDebounce(searchTerm, 300),
        { initialProps: { searchTerm: '' } }
      );

      // User types "react"
      rerender({ searchTerm: 'r' });
      act(() => vi.advanceTimersByTime(100));
      rerender({ searchTerm: 're' });
      act(() => vi.advanceTimersByTime(100));
      rerender({ searchTerm: 'rea' });
      act(() => vi.advanceTimersByTime(100));
      rerender({ searchTerm: 'reac' });
      act(() => vi.advanceTimersByTime(100));
      rerender({ searchTerm: 'react' });

      // Nothing should update yet
      expect(result.current).toBe('');

      // Wait for debounce
      act(() => {
        vi.advanceTimersByTime(300);
      });
      
      expect(result.current).toBe('react');
    });

    it('should debounce form validation', () => {
      const { result, rerender } = renderHook(
        ({ email }) => useDebounce(email, 500),
        { initialProps: { email: '' } }
      );

      rerender({ email: 'user@example.com' });
      
      act(() => {
        vi.advanceTimersByTime(500);
      });
      
      expect(result.current).toBe('user@example.com');
    });
  });
});
