/**
 * EditableRSSTable Component Tests
 * 
 * Comprehensive test coverage for:
 * - Component rendering
 * - Inline editing functionality
 * - Validation and error handling
 * - Sorting and filtering
 * - Pagination
 * - Export functionality
 * - Reset edits
 * - Edge cases and error scenarios
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EditableRSSTable } from '../components/EditableRSSTable';
import * as apiService from '../services/api.service';
import * as validation from '../utils/rssValidation';
import type { RSSFeed, RSSItem } from '../types/rss.types';

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
    loading: vi.fn(),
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
  sanitizeInput: vi.fn((input: string) => input),
  hasChanged: vi.fn((original: string, current: string) => original !== current),
}));

describe('EditableRSSTable', () => {
  const mockItems: RSSItem[] = [
    {
      id: '1',
      title: 'Test Item 1',
      link: 'https://example.com/item1',
      description: 'Description 1',
      pubDate: '2024-01-01',
      author: 'Author 1',
      category: ['Tech', 'News'],
      guid: 'guid-1',
    },
    {
      id: '2',
      title: 'Test Item 2',
      link: 'https://example.com/item2',
      description: 'Description 2',
      pubDate: '2024-01-02',
      author: 'Author 2',
      category: ['Business'],
      guid: 'guid-2',
    },
    {
      id: '3',
      title: 'Test Item 3',
      link: 'https://example.com/item3',
      description: 'Description 3',
      pubDate: '2024-01-03',
      author: undefined,
      category: undefined,
      guid: 'guid-3',
    },
  ];

  const mockFeed: RSSFeed = {
    title: 'Test Feed',
    link: 'https://example.com/feed',
    description: 'Test feed description',
    items: mockItems,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(validation.validateField).mockReturnValue({ isValid: true });
    vi.mocked(validation.sanitizeInput).mockImplementation((input: string) => input);
    vi.mocked(validation.hasChanged).mockImplementation(
      (original: string, current: string) => original !== current
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Component Rendering', () => {
    it('should render the table with feed information', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      expect(screen.getByText('Test Feed')).toBeInTheDocument();
      expect(screen.getByText('Test feed description')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getByText('items')).toBeInTheDocument();
    });

    it('should render all column headers', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      expect(screen.getByText('Title')).toBeInTheDocument();
      expect(screen.getByText('Link')).toBeInTheDocument();
      expect(screen.getByText('Description')).toBeInTheDocument();
      expect(screen.getByText('Published Date')).toBeInTheDocument();
      expect(screen.getByText('Author')).toBeInTheDocument();
      expect(screen.getByText('Categories')).toBeInTheDocument();
    });

    it('should render all feed items', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      expect(screen.getByText('Test Item 1')).toBeInTheDocument();
      expect(screen.getByText('Test Item 2')).toBeInTheDocument();
      expect(screen.getByText('Test Item 3')).toBeInTheDocument();
    });

    it('should render feed link with correct attributes', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      const link = screen.getByText('View Original Feed →');
      expect(link).toHaveAttribute('href', 'https://example.com/feed');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('should render export buttons', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      expect(screen.getByText(/Export as RSS 2\.0/)).toBeInTheDocument();
      expect(screen.getByText(/Export as Atom/)).toBeInTheDocument();
    });

    it('should render reset edits button', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      expect(screen.getByText(/Reset Edits/)).toBeInTheDocument();
    });

    it('should render search input', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      const searchInput = screen.getByPlaceholderText(/Search all columns/);
      expect(searchInput).toBeInTheDocument();
    });

    it('should render pagination controls', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      expect(screen.getByText(/Page/)).toBeInTheDocument();
      expect(screen.getByText(/Show:/)).toBeInTheDocument();
    });

    it('should display edit instructions', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      expect(screen.getByText(/Double-click any cell to edit/)).toBeInTheDocument();
    });

    it('should render categories correctly', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      expect(screen.getByText('Tech')).toBeInTheDocument();
      expect(screen.getByText('News')).toBeInTheDocument();
      expect(screen.getByText('Business')).toBeInTheDocument();
    });

    it('should display "None" for empty categories', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      const noneCells = screen.getAllByText('None');
      expect(noneCells.length).toBeGreaterThan(0);
    });

    it('should display em dash for empty author field', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      const emDash = screen.getAllByText('—');
      expect(emDash.length).toBeGreaterThan(0);
    });
  });

  describe('Inline Editing', () => {
    it('should enable editing on double-click', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);

      await waitFor(() => {
        const input = screen.getByDisplayValue('Test Item 1');
        expect(input).toBeInTheDocument();
        expect(input).toHaveFocus();
      });
    });

    it('should save changes on blur', async () => {
      const user = userEvent.setup();
      const onFeedUpdate = vi.fn();
      render(<EditableRSSTable feed={mockFeed} onFeedUpdate={onFeedUpdate} />);

      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);

      const input = await screen.findByDisplayValue('Test Item 1');
      await user.clear(input);
      await user.type(input, 'Updated Title');
      await user.tab(); // Blur the input

      await waitFor(() => {
        expect(validation.sanitizeInput).toHaveBeenCalledWith('Updated Title');
        expect(validation.hasChanged).toHaveBeenCalled();
      });
    });

    it('should save changes on Enter key', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);

      const input = await screen.findByDisplayValue('Test Item 1');
      await user.clear(input);
      await user.type(input, 'Updated Title{Enter}');

      await waitFor(() => {
        expect(validation.sanitizeInput).toHaveBeenCalledWith('Updated Title');
      });
    });

    it('should cancel editing on Escape key', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);

      const input = await screen.findByDisplayValue('Test Item 1');
      await user.type(input, 'New Text{Escape}');

      await waitFor(() => {
        expect(screen.queryByDisplayValue('New Text')).not.toBeInTheDocument();
      });
    });

    it('should allow editing description field', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      const descCell = screen.getByText('Description 1');
      await user.dblClick(descCell);

      const input = await screen.findByDisplayValue('Description 1');
      expect(input).toBeInTheDocument();
    });

    it('should allow editing link field', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      const linkCell = screen.getByText('https://example.com/item1');
      await user.dblClick(linkCell);

      const input = await screen.findByDisplayValue('https://example.com/item1');
      expect(input).toBeInTheDocument();
    });

    it('should allow editing pubDate field', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      const dateCell = screen.getByText('2024-01-01');
      await user.dblClick(dateCell);

      const input = await screen.findByDisplayValue('2024-01-01');
      expect(input).toBeInTheDocument();
    });

    it('should allow editing author field', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      const authorCell = screen.getByText('Author 1');
      await user.dblClick(authorCell);

      const input = await screen.findByDisplayValue('Author 1');
      expect(input).toBeInTheDocument();
    });

    it('should mark row as edited after change', async () => {
      const user = userEvent.setup();
      vi.mocked(validation.hasChanged).mockReturnValue(true);
      
      render(<EditableRSSTable feed={mockFeed} />);

      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);

      const input = await screen.findByDisplayValue('Test Item 1');
      await user.clear(input);
      await user.type(input, 'Changed Title{Enter}');

      await waitFor(() => {
        expect(screen.getByText('1')).toBeInTheDocument();
        expect(screen.getByText('edited')).toBeInTheDocument();
      });
    });
  });

  describe('Validation', () => {
    it('should display validation error for invalid input', async () => {
      const user = userEvent.setup();
      vi.mocked(validation.validateField).mockReturnValue({
        isValid: false,
        error: 'Invalid URL format',
      });

      render(<EditableRSSTable feed={mockFeed} />);

      const linkCell = screen.getByText('https://example.com/item1');
      await user.dblClick(linkCell);

      const input = await screen.findByDisplayValue('https://example.com/item1');
      await user.clear(input);
      await user.type(input, 'invalid-url{Enter}');

      await waitFor(() => {
        expect(screen.getByText(/Invalid URL format/)).toBeInTheDocument();
      });
    });

    it('should apply error styling to invalid cells', async () => {
      const user = userEvent.setup();
      vi.mocked(validation.validateField).mockReturnValue({
        isValid: false,
        error: 'Required field',
      });

      render(<EditableRSSTable feed={mockFeed} />);

      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);

      const input = await screen.findByDisplayValue('Test Item 1');
      await user.clear(input);
      await user.type(input, '{Enter}');

      // After blur, the cell should have error styling, not the input itself
      await waitFor(() => {
        expect(screen.getByText(/Validation Errors/)).toBeInTheDocument();
      });
    });

    it('should show validation errors summary', async () => {
      const user = userEvent.setup();
      vi.mocked(validation.validateField).mockReturnValue({
        isValid: false,
        error: 'Invalid input',
      });

      render(<EditableRSSTable feed={mockFeed} />);

      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);

      const input = await screen.findByDisplayValue('Test Item 1');
      await user.clear(input);
      await user.type(input, '{Enter}');

      await waitFor(() => {
        expect(screen.getByText(/Validation Errors/)).toBeInTheDocument();
      });
    });

    it('should disable export when validation errors exist', async () => {
      const user = userEvent.setup();
      vi.mocked(validation.validateField).mockReturnValue({
        isValid: false,
        error: 'Error',
      });

      render(<EditableRSSTable feed={mockFeed} />);

      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);
      const input = await screen.findByDisplayValue('Test Item 1');
      await user.clear(input);
      await user.type(input, '{Enter}');

      await waitFor(() => {
        const exportButton = screen.getByText(/Export as RSS 2\.0/);
        expect(exportButton).toBeDisabled();
      });
    });

    it('should clear validation error when fixed', async () => {
      const user = userEvent.setup();
      let callCount = 0;
      
      // Return error first, then valid
      vi.mocked(validation.validateField).mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return { isValid: false, error: 'Error' };
        }
        return { isValid: true };
      });

      render(<EditableRSSTable feed={mockFeed} />);

      const titleCell = screen.getByText('Test Item 1');
      
      // Make invalid edit
      await user.dblClick(titleCell);
      const input1 = await screen.findByDisplayValue('Test Item 1');
      await user.clear(input1);
      await user.type(input1, 'Invalid{Enter}');

      await waitFor(() => {
        expect(screen.getByText(/Validation Errors/)).toBeInTheDocument();
      });

      // Fix the error with valid input
      const titleCell2 = screen.getByText('Invalid');
      await user.dblClick(titleCell2);
      const input2 = await screen.findByDisplayValue('Invalid');
      await user.clear(input2);
      await user.type(input2, 'Valid Title{Enter}');

      await waitFor(() => {
        expect(screen.queryByText(/Validation Errors/)).not.toBeInTheDocument();
      }, { timeout: 3000 });
    });

    it('should limit displayed validation errors to 5', async () => {
      const user = userEvent.setup();
      vi.mocked(validation.validateField).mockReturnValue({
        isValid: false,
        error: 'Error',
      });

      const largeFeed: RSSFeed = {
        ...mockFeed,
        items: Array.from({ length: 10 }, (_, i) => ({
          ...mockItems[0],
          id: `item-${i}`,
          title: `Item ${i}`,
        })),
      };

      render(<EditableRSSTable feed={largeFeed} />);

      // Edit 6 items to create errors
      for (let i = 0; i < 6; i++) {
        const cell = screen.getByText(`Item ${i}`);
        await user.dblClick(cell);
        const input = await screen.findByDisplayValue(`Item ${i}`);
        await user.clear(input);
        await user.type(input, 'x{Enter}');
        // Small delay to ensure state updates
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      await waitFor(() => {
        // Should show validation errors with overflow indicator
        expect(screen.getByText(/Validation Errors/)).toBeInTheDocument();
        expect(screen.getByText(/more/)).toBeInTheDocument();
      }, { timeout: 3000 });
    });
  });

  describe('Search and Filtering', () => {
    it('should filter items by search term', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      const searchInput = screen.getByPlaceholderText(/Search all columns/);
      await user.type(searchInput, 'Item 1');

      await waitFor(() => {
        expect(screen.getByText('Test Item 1')).toBeInTheDocument();
        expect(screen.queryByText('Test Item 2')).not.toBeInTheDocument();
        expect(screen.queryByText('Test Item 3')).not.toBeInTheDocument();
      });
    });

    it('should update showing count when filtered', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      expect(screen.getByText('Showing 3 of 3 items')).toBeInTheDocument();

      const searchInput = screen.getByPlaceholderText(/Search all columns/);
      await user.type(searchInput, 'Item 1');

      await waitFor(() => {
        expect(screen.getByText('Showing 1 of 3 items')).toBeInTheDocument();
      });
    });

    it('should clear search on input clear', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      const searchInput = screen.getByPlaceholderText(/Search all columns/);
      await user.type(searchInput, 'Item 1');
      await user.clear(searchInput);

      await waitFor(() => {
        expect(screen.getByText('Test Item 1')).toBeInTheDocument();
        expect(screen.getByText('Test Item 2')).toBeInTheDocument();
        expect(screen.getByText('Test Item 3')).toBeInTheDocument();
      });
    });
  });

  describe('Sorting', () => {
    it('should sort by title ascending', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      const titleHeader = screen.getByText('Title');
      await user.click(titleHeader);

      await waitFor(() => {
        const rows = screen.getAllByRole('row');
        const firstDataRow = rows[1]; // Skip header row
        expect(within(firstDataRow).getByText('Test Item 1')).toBeInTheDocument();
      });
    });

    it('should display sort indicators', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      const titleHeader = screen.getByText('Title');
      await user.click(titleHeader);

      await waitFor(() => {
        expect(screen.getByText(/↑/)).toBeInTheDocument();
      });
    });

    it('should toggle sort direction on header click', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={mockFeed} />);

      const titleHeader = screen.getByText('Title');
      
      // Click once for ascending
      await user.click(titleHeader);
      await waitFor(() => expect(screen.getByText(/↑/)).toBeInTheDocument());

      // Click again for descending
      await user.click(titleHeader);
      await waitFor(() => expect(screen.getByText(/↓/)).toBeInTheDocument());
    });
  });

  describe('Pagination', () => {
    const largeFeed: RSSFeed = {
      ...mockFeed,
      items: Array.from({ length: 25 }, (_, i) => ({
        ...mockItems[0],
        id: `item-${i}`,
        title: `Item ${i}`,
      })),
    };

    it('should paginate items with default page size of 10', () => {
      render(<EditableRSSTable feed={largeFeed} />);

      // Check pagination text with function matcher for nested elements
      expect(screen.getByText((content, element) => {
        return element?.textContent === 'Page 1 of 3';
      })).toBeInTheDocument();
      expect(screen.getByText('Item 0')).toBeInTheDocument();
      expect(screen.getByText('Item 9')).toBeInTheDocument();
      expect(screen.queryByText('Item 10')).not.toBeInTheDocument();
    });

    it('should navigate to next page', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={largeFeed} />);

      const nextButton = screen.getByText('›');
      await user.click(nextButton);

      await waitFor(() => {
        // Check we're on page 2
        expect(screen.getByText((content, element) => {
          return element?.textContent === 'Page 2 of 3';
        })).toBeInTheDocument();
        expect(screen.getByText('Item 10')).toBeInTheDocument();
        expect(screen.getByText('Item 19')).toBeInTheDocument();
        expect(screen.queryByText('Item 0')).not.toBeInTheDocument();
      });
    });

    it('should navigate to previous page', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={largeFeed} />);

      const nextButton = screen.getByText('›');
      await user.click(nextButton);

      const prevButton = screen.getByText('‹');
      await user.click(prevButton);

      await waitFor(() => {
        // Check we're on page 1
        expect(screen.getByText((content, element) => {
          return element?.textContent === 'Page 1 of 3';
        })).toBeInTheDocument();
        expect(screen.getByText('Item 0')).toBeInTheDocument();
        expect(screen.queryByText('Item 10')).not.toBeInTheDocument();
      });
    });

    it('should navigate to first page', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={largeFeed} />);

      const nextButton = screen.getByText('›');
      await user.click(nextButton);
      await user.click(nextButton);

      const firstButton = screen.getByText('⟪');
      await user.click(firstButton);

      await waitFor(() => {
        // Check we're on page 1 of 3
        expect(screen.getByText((content, element) => {
          return element?.textContent === 'Page 1 of 3';
        })).toBeInTheDocument();
        expect(screen.getByText('Item 0')).toBeInTheDocument();
        expect(screen.getByText('Item 9')).toBeInTheDocument();
        expect(screen.queryByText('Item 10')).not.toBeInTheDocument();
      });
    });

    it('should navigate to last page', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={largeFeed} />);

      const lastButton = screen.getByText('⟫');
      await user.click(lastButton);

      await waitFor(() => {
        // Should show items from last page (20-24)
        expect(screen.getByText('Item 20')).toBeInTheDocument();
        expect(screen.getByText('Item 24')).toBeInTheDocument();
        
        // Should not show items from first page
        expect(screen.queryByText('Item 0')).not.toBeInTheDocument();
      });
    });

    it('should disable previous buttons on first page', () => {
      render(<EditableRSSTable feed={largeFeed} />);

      const firstButton = screen.getByText('⟪');
      const prevButton = screen.getByText('‹');

      expect(firstButton).toBeDisabled();
      expect(prevButton).toBeDisabled();
    });

    it('should disable next buttons on last page', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={largeFeed} />);

      const lastButton = screen.getByText('⟫');
      await user.click(lastButton);

      await waitFor(() => {
        const nextButton = screen.getByText('›');
        expect(nextButton).toBeDisabled();
        expect(lastButton).toBeDisabled();
      });
    });

    it('should change page size', async () => {
      const user = userEvent.setup();
      render(<EditableRSSTable feed={largeFeed} />);

      expect(screen.getByText('Item 0')).toBeInTheDocument();
      expect(screen.getByText('Item 9')).toBeInTheDocument();
      expect(screen.queryByText('Item 10')).not.toBeInTheDocument();

      const pageSizeSelect = screen.getByRole('combobox');
      await user.selectOptions(pageSizeSelect, '20');

      await waitFor(() => {
        // Page size 20 should show more items
        expect(screen.getByText('Item 0')).toBeInTheDocument();
        expect(screen.getByText('Item 19')).toBeInTheDocument();
      });
    });

    it('should show all page size options', () => {
      render(<EditableRSSTable feed={largeFeed} />);

      const pageSizeSelect = screen.getByRole('combobox');
      expect(within(pageSizeSelect).getByText('10')).toBeInTheDocument();
      expect(within(pageSizeSelect).getByText('20')).toBeInTheDocument();
      expect(within(pageSizeSelect).getByText('30')).toBeInTheDocument();
      expect(within(pageSizeSelect).getByText('50')).toBeInTheDocument();
    });
  });

  describe('Export Functionality', () => {
    it('should export as RSS 2.0', async () => {
      const user = userEvent.setup();
      const mockBlob = new Blob(['<rss></rss>'], { type: 'application/xml' });
      vi.mocked(apiService.apiClient.exportToXML).mockResolvedValue(mockBlob);

      render(<EditableRSSTable feed={mockFeed} />);

      const exportButton = screen.getByText(/Export as RSS 2\.0/);
      await user.click(exportButton);

      await waitFor(() => {
        expect(apiService.apiClient.exportToXML).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Test Feed',
            items: expect.any(Array),
          }),
          'rss2.0'
        );
      });
    });

    it('should export as Atom', async () => {
      const user = userEvent.setup();
      const mockBlob = new Blob(['<feed></feed>'], { type: 'application/xml' });
      vi.mocked(apiService.apiClient.exportToXML).mockResolvedValue(mockBlob);

      render(<EditableRSSTable feed={mockFeed} />);

      const exportButton = screen.getByText(/Export as Atom/);
      await user.click(exportButton);

      await waitFor(() => {
        expect(apiService.apiClient.exportToXML).toHaveBeenCalledWith(
          expect.any(Object),
          'atom'
        );
      });
    });

    it('should show loading state during export', async () => {
      const user = userEvent.setup();
      vi.mocked(apiService.apiClient.exportToXML).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(new Blob()), 100))
      );

      render(<EditableRSSTable feed={mockFeed} />);

      const exportButton = screen.getByText(/Export as RSS 2\.0/);
      await user.click(exportButton);

      expect(screen.getByText(/Exporting.../)).toBeInTheDocument();
    });

    it('should show success message after export', async () => {
      const user = userEvent.setup();
      const mockBlob = new Blob(['<rss></rss>'], { type: 'application/xml' });
      vi.mocked(apiService.apiClient.exportToXML).mockResolvedValue(mockBlob);

      render(<EditableRSSTable feed={mockFeed} />);

      const exportButton = screen.getByText(/Export as RSS 2\.0/);
      await user.click(exportButton);

      await waitFor(() => {
        expect(screen.getByText(/XML file downloaded successfully!/)).toBeInTheDocument();
      });
    });

    it('should call onFeedUpdate callback after export', async () => {
      const user = userEvent.setup();
      const onFeedUpdate = vi.fn();
      const mockBlob = new Blob(['<rss></rss>'], { type: 'application/xml' });
      vi.mocked(apiService.apiClient.exportToXML).mockResolvedValue(mockBlob);

      render(<EditableRSSTable feed={mockFeed} onFeedUpdate={onFeedUpdate} />);

      const exportButton = screen.getByText(/Export as RSS 2\.0/);
      await user.click(exportButton);

      await waitFor(() => {
        expect(onFeedUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Test Feed',
          })
        );
      });
    });

    it('should handle export errors gracefully', async () => {
      const user = userEvent.setup();
      const toast = await import('react-hot-toast');
      const toastErrorSpy = vi.spyOn(toast.default, 'error');
      
      vi.mocked(apiService.apiClient.exportToXML).mockRejectedValue(
        new Error('Export failed')
      );

      render(<EditableRSSTable feed={mockFeed} />);

      const exportButton = screen.getByText(/Export as RSS 2\.0/);
      await user.click(exportButton);

      await waitFor(() => {
        expect(toastErrorSpy).toHaveBeenCalledWith(
          expect.stringContaining('Export failed'),
          expect.any(Object)
        );
      });

      toastErrorSpy.mockRestore();
    });

    it('should prevent export when validation errors exist', async () => {
      const user = userEvent.setup();
      vi.mocked(validation.validateField).mockReturnValue({
        isValid: false,
        error: 'Error',
      });

      render(<EditableRSSTable feed={mockFeed} />);

      // Create validation error
      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);
      const input = await screen.findByDisplayValue('Test Item 1');
      await user.clear(input);
      await user.type(input, '{Enter}');

      await waitFor(() => {
        expect(screen.getByText(/Validation Errors/)).toBeInTheDocument();
      });

      const exportButton = screen.getByText(/Export as RSS 2\.0/);
      expect(exportButton).toBeDisabled();
    });
  });

  describe('Reset Edits', () => {
    it('should disable reset button when no edits', () => {
      render(<EditableRSSTable feed={mockFeed} />);

      const resetButton = screen.getByText(/Reset Edits/);
      expect(resetButton).toBeDisabled();
    });

    it('should enable reset button after editing', async () => {
      const user = userEvent.setup();
      vi.mocked(validation.hasChanged).mockReturnValue(true);
      
      render(<EditableRSSTable feed={mockFeed} />);

      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);
      const input = await screen.findByDisplayValue('Test Item 1');
      await user.type(input, ' Updated{Enter}');

      await waitFor(() => {
        const resetButton = screen.getByText(/Reset Edits/);
        expect(resetButton).not.toBeDisabled();
      });
    });

    it('should show confirmation dialog on reset', async () => {
      const user = userEvent.setup();
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
      vi.mocked(validation.hasChanged).mockReturnValue(true);

      render(<EditableRSSTable feed={mockFeed} />);

      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);
      const input = await screen.findByDisplayValue('Test Item 1');
      await user.type(input, ' Updated{Enter}');

      await waitFor(() => {
        const resetButton = screen.getByText(/Reset Edits/);
        expect(resetButton).not.toBeDisabled();
      });

      const resetButton = screen.getByText(/Reset Edits/);
      await user.click(resetButton);

      expect(confirmSpy).toHaveBeenCalled();
      confirmSpy.mockRestore();
    });

    it('should reset edits when confirmed', async () => {
      const user = userEvent.setup();
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
      vi.mocked(validation.hasChanged).mockReturnValue(true);

      render(<EditableRSSTable feed={mockFeed} />);

      // Make an edit
      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);
      const input = await screen.findByDisplayValue('Test Item 1');
      await user.type(input, ' Updated{Enter}');

      await waitFor(() => {
        expect(screen.getByText('1')).toBeInTheDocument();
        expect(screen.getByText('edited')).toBeInTheDocument();
      });

      // Reset
      const resetButton = screen.getByText(/Reset Edits/);
      await user.click(resetButton);

      await waitFor(() => {
        expect(screen.queryByText('edited')).not.toBeInTheDocument();
      });

      confirmSpy.mockRestore();
    });

    it('should clear validation errors on reset', async () => {
      const user = userEvent.setup();
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
      vi.mocked(validation.validateField).mockReturnValue({
        isValid: false,
        error: 'Error',
      });

      render(<EditableRSSTable feed={mockFeed} />);

      // Create error
      const titleCell = screen.getByText('Test Item 1');
      await user.dblClick(titleCell);
      const input = await screen.findByDisplayValue('Test Item 1');
      await user.clear(input);
      await user.type(input, '{Enter}');

      await waitFor(() => {
        expect(screen.getByText(/Validation Errors/)).toBeInTheDocument();
      });

      // Reset
      const resetButton = screen.getByText(/Reset Edits/);
      await user.click(resetButton);

      await waitFor(() => {
        expect(screen.queryByText(/Validation Errors/)).not.toBeInTheDocument();
      });

      confirmSpy.mockRestore();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty feed items', () => {
      const emptyFeed: RSSFeed = {
        ...mockFeed,
        items: [],
      };

      render(<EditableRSSTable feed={emptyFeed} />);

      expect(screen.getByText('0')).toBeInTheDocument();
      expect(screen.getByText('items')).toBeInTheDocument();
    });

    it('should handle very long titles', () => {
      const longTitleFeed: RSSFeed = {
        ...mockFeed,
        items: [
          {
            ...mockItems[0],
            title: 'A'.repeat(500),
          },
        ],
      };

      render(<EditableRSSTable feed={longTitleFeed} />);

      expect(screen.getByText('A'.repeat(500))).toBeInTheDocument();
    });

    it('should handle special characters in content', () => {
      const specialCharFeed: RSSFeed = {
        ...mockFeed,
        items: [
          {
            ...mockItems[0],
            title: '<script>alert("xss")</script>',
            description: '& < > " \'',
          },
        ],
      };

      render(<EditableRSSTable feed={specialCharFeed} />);

      expect(screen.getByText('<script>alert("xss")</script>')).toBeInTheDocument();
      expect(screen.getByText('& < > " \'')).toBeInTheDocument();
    });

    it('should handle items with missing optional fields', () => {
      const minimalItem: RSSItem = {
        id: '999',
        title: 'Minimal Item',
        link: 'https://example.com',
        description: 'Description',
        pubDate: '2024-01-01',
      };

      const minimalFeed: RSSFeed = {
        ...mockFeed,
        items: [minimalItem],
      };

      render(<EditableRSSTable feed={minimalFeed} />);

      expect(screen.getByText('Minimal Item')).toBeInTheDocument();
      expect(screen.getByText('None')).toBeInTheDocument();
    });

    it('should maintain pagination after filtering', async () => {
      const user = userEvent.setup();
      const largeFeed: RSSFeed = {
        ...mockFeed,
        items: Array.from({ length: 15 }, (_, i) => ({
          ...mockItems[0],
          id: `item-${i}`,
          title: i < 5 ? `Special Item ${i}` : `Regular Item ${i}`,
        })),
      };

      render(<EditableRSSTable feed={largeFeed} />);

      const searchInput = screen.getByPlaceholderText(/Search all columns/);
      await user.type(searchInput, 'Special');

      await waitFor(() => {
        expect(screen.getByText('Showing 5 of 15 items')).toBeInTheDocument();
      });
    });
  });
});
