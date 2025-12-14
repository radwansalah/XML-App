import React, { createContext, useContext, useReducer, useCallback } from 'react';
import type { RSSState, ApiResponse, RSSFeed } from '../types/rss.types';
import { apiClient } from '../services/api.service';
import { validateUrl } from '../utils/validation';

/**
 * RSS Context Actions
 */
type RSSAction =
  | { type: 'FETCH_START'; payload: string }
  | { type: 'FETCH_SUCCESS'; payload: RSSFeed }
  | { type: 'FETCH_ERROR'; payload: ApiResponse<never> }
  | { type: 'RESET' };

/**
 * RSS Context Type
 */
interface RSSContextType extends RSSState {
  fetchRSSFeed: (url: string) => Promise<void>;
  reset: () => void;
}

/**
 * Initial State
 */
const initialState: RSSState = {
  isLoading: false,
  error: null,
  feed: null,
  url: '',
};

/**
 * RSS Reducer
 */
const rssReducer = (state: RSSState, action: RSSAction): RSSState => {
  switch (action.type) {
    case 'FETCH_START':
      return {
        ...state,
        isLoading: true,
        error: null,
        url: action.payload,
      };
    case 'FETCH_SUCCESS':
      return {
        ...state,
        isLoading: false,
        feed: action.payload,
        error: null,
      };
    case 'FETCH_ERROR':
      return {
        ...state,
        isLoading: false,
        error: action.payload,
        feed: null,
      };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
};

/**
 * RSS Context
 */
const RSSContext = createContext<RSSContextType | undefined>(undefined);

/**
 * RSS Provider Component
 */
export const RSSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(rssReducer, initialState);

  /**
   * Fetches and parses RSS feed via backend API
   */
  const fetchRSSFeed = useCallback(async (url: string) => {
    // Client-side validation first
    const urlValidation = validateUrl(url);
    if (!urlValidation.isValid) {
      dispatch({
        type: 'FETCH_ERROR',
        payload: {
          success: false,
          errorMessage: urlValidation.error || 'Please enter a valid RSS feed URL',
          errorType: 'validation',
        },
      });
      return;
    }

    dispatch({ type: 'FETCH_START', payload: url });

    try {
      const response = await apiClient.parseRSSFeed(url);

      if (response.success && response.data) {
        dispatch({ type: 'FETCH_SUCCESS', payload: response.data });
      } else {
        dispatch({
          type: 'FETCH_ERROR',
          payload: {
            success: false,
            errorMessage: response.errorMessage || 'Failed to parse RSS feed',
            errorType: response.errorType || 'unknown',
          },
        });
      }
    } catch (error) {
      dispatch({
        type: 'FETCH_ERROR',
        payload: {
          success: false,
          errorMessage: error instanceof Error ? error.message : 'An unexpected error occurred',
          errorType: 'unknown',
        },
      });
    }
  }, []);

  /**
   * Resets the state
   */
  const reset = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);

  const value: RSSContextType = {
    ...state,
    fetchRSSFeed,
    reset,
  };

  return <RSSContext.Provider value={value}>{children}</RSSContext.Provider>;
};

/**
 * Custom hook to use RSS context
 */
export const useRSS = (): RSSContextType => {
  const context = useContext(RSSContext);
  if (context === undefined) {
    throw new Error('useRSS must be used within an RSSProvider');
  }
  return context;
};
