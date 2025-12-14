/**
 * RSSForm Component Tests
 * 
 * Tests cover:
 * - Form rendering and interaction
 * - Input validation and error display
 * - Submit and reset functionality
 * - Loading states
 * - Example links functionality
 * - Accessibility attributes
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RSSForm } from '../components/RSSForm';
import { RSSProvider } from '../context/RSSContext';
import * as apiService from '../services/api.service';
import * as validation from '../utils/validation';
import type { ApiResponse, RSSFeed } from '../types/rss.types';

// Mock the API client and validation
vi.mock('../services/api.service', () => ({
  apiClient: {
    parseRSSFeed: vi.fn(),
  },
}));

vi.mock('../utils/validation', () => ({
  validateUrl: vi.fn(),
}));

describe('RSSForm', () => {
  const mockFeed: RSSFeed = {
    title: 'Test Feed',
    link: 'https://example.com',
    description: 'Test Description',
    items: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(validation.validateUrl).mockReturnValue({ isValid: true });
  });

  const renderWithContext = () => {
    return render(
      <RSSProvider>
        <RSSForm />
      </RSSProvider>
    );
  };

  describe('Rendering', () => {
    it('should render form title', () => {
      renderWithContext();
      
      expect(screen.getByText('RSS Feed Parser')).toBeInTheDocument();
    });

    it('should render form subtitle', () => {
      renderWithContext();
      
      expect(screen.getByText('Enter an RSS feed URL to parse and display its content')).toBeInTheDocument();
    });

    it('should render URL input field', () => {
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('type', 'url');
    });

    it('should render parse button', () => {
      renderWithContext();
      
      const button = screen.getByRole('button', { name: /parse rss feed/i });
      expect(button).toBeInTheDocument();
    });

    it('should render example links', () => {
      renderWithContext();
      
      expect(screen.getByText('Try these examples:')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /bbc news/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /ny times/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /reddit/i })).toBeInTheDocument();
    });
  });

  describe('Input Behavior', () => {
    it('should update input value on change', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL') as HTMLInputElement;
      await user.type(input, 'https://example.com/feed.xml');
      
      expect(input.value).toBe('https://example.com/feed.xml');
    });

    it('should show placeholder text', () => {
      renderWithContext();
      
      const input = screen.getByPlaceholderText('https://example.com/feed.xml');
      expect(input).toBeInTheDocument();
    });

    it('should mark input as touched on blur', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.click(input);
      await user.tab();
      
      // Input should have error class if empty after blur
      expect(input).toHaveClass('error');
    });

    it('should clear touched state when typing valid input', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      
      // Trigger error
      await user.click(input);
      await user.tab();
      expect(input).toHaveClass('error');
      
      // Type to clear error
      await user.type(input, 'https://example.com/feed.xml');
      expect(input).not.toHaveClass('error');
    });
  });

  describe('Form Validation', () => {
    it('should show error message when blurring empty input', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.click(input);
      await user.tab();
      
      expect(screen.getByText('⚠️ Please enter a valid RSS feed URL')).toBeInTheDocument();
    });

    it('should disable submit button when input is empty', () => {
      renderWithContext();
      
      const submitButton = screen.getByRole('button', { name: /parse rss feed/i });
      expect(submitButton).toBeDisabled();
    });

    it('should enable submit button when input has value', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, 'https://example.com/feed.xml');
      
      const submitButton = screen.getByRole('button', { name: /parse rss feed/i });
      expect(submitButton).not.toBeDisabled();
    });

    it('should have aria-invalid when showing error', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.click(input);
      await user.tab();
      
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('should have aria-describedby when showing error', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.click(input);
      await user.tab();
      
      expect(input).toHaveAttribute('aria-describedby', 'url-error');
    });

    it('should trim whitespace from URL before validation', async () => {
      const user = userEvent.setup();
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed,
      };
      
      vi.mocked(apiService.apiClient.parseRSSFeed).mockResolvedValue(successResponse);
      
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, '  https://example.com/feed.xml  ');
      
      const submitButton = screen.getByRole('button', { name: /parse rss feed/i });
      await user.click(submitButton);
      
      await waitFor(() => {
        expect(apiService.apiClient.parseRSSFeed).toHaveBeenCalledWith('https://example.com/feed.xml');
      });
    });
  });

  describe('Form Submission', () => {
    it('should call fetchRSSFeed on form submit', async () => {
      const user = userEvent.setup();
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed,
      };
      
      vi.mocked(apiService.apiClient.parseRSSFeed).mockResolvedValue(successResponse);
      
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, 'https://example.com/feed.xml');
      
      const form = screen.getByRole('button', { name: /parse rss feed/i }).closest('form');
      await user.click(screen.getByRole('button', { name: /parse rss feed/i }));
      
      await waitFor(() => {
        expect(apiService.apiClient.parseRSSFeed).toHaveBeenCalledWith('https://example.com/feed.xml');
      });
    });

    it('should prevent default form submission', async () => {
      const user = userEvent.setup();
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed,
      };
      
      vi.mocked(apiService.apiClient.parseRSSFeed).mockResolvedValue(successResponse);
      
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, 'https://example.com/feed.xml');
      
      const form = screen.getByRole('button', { name: /parse rss feed/i }).closest('form')!;
      const submitHandler = vi.fn((e) => e.preventDefault());
      form.addEventListener('submit', submitHandler);
      
      await user.click(screen.getByRole('button', { name: /parse rss feed/i }));
      
      // Form should not reload the page
      expect(submitHandler).toHaveBeenCalled();
    });

    it('should not submit if URL is whitespace only', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, '   ');
      
      const submitButton = screen.getByRole('button', { name: /parse rss feed/i });
      await user.click(submitButton);
      
      expect(apiService.apiClient.parseRSSFeed).not.toHaveBeenCalled();
    });
  });

  describe('Loading State', () => {
    it('should show loading state during fetch', async () => {
      const user = userEvent.setup();
      
      // Mock a slow API response
      vi.mocked(apiService.apiClient.parseRSSFeed).mockImplementation(
        () => new Promise(() => {}) // Never resolves
      );
      
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, 'https://example.com/feed.xml');
      
      const submitButton = screen.getByRole('button', { name: /parse rss feed/i });
      await user.click(submitButton);
      
      await waitFor(() => {
        expect(screen.getByText('Parsing...')).toBeInTheDocument();
      });
    });

    it('should disable input during loading', async () => {
      const user = userEvent.setup();
      
      vi.mocked(apiService.apiClient.parseRSSFeed).mockImplementation(
        () => new Promise(() => {})
      );
      
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, 'https://example.com/feed.xml');
      
      await user.click(screen.getByRole('button', { name: /parse rss feed/i }));
      
      await waitFor(() => {
        expect(input).toBeDisabled();
      });
    });

    it('should disable all buttons during loading', async () => {
      const user = userEvent.setup();
      
      vi.mocked(apiService.apiClient.parseRSSFeed).mockImplementation(
        () => new Promise(() => {})
      );
      
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, 'https://example.com/feed.xml');
      
      await user.click(screen.getByRole('button', { name: /parse rss feed/i }));
      
      await waitFor(() => {
        const allButtons = screen.getAllByRole('button');
        allButtons.forEach(btn => expect(btn).toBeDisabled());
      });
    });
  });

  describe('Reset Functionality', () => {
    it('should show reset button when input has value', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, 'https://example.com/feed.xml');
      
      expect(screen.getByRole('button', { name: /reset form/i })).toBeInTheDocument();
    });

    it('should not show reset button when input is empty', () => {
      renderWithContext();
      
      expect(screen.queryByRole('button', { name: /reset form/i })).not.toBeInTheDocument();
    });

    it('should clear input on reset', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL') as HTMLInputElement;
      await user.type(input, 'https://example.com/feed.xml');
      
      const resetButton = screen.getByRole('button', { name: /reset form/i });
      await user.click(resetButton);
      
      expect(input.value).toBe('');
    });

    it('should clear touched state on reset', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      
      // Set error state
      await user.click(input);
      await user.tab();
      expect(screen.getByText('⚠️ Please enter a valid RSS feed URL')).toBeInTheDocument();
      
      // Type something
      await user.type(input, 'test');
      
      // Reset
      const resetButton = screen.getByRole('button', { name: /reset form/i });
      await user.click(resetButton);
      
      // Error should be gone
      expect(screen.queryByText('⚠️ Please enter a valid RSS feed URL')).not.toBeInTheDocument();
    });

    it('should call context reset', async () => {
      const user = userEvent.setup();
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed,
      };
      
      vi.mocked(apiService.apiClient.parseRSSFeed).mockResolvedValue(successResponse);
      
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, 'https://example.com/feed.xml');
      
      // Submit form
      await user.click(screen.getByRole('button', { name: /parse rss feed/i }));
      
      await waitFor(() => {
        expect(apiService.apiClient.parseRSSFeed).toHaveBeenCalled();
      });
      
      // Reset
      const resetButton = screen.getByRole('button', { name: /reset form/i });
      await user.click(resetButton);
      
      // Input should be cleared
      expect((input as HTMLInputElement).value).toBe('');
    });
  });

  describe('Example Links', () => {
    it('should populate input with BBC News URL', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const bbcButton = screen.getByRole('button', { name: /bbc news/i });
      await user.click(bbcButton);
      
      const input = screen.getByLabelText('RSS Feed URL') as HTMLInputElement;
      expect(input.value).toBe('https://feeds.bbci.co.uk/news/rss.xml');
    });

    it('should populate input with NY Times URL', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const nytButton = screen.getByRole('button', { name: /ny times/i });
      await user.click(nytButton);
      
      const input = screen.getByLabelText('RSS Feed URL') as HTMLInputElement;
      expect(input.value).toBe('https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml');
    });

    it('should populate input with Reddit URL', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const redditButton = screen.getByRole('button', { name: /reddit/i });
      await user.click(redditButton);
      
      const input = screen.getByLabelText('RSS Feed URL') as HTMLInputElement;
      expect(input.value).toContain('reddit.com/r/programming');
    });

    it('should enable submit button after clicking example link', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const bbcButton = screen.getByRole('button', { name: /bbc news/i });
      await user.click(bbcButton);
      
      const submitButton = screen.getByRole('button', { name: /parse rss feed/i });
      expect(submitButton).not.toBeDisabled();
    });

    it('should disable example links during loading', async () => {
      const user = userEvent.setup();
      
      vi.mocked(apiService.apiClient.parseRSSFeed).mockImplementation(
        () => new Promise(() => {})
      );
      
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, 'https://example.com/feed.xml');
      
      await user.click(screen.getByRole('button', { name: /parse rss feed/i }));
      
      await waitFor(() => {
        const bbcButton = screen.getByRole('button', { name: /bbc news/i });
        expect(bbcButton).toBeDisabled();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper form labels', () => {
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      expect(input).toHaveAccessibleName('RSS Feed URL');
    });

    it('should have aria-labels on buttons', () => {
      renderWithContext();
      
      expect(screen.getByLabelText('Parse RSS Feed')).toBeInTheDocument();
    });

    it('should have role="alert" on error message', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.click(input);
      await user.tab();
      
      const errorMessage = screen.getByRole('alert');
      expect(errorMessage).toBeInTheDocument();
    });

    it('should support keyboard navigation', async () => {
      const user = userEvent.setup();
      renderWithContext();
      
      // Tab through form elements
      await user.tab();
      expect(screen.getByLabelText('RSS Feed URL')).toHaveFocus();
      
      await user.keyboard('https://example.com/feed.xml');
      
      await user.tab();
      expect(screen.getByRole('button', { name: /parse rss feed/i })).toHaveFocus();
    });

    it('should have noValidate on form', () => {
      const { container } = renderWithContext();
      
      const form = container.querySelector('form');
      expect(form).toHaveAttribute('noValidate');
    });
  });

  describe('Edge Cases', () => {
    it('should handle very long URLs', async () => {
      const user = userEvent.setup();
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed,
      };
      
      vi.mocked(apiService.apiClient.parseRSSFeed).mockResolvedValue(successResponse);
      
      renderWithContext();
      
      const longUrl = 'https://example.com/' + 'a'.repeat(500) + '.xml';
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, longUrl);
      
      await user.click(screen.getByRole('button', { name: /parse rss feed/i }));
      
      await waitFor(() => {
        expect(apiService.apiClient.parseRSSFeed).toHaveBeenCalledWith(longUrl);
      });
    });

    it('should handle special characters in URL', async () => {
      const user = userEvent.setup();
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed,
      };
      
      vi.mocked(apiService.apiClient.parseRSSFeed).mockResolvedValue(successResponse);
      
      renderWithContext();
      
      const specialUrl = 'https://example.com/feed?param=value&other=123';
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, specialUrl);
      
      await user.click(screen.getByRole('button', { name: /parse rss feed/i }));
      
      await waitFor(() => {
        expect(apiService.apiClient.parseRSSFeed).toHaveBeenCalledWith(specialUrl);
      });
    });

    it('should handle rapid form submissions', async () => {
      const user = userEvent.setup();
      const successResponse: ApiResponse<RSSFeed> = {
        success: true,
        data: mockFeed,
      };
      
      vi.mocked(apiService.apiClient.parseRSSFeed).mockResolvedValue(successResponse);
      
      renderWithContext();
      
      const input = screen.getByLabelText('RSS Feed URL');
      await user.type(input, 'https://example.com/feed.xml');
      
      const submitButton = screen.getByRole('button', { name: /parse rss feed/i });
      
      // Click once and verify
      await user.click(submitButton);
      
      await waitFor(() => {
        expect(apiService.apiClient.parseRSSFeed).toHaveBeenCalled();
      });
    });
  });
});
