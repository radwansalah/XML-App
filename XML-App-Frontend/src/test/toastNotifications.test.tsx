/**
 * Toast Notifications Integration Tests
 * 
 * Tests verify toast notifications are properly integrated and called
 * with appropriate messages and durations.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { EditableRSSTable } from '../components/EditableRSSTable';
import * as apiService from '../services/api.service';
import * as validation from '../utils/rssValidation';
import type { RSSFeed } from '../types/rss.types';

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
  Toaster: () => null,
}));

// Mock the API client and validation
vi.mock('../services/api.service', () => ({
  apiClient: {
    exportToXML: vi.fn(),
  },
}));

vi.mock('../utils/rssValidation', () => ({
  validateField: vi.fn(),
  sanitizeInput: vi.fn((value: string) => value),
  hasChanged: vi.fn(() => true),
}));

describe('Toast Notifications', () => {
  const mockFeed: RSSFeed = {
    title: 'Test Feed',
    description: 'Test Description',
    link: 'https://example.com',
    items: [
      {
        id: '1',
        title: 'Test Item 1',
        description: 'Description 1',
        link: 'https://example.com/1',
        pubDate: '2024-01-01',
        author: 'Author 1',
      },
      {
        id: '2',
        title: 'Test Item 2',
        description: 'Description 2',
        link: 'https://example.com/2',
        pubDate: '2024-01-02',
        author: 'Author 2',
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(validation.validateField).mockReturnValue({
      isValid: true,
      sanitizedValue: 'test',
    });
  });

  describe('Export Success Toasts', () => {
    it('should show success toast on RSS 2.0 export', async () => {
      const user = userEvent.setup();
      const mockBlob = new Blob(['test'], { type: 'application/xml' });
      vi.mocked(apiService.apiClient.exportToXML).mockResolvedValue(mockBlob);

      render(<EditableRSSTable feed={mockFeed} />);

      const exportButton = screen.getByText(/Export as RSS 2\.0/);
      await user.click(exportButton);

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          'Successfully exported RSS2.0 feed!',
          expect.objectContaining({
            duration: 3000,
          })
        );
      });
    });

    it('should show success toast on Atom export', async () => {
      const user = userEvent.setup();
      const mockBlob = new Blob(['test'], { type: 'application/xml' });
      vi.mocked(apiService.apiClient.exportToXML).mockResolvedValue(mockBlob);

      render(<EditableRSSTable feed={mockFeed} />);

      const exportButton = screen.getByText(/Export as Atom/);
      await user.click(exportButton);

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          'Successfully exported ATOM feed!',
          expect.objectContaining({
            duration: 3000,
          })
        );
      });
    });
  });

  describe('Export Error Toasts', () => {
    it('should show error toast when export fails', async () => {
      const user = userEvent.setup();
      vi.mocked(apiService.apiClient.exportToXML).mockRejectedValue(
        new Error('Network error')
      );

      render(<EditableRSSTable feed={mockFeed} />);

      const exportButton = screen.getByText(/Export as RSS 2\.0/);
      await user.click(exportButton);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          'Export failed: Network error. Please try again.',
          expect.objectContaining({
            duration: 5000,
          })
        );
      });
    });

    it('should handle unknown errors gracefully', async () => {
      const user = userEvent.setup();
      vi.mocked(apiService.apiClient.exportToXML).mockRejectedValue(
        'String error' // Non-Error object
      );

      render(<EditableRSSTable feed={mockFeed} />);

      const exportButton = screen.getByText(/Export as RSS 2\.0/);
      await user.click(exportButton);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          expect.stringContaining('Export failed'),
          expect.any(Object)
        );
      });
    });
  });

  describe('Reset Success Toasts', () => {
    it('should show success toast when edits are reset', async () => {
      const user = userEvent.setup();
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

      render(<EditableRSSTable feed={mockFeed} />);

      // Make an edit
      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);
      const input = await screen.findByDisplayValue('Test Item 1');
      await user.clear(input);
      await user.type(input, 'Modified Title{Enter}');

      await waitFor(() => {
        expect(screen.getByText('Modified Title')).toBeInTheDocument();
      });

      // Reset edits
      const resetButton = screen.getByText(/Reset Edits/);
      await user.click(resetButton);

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          'Successfully reset 1 edit',
          expect.objectContaining({
            duration: 3000,
          })
        );
      });

      confirmSpy.mockRestore();
    });

    it('should show plural message for multiple edits', async () => {
      const user = userEvent.setup();
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

      render(<EditableRSSTable feed={mockFeed} />);

      // Make multiple edits
      const titleCell1 = screen.getByText('Test Item 1');
      await user.dblClick(titleCell1);
      const input1 = await screen.findByDisplayValue('Test Item 1');
      await user.clear(input1);
      await user.type(input1, 'Modified 1{Enter}');

      await waitFor(() => {
        expect(screen.getByText('Modified 1')).toBeInTheDocument();
      });

      const titleCell2 = screen.getByText('Test Item 2');
      await user.dblClick(titleCell2);
      const input2 = await screen.findByDisplayValue('Test Item 2');
      await user.clear(input2);
      await user.type(input2, 'Modified 2{Enter}');

      await waitFor(() => {
        expect(screen.getByText('Modified 2')).toBeInTheDocument();
      });

      // Reset edits
      const resetButton = screen.getByText(/Reset Edits/);
      await user.click(resetButton);

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          'Successfully reset 2 edits',
          expect.objectContaining({
            duration: 3000,
          })
        );
      });

      confirmSpy.mockRestore();
    });

    it('should not show toast when reset is cancelled', async () => {
      const user = userEvent.setup();
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

      render(<EditableRSSTable feed={mockFeed} />);

      // Make an edit
      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);
      const input = await screen.findByDisplayValue('Test Item 1');
      await user.clear(input);
      await user.type(input, 'Modified Title{Enter}');

      await waitFor(() => {
        expect(screen.getByText('Modified Title')).toBeInTheDocument();
      });

      vi.mocked(toast.success).mockClear();

      // Try to reset but cancel
      const resetButton = screen.getByText(/Reset Edits/);
      await user.click(resetButton);

      // Wait a bit to ensure no toast is called
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(toast.success).not.toHaveBeenCalled();

      confirmSpy.mockRestore();
    });
  });

  describe('Empty Link Handling', () => {
    it('should convert empty link strings to null when exporting', async () => {
      const user = userEvent.setup();
      const mockBlob = new Blob(['test'], { type: 'application/xml' });
      const exportSpy = vi.mocked(apiService.apiClient.exportToXML).mockResolvedValue(mockBlob);

      // Create feed with empty link string
      const feedWithEmptyLink: RSSFeed = {
        ...mockFeed,
        link: '',
        items: [
          {
            ...mockFeed.items[0],
            link: '',
          },
        ],
      };

      render(<EditableRSSTable feed={feedWithEmptyLink} />);

      const exportButton = screen.getByText(/Export as RSS 2\.0/);
      await user.click(exportButton);

      await waitFor(() => {
        expect(exportSpy).toHaveBeenCalled();
        const exportedFeed = exportSpy.mock.calls[0][0];
        
        // Verify empty strings were converted to null
        expect(exportedFeed.link).toBeNull();
        expect(exportedFeed.items[0].link).toBeNull();
      });
    });

    it('should preserve valid links when exporting', async () => {
      const user = userEvent.setup();
      const mockBlob = new Blob(['test'], { type: 'application/xml' });
      const exportSpy = vi.mocked(apiService.apiClient.exportToXML).mockResolvedValue(mockBlob);

      render(<EditableRSSTable feed={mockFeed} />);

      const exportButton = screen.getByText(/Export as RSS 2\.0/);
      await user.click(exportButton);

      await waitFor(() => {
        expect(exportSpy).toHaveBeenCalled();
        const exportedFeed = exportSpy.mock.calls[0][0];
        
        // Verify valid links were preserved
        expect(exportedFeed.link).toBe('https://example.com');
        expect(exportedFeed.items[0].link).toBe('https://example.com/1');
        expect(exportedFeed.items[1].link).toBe('https://example.com/2');
      });
    });
  });
});
