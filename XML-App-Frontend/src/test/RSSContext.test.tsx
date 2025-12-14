import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { RSSProvider, useRSS } from '../context/RSSContext';
import { apiClient } from '../services/api.service';
import type { RSSFeed, ApiResponse } from '../types/rss.types';

// Mock the API client
vi.mock('../services/api.service', () => ({
  apiClient: {
    parseRSSFeed: vi.fn()
  }
}));

// Mock the validation module
vi.mock('../utils/validation', () => ({
  validateUrl: vi.fn((url: string) => {
    if (!url || url.trim() === '') {
      return { isValid: false, error: 'URL is required' };
    }
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return { isValid: false, error: 'Invalid URL format' };
    }
    return { isValid: true };
  })
}));

const mockFeed: RSSFeed = {
  title: 'Test Feed',
  description: 'Test Description',
  link: 'https://example.com',
  items: [
    {
      id: '1',
      title: 'Test Article',
      link: 'https://example.com/article',
      description: 'Article description',
      pubDate: '2025-12-13T10:00:00Z'
    }
  ]
};

describe('RSSContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('useRSS hook', () => {
    it('should throw error when used outside RSSProvider', () => {
      // Suppress console.error for this test
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      expect(() => {
        renderHook(() => useRSS());
      }).toThrow('useRSS must be used within an RSSProvider');
      
      consoleSpy.mockRestore();
    });

    it('should provide initial state', () => {
      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.feed).toBeNull();
      expect(result.current.url).toBe('');
    });

    it('should have fetchRSSFeed function', () => {
      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      expect(typeof result.current.fetchRSSFeed).toBe('function');
    });

    it('should have reset function', () => {
      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      expect(typeof result.current.reset).toBe('function');
    });
  });

  describe('fetchRSSFeed', () => {
    it('should set loading state when fetching', async () => {
      vi.mocked(apiClient.parseRSSFeed).mockImplementation(
        () => new Promise(() => {}) // Never resolves
      );

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      act(() => {
        result.current.fetchRSSFeed('https://example.com/feed.xml');
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.url).toBe('https://example.com/feed.xml');
    });

    it('should successfully fetch and parse RSS feed', async () => {
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed
      };

      vi.mocked(apiClient.parseRSSFeed).mockResolvedValue(successResponse);

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      await act(async () => {
        await result.current.fetchRSSFeed('https://example.com/feed.xml');
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.feed).toEqual(mockFeed);
      expect(result.current.error).toBeNull();
      expect(result.current.url).toBe('https://example.com/feed.xml');
    });

    it('should handle validation errors', async () => {
      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      await act(async () => {
        await result.current.fetchRSSFeed('invalid-url');
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBeTruthy();
      expect(result.current.error?.errorType).toBe('validation');
      expect(result.current.error?.errorMessage).toContain('Invalid URL format');
      expect(result.current.feed).toBeNull();
    });

    it('should handle empty URL validation', async () => {
      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      await act(async () => {
        await result.current.fetchRSSFeed('');
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBeTruthy();
      expect(result.current.error?.errorType).toBe('validation');
      expect(result.current.error?.errorMessage).toContain('URL is required');
    });

    it('should handle API errors', async () => {
      const errorResponse: ApiResponse<RSSFeed> = {
        success: false,
        errorMessage: 'Failed to parse RSS feed',
        errorType: 'parsing'
      };

      vi.mocked(apiClient.parseRSSFeed).mockResolvedValue(errorResponse);

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      await act(async () => {
        await result.current.fetchRSSFeed('https://example.com/feed.xml');
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBeTruthy();
      expect(result.current.error?.errorMessage).toBe('Failed to parse RSS feed');
      expect(result.current.error?.errorType).toBe('parsing');
      expect(result.current.feed).toBeNull();
    });

    it('should handle network errors', async () => {
      const errorResponse: ApiResponse<RSSFeed> = {
        success: false,
        errorMessage: 'Cannot connect to the server',
        errorType: 'network'
      };

      vi.mocked(apiClient.parseRSSFeed).mockResolvedValue(errorResponse);

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      await act(async () => {
        await result.current.fetchRSSFeed('https://example.com/feed.xml');
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBeTruthy();
      expect(result.current.error?.errorType).toBe('network');
      expect(result.current.feed).toBeNull();
    });

    it('should handle API exceptions', async () => {
      vi.mocked(apiClient.parseRSSFeed).mockRejectedValue(new Error('Network failure'));

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      await act(async () => {
        await result.current.fetchRSSFeed('https://example.com/feed.xml');
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBeTruthy();
      expect(result.current.error?.errorMessage).toContain('Network failure');
      expect(result.current.error?.errorType).toBe('unknown');
    });

    it('should call API client with correct URL', async () => {
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed
      };

      vi.mocked(apiClient.parseRSSFeed).mockResolvedValue(successResponse);

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      const testUrl = 'https://example.com/test-feed.xml';

      await act(async () => {
        await result.current.fetchRSSFeed(testUrl);
      });

      expect(apiClient.parseRSSFeed).toHaveBeenCalledWith(testUrl);
      expect(apiClient.parseRSSFeed).toHaveBeenCalledTimes(1);
    });

    it('should clear previous error on new fetch', async () => {
      const errorResponse: ApiResponse<RSSFeed> = {
        success: false,
        errorMessage: 'First error',
        errorType: 'parsing'
      };

      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed
      };

      vi.mocked(apiClient.parseRSSFeed)
        .mockResolvedValueOnce(errorResponse)
        .mockResolvedValueOnce(successResponse);

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      // First fetch with error
      await act(async () => {
        await result.current.fetchRSSFeed('https://example.com/bad-feed.xml');
      });

      await waitFor(() => {
        expect(result.current.error).toBeTruthy();
      });

      // Second fetch should clear error
      await act(async () => {
        await result.current.fetchRSSFeed('https://example.com/good-feed.xml');
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBeNull();
      expect(result.current.feed).toEqual(mockFeed);
    });

    it('should handle concurrent fetch requests', async () => {
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed
      };

      vi.mocked(apiClient.parseRSSFeed).mockResolvedValue(successResponse);

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      // Start multiple fetches
      act(() => {
        result.current.fetchRSSFeed('https://example.com/feed1.xml');
        result.current.fetchRSSFeed('https://example.com/feed2.xml');
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Should use the last URL
      expect(result.current.url).toBe('https://example.com/feed2.xml');
    });
  });

  describe('reset', () => {
    it('should reset state to initial values', async () => {
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed
      };

      vi.mocked(apiClient.parseRSSFeed).mockResolvedValue(successResponse);

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      // First fetch some data
      await act(async () => {
        await result.current.fetchRSSFeed('https://example.com/feed.xml');
      });

      await waitFor(() => {
        expect(result.current.feed).toBeTruthy();
      });

      // Then reset
      act(() => {
        result.current.reset();
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.feed).toBeNull();
      expect(result.current.url).toBe('');
    });

    it('should reset error state', async () => {
      const errorResponse: ApiResponse<RSSFeed> = {
        success: false,
        errorMessage: 'Test error',
        errorType: 'parsing'
      };

      vi.mocked(apiClient.parseRSSFeed).mockResolvedValue(errorResponse);

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      await act(async () => {
        await result.current.fetchRSSFeed('https://example.com/feed.xml');
      });

      await waitFor(() => {
        expect(result.current.error).toBeTruthy();
      });

      act(() => {
        result.current.reset();
      });

      expect(result.current.error).toBeNull();
    });

    it('should be callable multiple times safely', () => {
      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      act(() => {
        result.current.reset();
        result.current.reset();
        result.current.reset();
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.feed).toBeNull();
      expect(result.current.url).toBe('');
    });
  });

  describe('State management', () => {
    it('should maintain separate state for different provider instances', async () => {
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed
      };

      vi.mocked(apiClient.parseRSSFeed).mockResolvedValue(successResponse);

      const { result: result1 } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      const { result: result2 } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      await act(async () => {
        await result1.current.fetchRSSFeed('https://example.com/feed1.xml');
      });

      // result2 should still have initial state
      expect(result2.current.feed).toBeNull();
      expect(result2.current.url).toBe('');
    });

    it('should handle rapid state changes', async () => {
      const responses = [
        { success: true, data: { ...mockFeed, title: 'Feed 1' } },
        { success: true, data: { ...mockFeed, title: 'Feed 2' } },
        { success: true, data: { ...mockFeed, title: 'Feed 3' } }
      ] as ApiResponse<RSSFeed>[];

      let callCount = 0;
      vi.mocked(apiClient.parseRSSFeed).mockImplementation(async () => {
        return responses[callCount++];
      });

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      await act(async () => {
        await result.current.fetchRSSFeed('https://example.com/feed1.xml');
      });

      await act(async () => {
        await result.current.fetchRSSFeed('https://example.com/feed2.xml');
      });

      await act(async () => {
        await result.current.fetchRSSFeed('https://example.com/feed3.xml');
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.feed?.title).toBe('Feed 3');
    });
  });

  describe('Edge cases', () => {
    it('should handle whitespace-only URL', async () => {
      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      await act(async () => {
        await result.current.fetchRSSFeed('   ');
      });

      await waitFor(() => {
        expect(result.current.error).toBeTruthy();
      });

      expect(result.current.error?.errorType).toBe('validation');
    });

    it('should handle API response with null data', async () => {
      const response: ApiResponse<RSSFeed> = {
        success: true,
        data: undefined
      };

      vi.mocked(apiClient.parseRSSFeed).mockResolvedValue(response);

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      await act(async () => {
        await result.current.fetchRSSFeed('https://example.com/feed.xml');
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // When data is undefined but success is true, context treats it as an error
      expect(result.current.feed).toBeNull();
      expect(result.current.error).toBeTruthy();
      expect(result.current.error?.errorMessage).toBe('Failed to parse RSS feed');
    });

    it('should handle very long URLs', async () => {
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed
      };

      vi.mocked(apiClient.parseRSSFeed).mockResolvedValue(successResponse);

      const { result } = renderHook(() => useRSS(), {
        wrapper: RSSProvider
      });

      const longUrl = 'https://example.com/' + 'a'.repeat(1000) + '.xml';

      await act(async () => {
        await result.current.fetchRSSFeed(longUrl);
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.url).toBe(longUrl);
      expect(result.current.feed).toEqual(mockFeed);
    });
  });
});
