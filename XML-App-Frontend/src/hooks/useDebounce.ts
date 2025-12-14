import { useState, useEffect } from 'react';

/**
 * Custom Hook: useDebounce
 * 
 * Debounces a value by delaying its update until after a specified delay.
 * Useful for optimizing performance by reducing the frequency of expensive operations
 * like API calls, filtering large datasets, or triggering re-renders.
 * 
 * How it works:
 * - Takes an input value and a delay in milliseconds
 * - Returns the debounced value that only updates after the delay
 * - If the input value changes before the delay expires, the timer resets
 * - When the component unmounts, the timer is cleaned up
 * 
 * Common use cases:
 * - Search input fields (wait for user to finish typing)
 * - Form validation (validate after user stops editing)
 * - Auto-save features (save after user stops making changes)
 * - Filtering/sorting large lists (update after user finishes input)
 * 
 * @example
 * ```tsx
 * const [searchTerm, setSearchTerm] = useState('');
 * const debouncedSearchTerm = useDebounce(searchTerm, 300);
 * 
 * // Use debouncedSearchTerm for expensive operations
 * useEffect(() => {
 *   if (debouncedSearchTerm) {
 *     performSearch(debouncedSearchTerm);
 *   }
 * }, [debouncedSearchTerm]);
 * ```
 * 
 * @param value - The value to debounce
 * @param delay - The delay in milliseconds (default: 500ms)
 * @returns The debounced value
 */
export function useDebounce<T>(value: T, delay: number = 500): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // Set up the timeout to update the debounced value
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Cleanup function: clear timeout if value changes before delay expires
    // or if component unmounts
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]); // Re-run effect when value or delay changes

  return debouncedValue;
}
