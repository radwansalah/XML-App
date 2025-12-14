/**
 * LoadingSpinner Component Tests
 * 
 * Tests cover:
 * - Component rendering
 * - Default message
 * - Custom message prop
 * - Accessibility attributes
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LoadingSpinner } from '../components/LoadingSpinner';

describe('LoadingSpinner', () => {
  describe('Rendering', () => {
    it('should render with default message', () => {
      render(<LoadingSpinner />);
      
      expect(screen.getByText('Loading RSS feed...')).toBeInTheDocument();
    });

    it('should render with custom message', () => {
      const customMessage = 'Please wait...';
      render(<LoadingSpinner message={customMessage} />);
      
      expect(screen.getByText(customMessage)).toBeInTheDocument();
    });

    it('should render spinner container', () => {
      const { container } = render(<LoadingSpinner />);
      
      const spinnerContainer = container.querySelector('.loading-spinner');
      expect(spinnerContainer).toBeInTheDocument();
    });

    it('should render four spinner rings', () => {
      const { container } = render(<LoadingSpinner />);
      
      const spinnerRings = container.querySelectorAll('.spinner-ring');
      expect(spinnerRings).toHaveLength(4);
    });
  });

  describe('Accessibility', () => {
    it('should have role="status"', () => {
      const { container } = render(<LoadingSpinner />);
      
      const statusElement = container.querySelector('[role="status"]');
      expect(statusElement).toBeInTheDocument();
    });

    it('should have aria-live="polite"', () => {
      const { container } = render(<LoadingSpinner />);
      
      const liveElement = container.querySelector('[aria-live="polite"]');
      expect(liveElement).toBeInTheDocument();
    });

    it('should have accessible message text', () => {
      render(<LoadingSpinner message="Processing..." />);
      
      const message = screen.getByText('Processing...');
      expect(message).toBeVisible();
    });
  });

  describe('Props', () => {
    it('should handle undefined message prop', () => {
      render(<LoadingSpinner message={undefined} />);
      
      expect(screen.getByText('Loading RSS feed...')).toBeInTheDocument();
    });

    it('should handle empty string message', () => {
      const { container } = render(<LoadingSpinner message="" />);
      
      const message = container.querySelector('.loading-message');
      expect(message).toBeInTheDocument();
      expect(message).toHaveTextContent('');
    });

    it('should handle long messages', () => {
      const longMessage = 'Loading a very long RSS feed with lots of items...';
      render(<LoadingSpinner message={longMessage} />);
      
      expect(screen.getByText(longMessage)).toBeInTheDocument();
    });

    it('should handle special characters in message', () => {
      const specialMessage = 'Loading... 🔄 RSS Feed 📡';
      render(<LoadingSpinner message={specialMessage} />);
      
      expect(screen.getByText(specialMessage)).toBeInTheDocument();
    });
  });

  describe('CSS Classes', () => {
    it('should have loading-container class', () => {
      const { container } = render(<LoadingSpinner />);
      
      const containerDiv = container.firstChild;
      expect(containerDiv).toHaveClass('loading-container');
    });

    it('should have loading-message class on message', () => {
      const { container } = render(<LoadingSpinner />);
      
      const message = container.querySelector('.loading-message');
      expect(message).toBeInTheDocument();
      expect(message).toHaveTextContent('Loading RSS feed...');
    });
  });
});
