/**
 * TableSkeleton Component Tests
 * 
 * Tests cover:
 * - Rendering with default props
 * - Custom row counts
 * - Custom messages
 * - Skeleton structure
 * - Animations
 * - Accessibility
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TableSkeleton } from '../components/TableSkeleton';

describe('TableSkeleton', () => {
  describe('Rendering', () => {
    it('should render skeleton component', () => {
      const { container } = render(<TableSkeleton />);
      expect(container.querySelector('.skeleton-container')).toBeInTheDocument();
    });

    it('should render default message', () => {
      render(<TableSkeleton />);
      expect(screen.getByText('Loading RSS feed...')).toBeInTheDocument();
    });

    it('should render custom message', () => {
      const customMessage = 'Loading feed data...';
      render(<TableSkeleton message={customMessage} />);
      expect(screen.getByText(customMessage)).toBeInTheDocument();
    });

    it('should not render message when empty string provided', () => {
      const { container } = render(<TableSkeleton message="" />);
      const message = container.querySelector('.skeleton-message');
      expect(message).not.toBeInTheDocument();
    });

    it('should render without message when undefined', () => {
      const { container } = render(<TableSkeleton message={undefined} />);
      const message = container.querySelector('.skeleton-message');
      expect(message).toBeInTheDocument(); // Default message is shown
    });
  });

  describe('Skeleton Rows', () => {
    it('should render default 5 rows', () => {
      const { container } = render(<TableSkeleton />);
      const rows = container.querySelectorAll('.skeleton-row');
      expect(rows).toHaveLength(5);
    });

    it('should render custom number of rows', () => {
      const { container } = render(<TableSkeleton rows={3} />);
      const rows = container.querySelectorAll('.skeleton-row');
      expect(rows).toHaveLength(3);
    });

    it('should render 10 rows when specified', () => {
      const { container } = render(<TableSkeleton rows={10} />);
      const rows = container.querySelectorAll('.skeleton-row');
      expect(rows).toHaveLength(10);
    });

    it('should render 1 row when specified', () => {
      const { container } = render(<TableSkeleton rows={1} />);
      const rows = container.querySelectorAll('.skeleton-row');
      expect(rows).toHaveLength(1);
    });

    it('should handle zero rows', () => {
      const { container } = render(<TableSkeleton rows={0} />);
      const rows = container.querySelectorAll('.skeleton-row');
      expect(rows).toHaveLength(0);
    });
  });

  describe('Table Structure', () => {
    it('should render table header', () => {
      const { container } = render(<TableSkeleton />);
      expect(container.querySelector('.skeleton-header')).toBeInTheDocument();
    });

    it('should render 4 header cells', () => {
      const { container } = render(<TableSkeleton />);
      const headerCells = container.querySelectorAll('.skeleton-header-cell');
      expect(headerCells).toHaveLength(4);
    });

    it('should render table body', () => {
      const { container } = render(<TableSkeleton />);
      expect(container.querySelector('.skeleton-body')).toBeInTheDocument();
    });

    it('should render table footer', () => {
      const { container } = render(<TableSkeleton />);
      expect(container.querySelector('.skeleton-footer')).toBeInTheDocument();
    });

    it('should render footer buttons', () => {
      const { container } = render(<TableSkeleton />);
      const buttons = container.querySelectorAll('.skeleton-button');
      expect(buttons.length).toBeGreaterThan(0);
    });
  });

  describe('Cell Structure', () => {
    it('should render title cells in each row', () => {
      const { container } = render(<TableSkeleton rows={3} />);
      const titleCells = container.querySelectorAll('.skeleton-cell-title');
      // Header + 3 rows = 4 title cells
      expect(titleCells.length).toBeGreaterThanOrEqual(3);
    });

    it('should render description cells in each row', () => {
      const { container } = render(<TableSkeleton rows={3} />);
      const descCells = container.querySelectorAll('.skeleton-cell-description');
      expect(descCells.length).toBeGreaterThanOrEqual(3);
    });

    it('should render link cells in each row', () => {
      const { container } = render(<TableSkeleton rows={3} />);
      const linkCells = container.querySelectorAll('.skeleton-cell-link');
      expect(linkCells.length).toBeGreaterThanOrEqual(3);
    });

    it('should render date cells in each row', () => {
      const { container } = render(<TableSkeleton rows={3} />);
      const dateCells = container.querySelectorAll('.skeleton-cell-date');
      expect(dateCells.length).toBeGreaterThanOrEqual(3);
    });

    it('should have shimmer elements in cells', () => {
      const { container } = render(<TableSkeleton rows={1} />);
      const shimmers = container.querySelectorAll('.skeleton-shimmer');
      expect(shimmers.length).toBeGreaterThan(0);
    });
  });

  describe('Shimmer Effects', () => {
    it('should have short text shimmers', () => {
      const { container } = render(<TableSkeleton />);
      const shortText = container.querySelectorAll('.skeleton-text-short');
      expect(shortText.length).toBeGreaterThan(0);
    });

    it('should have medium text shimmers', () => {
      const { container } = render(<TableSkeleton />);
      const mediumText = container.querySelectorAll('.skeleton-text-medium');
      expect(mediumText.length).toBeGreaterThan(0);
    });

    it('should have long text shimmers', () => {
      const { container } = render(<TableSkeleton />);
      const longText = container.querySelectorAll('.skeleton-text-long');
      expect(longText.length).toBeGreaterThan(0);
    });
  });

  describe('Accessibility', () => {
    it('should have role="status"', () => {
      render(<TableSkeleton />);
      const skeleton = screen.getByRole('status');
      expect(skeleton).toBeInTheDocument();
    });

    it('should have aria-live="polite"', () => {
      const { container } = render(<TableSkeleton />);
      const skeleton = container.querySelector('[aria-live="polite"]');
      expect(skeleton).toBeInTheDocument();
    });

    it('should have aria-busy="true"', () => {
      const { container } = render(<TableSkeleton />);
      const skeleton = container.querySelector('[aria-busy="true"]');
      expect(skeleton).toBeInTheDocument();
    });

    it('should have screen reader text', () => {
      render(<TableSkeleton />);
      expect(screen.getByText('Loading table data, please wait...')).toBeInTheDocument();
    });

    it('should hide screen reader text visually', () => {
      const { container } = render(<TableSkeleton />);
      const srText = container.querySelector('.sr-only');
      expect(srText).toHaveClass('sr-only');
    });
  });

  describe('Styling', () => {
    it('should have skeleton container class', () => {
      const { container } = render(<TableSkeleton />);
      expect(container.querySelector('.skeleton-container')).toBeInTheDocument();
    });

    it('should have skeleton table class', () => {
      const { container } = render(<TableSkeleton />);
      expect(container.querySelector('.skeleton-table')).toBeInTheDocument();
    });

    it('should apply animation delay to rows', () => {
      const { container } = render(<TableSkeleton rows={3} />);
      const rows = container.querySelectorAll('.skeleton-row');
      
      rows.forEach((row, index) => {
        const style = (row as HTMLElement).style.animationDelay;
        expect(style).toBe(`${index * 0.1}s`);
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle very large row count', () => {
      const { container } = render(<TableSkeleton rows={50} />);
      const rows = container.querySelectorAll('.skeleton-row');
      expect(rows).toHaveLength(50);
    });

    it('should handle negative row count gracefully', () => {
      const { container } = render(<TableSkeleton rows={-1} />);
      const rows = container.querySelectorAll('.skeleton-row');
      expect(rows).toHaveLength(0);
    });

    it('should handle very long message', () => {
      const longMessage = 'Loading a very long RSS feed with many items from the backend server, please wait while we fetch and parse all the data...';
      render(<TableSkeleton message={longMessage} />);
      expect(screen.getByText(longMessage)).toBeInTheDocument();
    });

    it('should handle special characters in message', () => {
      const specialMessage = 'Loading... 🔄 RSS Feed 📡 (50%)';
      render(<TableSkeleton message={specialMessage} />);
      expect(screen.getByText(specialMessage)).toBeInTheDocument();
    });

    it('should render correctly with all props', () => {
      const { container } = render(
        <TableSkeleton rows={7} message="Custom loading message" />
      );
      
      const rows = container.querySelectorAll('.skeleton-row');
      expect(rows).toHaveLength(7);
      expect(screen.getByText('Custom loading message')).toBeInTheDocument();
    });
  });

  describe('Component Structure', () => {
    it('should render footer left section', () => {
      const { container } = render(<TableSkeleton />);
      expect(container.querySelector('.skeleton-footer-left')).toBeInTheDocument();
    });

    it('should render footer right section', () => {
      const { container } = render(<TableSkeleton />);
      expect(container.querySelector('.skeleton-footer-right')).toBeInTheDocument();
    });

    it('should have correct number of elements per row', () => {
      const { container } = render(<TableSkeleton rows={1} />);
      const row = container.querySelector('.skeleton-row');
      const cells = row?.querySelectorAll('.skeleton-cell');
      expect(cells).toHaveLength(4); // Title, Description, Link, Date
    });

    it('should maintain consistent structure across rows', () => {
      const { container } = render(<TableSkeleton rows={3} />);
      const rows = container.querySelectorAll('.skeleton-row');
      
      rows.forEach(row => {
        const cells = row.querySelectorAll('.skeleton-cell');
        expect(cells).toHaveLength(4);
      });
    });
  });

  describe('Integration', () => {
    it('should be usable as loading state replacement', () => {
      const { container, rerender } = render(<TableSkeleton />);
      expect(container.querySelector('.skeleton-container')).toBeInTheDocument();
      
      // Simulate replacing with actual content
      rerender(<div>Actual content</div>);
      expect(container.querySelector('.skeleton-container')).not.toBeInTheDocument();
    });

    it('should support dynamic row updates', () => {
      const { container, rerender } = render(<TableSkeleton rows={3} />);
      let rows = container.querySelectorAll('.skeleton-row');
      expect(rows).toHaveLength(3);
      
      rerender(<TableSkeleton rows={5} />);
      rows = container.querySelectorAll('.skeleton-row');
      expect(rows).toHaveLength(5);
    });

    it('should support dynamic message updates', () => {
      const { rerender } = render(<TableSkeleton message="Loading..." />);
      expect(screen.getByText('Loading...')).toBeInTheDocument();
      
      rerender(<TableSkeleton message="Almost done..." />);
      expect(screen.getByText('Almost done...')).toBeInTheDocument();
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });
  });
});
