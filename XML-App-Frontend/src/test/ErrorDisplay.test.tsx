/**
 * ErrorDisplay Component Tests
 * 
 * Tests cover:
 * - Component rendering with different error types
 * - Error icons and colors
 * - Dismiss functionality
 * - Suggestions based on error type
 * - Accessibility attributes
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorDisplay } from '../components/ErrorDisplay';
import type { ApiResponse } from '../types/rss.types';

describe('ErrorDisplay', () => {
  const mockError: ApiResponse<never> = {
    success: false,
    errorMessage: 'Test error message',
    errorType: 'unknown',
  };

  describe('Rendering', () => {
    it('should render error message', () => {
      render(<ErrorDisplay error={mockError} />);
      
      expect(screen.getByText('Test error message')).toBeInTheDocument();
    });

    it('should render error title as "Error" for unknown type', () => {
      render(<ErrorDisplay error={mockError} />);
      
      expect(screen.getByText('Error')).toBeInTheDocument();
    });

    it('should render without error message if not provided', () => {
      const error: ApiResponse<never> = {
        success: false,
        errorType: 'unknown',
      };
      
      const { container } = render(<ErrorDisplay error={error} />);
      
      const details = container.querySelector('.error-details');
      expect(details).not.toBeInTheDocument();
    });
  });

  describe('Error Types', () => {
    it('should render network error correctly', () => {
      const networkError: ApiResponse<never> = {
        success: false,
        errorMessage: 'Cannot connect',
        errorType: 'network',
      };
      
      render(<ErrorDisplay error={networkError} />);
      
      expect(screen.getByText('Network Error')).toBeInTheDocument();
      expect(screen.getByText('🌐')).toBeInTheDocument();
    });

    it('should render parsing error correctly', () => {
      const parsingError: ApiResponse<never> = {
        success: false,
        errorMessage: 'Invalid XML',
        errorType: 'parsing',
      };
      
      render(<ErrorDisplay error={parsingError} />);
      
      expect(screen.getByText('Parsing Error')).toBeInTheDocument();
      expect(screen.getByText('📄')).toBeInTheDocument();
    });

    it('should render validation error correctly', () => {
      const validationError: ApiResponse<never> = {
        success: false,
        errorMessage: 'Invalid URL',
        errorType: 'validation',
      };
      
      render(<ErrorDisplay error={validationError} />);
      
      expect(screen.getByText('Validation Error')).toBeInTheDocument();
      expect(screen.getByText('⚠️')).toBeInTheDocument();
    });

    it('should render unknown error correctly', () => {
      render(<ErrorDisplay error={mockError} />);
      
      expect(screen.getByText('Error')).toBeInTheDocument();
      expect(screen.getByText('❌')).toBeInTheDocument();
    });
  });

  describe('CSS Classes', () => {
    it('should apply network error class', () => {
      const networkError: ApiResponse<never> = {
        success: false,
        errorType: 'network',
      };
      
      const { container } = render(<ErrorDisplay error={networkError} />);
      const errorDiv = container.firstChild;
      
      expect(errorDiv).toHaveClass('error-network');
    });

    it('should apply parsing error class', () => {
      const parsingError: ApiResponse<never> = {
        success: false,
        errorType: 'parsing',
      };
      
      const { container } = render(<ErrorDisplay error={parsingError} />);
      const errorDiv = container.firstChild;
      
      expect(errorDiv).toHaveClass('error-parsing');
    });

    it('should apply validation error class', () => {
      const validationError: ApiResponse<never> = {
        success: false,
        errorType: 'validation',
      };
      
      const { container } = render(<ErrorDisplay error={validationError} />);
      const errorDiv = container.firstChild;
      
      expect(errorDiv).toHaveClass('error-validation');
    });

    it('should apply unknown error class', () => {
      const { container } = render(<ErrorDisplay error={mockError} />);
      const errorDiv = container.firstChild;
      
      expect(errorDiv).toHaveClass('error-unknown');
    });
  });

  describe('Suggestions', () => {
    it('should show network error suggestions', () => {
      const networkError: ApiResponse<never> = {
        success: false,
        errorType: 'network',
      };
      
      render(<ErrorDisplay error={networkError} />);
      
      expect(screen.getByText(/Ensure the backend server is running/)).toBeInTheDocument();
      expect(screen.getByText(/Check if the backend URL is correct/)).toBeInTheDocument();
      expect(screen.getByText(/Verify the RSS feed URL is accessible/)).toBeInTheDocument();
      expect(screen.getByText(/Check your internet connection/)).toBeInTheDocument();
    });

    it('should show parsing error suggestions', () => {
      const parsingError: ApiResponse<never> = {
        success: false,
        errorType: 'parsing',
      };
      
      render(<ErrorDisplay error={parsingError} />);
      
      expect(screen.getByText(/The feed might contain invalid XML/)).toBeInTheDocument();
      expect(screen.getByText(/Try a different RSS feed URL/)).toBeInTheDocument();
      expect(screen.getByText(/Check if the URL points to an actual RSS feed/)).toBeInTheDocument();
      expect(screen.getByText(/Verify the feed format is RSS 2.0 or Atom/)).toBeInTheDocument();
    });

    it('should show validation error suggestions', () => {
      const validationError: ApiResponse<never> = {
        success: false,
        errorType: 'validation',
      };
      
      render(<ErrorDisplay error={validationError} />);
      
      expect(screen.getByText(/Ensure the URL starts with http:\/\/ or https:\/\//)).toBeInTheDocument();
      expect(screen.getByText(/Check for typos in the URL/)).toBeInTheDocument();
      expect(screen.getByText(/Make sure the URL points to an RSS feed/)).toBeInTheDocument();
    });

    it('should show default suggestions for unknown error', () => {
      render(<ErrorDisplay error={mockError} />);
      
      expect(screen.getByText(/Try refreshing the page/)).toBeInTheDocument();
      expect(screen.getByText(/Check the browser console for more details/)).toBeInTheDocument();
      expect(screen.getByText(/Contact support if the issue persists/)).toBeInTheDocument();
    });
  });

  describe('Dismiss Button', () => {
    it('should render dismiss button when onDismiss is provided', () => {
      const onDismiss = vi.fn();
      render(<ErrorDisplay error={mockError} onDismiss={onDismiss} />);
      
      const dismissButton = screen.getByRole('button', { name: /dismiss error/i });
      expect(dismissButton).toBeInTheDocument();
    });

    it('should not render dismiss button when onDismiss is not provided', () => {
      render(<ErrorDisplay error={mockError} />);
      
      const dismissButton = screen.queryByRole('button', { name: /dismiss error/i });
      expect(dismissButton).not.toBeInTheDocument();
    });

    it('should call onDismiss when dismiss button is clicked', async () => {
      const user = userEvent.setup();
      const onDismiss = vi.fn();
      render(<ErrorDisplay error={mockError} onDismiss={onDismiss} />);
      
      const dismissButton = screen.getByRole('button', { name: /dismiss error/i });
      await user.click(dismissButton);
      
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('should have correct aria-label on dismiss button', () => {
      const onDismiss = vi.fn();
      render(<ErrorDisplay error={mockError} onDismiss={onDismiss} />);
      
      const dismissButton = screen.getByLabelText('Dismiss error');
      expect(dismissButton).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have role="alert"', () => {
      render(<ErrorDisplay error={mockError} />);
      
      const alert = screen.getByRole('alert');
      expect(alert).toBeInTheDocument();
    });

    it('should have aria-hidden="true" on icon', () => {
      const { container } = render(<ErrorDisplay error={mockError} />);
      
      const icon = container.querySelector('.error-icon');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    });

    it('should be keyboard accessible for dismiss button', async () => {
      const user = userEvent.setup();
      const onDismiss = vi.fn();
      render(<ErrorDisplay error={mockError} onDismiss={onDismiss} />);
      
      const dismissButton = screen.getByRole('button', { name: /dismiss error/i });
      dismissButton.focus();
      expect(dismissButton).toHaveFocus();
      
      await user.keyboard('{Enter}');
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty error message', () => {
      const emptyError: ApiResponse<never> = {
        success: false,
        errorMessage: '',
        errorType: 'unknown',
      };
      
      render(<ErrorDisplay error={emptyError} />);
      
      // Should still render with empty message
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('should handle very long error messages', () => {
      const longError: ApiResponse<never> = {
        success: false,
        errorMessage: 'A'.repeat(500),
        errorType: 'unknown',
      };
      
      render(<ErrorDisplay error={longError} />);
      
      expect(screen.getByText('A'.repeat(500))).toBeInTheDocument();
    });

    it('should handle special characters in error message', () => {
      const specialError: ApiResponse<never> = {
        success: false,
        errorMessage: 'Error: <script>alert("xss")</script>',
        errorType: 'parsing',
      };
      
      render(<ErrorDisplay error={specialError} />);
      
      expect(screen.getByText(/Error: <script>alert\("xss"\)<\/script>/)).toBeInTheDocument();
    });

    it('should handle undefined error type', () => {
      const undefinedError: ApiResponse<never> = {
        success: false,
        errorMessage: 'No type specified',
        errorType: undefined,
      };
      
      render(<ErrorDisplay error={undefinedError} />);
      
      expect(screen.getByText('Error')).toBeInTheDocument();
      expect(screen.getByText('❌')).toBeInTheDocument();
    });
  });
});
