import React, { useMemo, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import type {
  SortingState,
  ColumnFiltersState,
  ColumnDef,
} from '@tanstack/react-table';
import type { RSSItem, RSSFeed } from '../types/rss.types';
import { validateField, sanitizeInput, hasChanged } from '../utils/rssValidation';
import { apiClient } from '../services/api.service';
import { useDebounce } from '../hooks/useDebounce';
import './EditableRSSTable.css';

interface EditableRSSTableProps {
  feed: RSSFeed;
  onFeedUpdate?: (updatedFeed: RSSFeed) => void;
}

interface CellError {
  rowId: string;
  field: string;
  error: string;
}

/**
 * Editable RSS Table Component with inline editing
 */
export const EditableRSSTable: React.FC<EditableRSSTableProps> = ({ feed, onFeedUpdate }) => {
  const [data, setData] = useState<RSSItem[]>(() =>
    feed.items.map(item => ({
      ...item,
      isEdited: false,
      originalData: {}
    }))
  );
  
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  // Search input state (updates immediately for responsive UI)
  const [searchInput, setSearchInput] = useState('');
  // Debounced search value (used for actual filtering - 300ms delay)
  const debouncedSearch = useDebounce(searchInput, 300);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });
  
  const [editingCell, setEditingCell] = useState<{ rowId: string; field: string } | null>(null);
  const [cellErrors, setCellErrors] = useState<CellError[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  // Track edited rows count
  const editedCount = useMemo(() => data.filter(item => item.isEdited).length, [data]);

  // Handle cell edit
  const handleCellEdit = useCallback((rowId: string, field: keyof RSSItem, value: string) => {
    const sanitized = sanitizeInput(value);
    
    setData(prev => prev.map(item => {
      if (item.id === rowId) {
        const original = item.originalData?.[field] ?? item[field];
        const isChanged = hasChanged(original as string, sanitized);
        
        return {
          ...item,
          [field]: sanitized,
          isEdited: isChanged || Object.keys(item.originalData || {}).length > 1,
          originalData: {
            ...item.originalData,
            [field]: original
          }
        };
      }
      return item;
    }));

    // Validate the field
    const validation = validateField(field, sanitized);
    setCellErrors(prev => {
      const filtered = prev.filter(e => !(e.rowId === rowId && e.field === field));
      if (!validation.isValid && validation.error) {
        return [...filtered, { rowId, field, error: validation.error }];
      }
      return filtered;
    });
  }, []);

  // Handle cell blur
  const handleCellBlur = useCallback(() => {
    setEditingCell(null);
  }, []);

  // Handle cell double-click
  const handleCellDoubleClick = useCallback((rowId: string, field: string) => {
    setEditingCell({ rowId, field });
  }, []);

  // Get cell error
  const getCellError = useCallback((rowId: string, field: string) => {
    return cellErrors.find(e => e.rowId === rowId && e.field === field)?.error;
  }, [cellErrors]);

  // Editable cell component
  const EditableCell = useCallback(({ rowId, field, value }: {
    rowId: string;
    field: keyof RSSItem;
    value: string;
  }) => {
    const isEditing = editingCell?.rowId === rowId && editingCell?.field === field;
    const error = getCellError(rowId, field);
    const item = data.find(d => d.id === rowId);
    const isChanged = item?.isEdited && hasChanged(
      item.originalData?.[field] as string,
      value
    );

    if (isEditing) {
      return (
        <input
          type="text"
          className={`editable-input ${error ? 'error' : ''}`}
          defaultValue={value}
          autoFocus
          onBlur={(e) => {
            handleCellEdit(rowId, field, e.target.value);
            handleCellBlur();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.currentTarget.blur();
            }
            if (e.key === 'Escape') {
              setEditingCell(null);
            }
          }}
        />
      );
    }

    return (
      <div
        className={`editable-cell ${isChanged ? 'edited' : ''} ${error ? 'has-error' : ''}`}
        onDoubleClick={() => handleCellDoubleClick(rowId, field)}
        title={error || 'Double-click to edit'}
      >
        <span className="cell-value">{value || '—'}</span>
        {isChanged && <span className="edit-indicator">✎</span>}
        {error && <span className="error-indicator" title={error}>⚠</span>}
      </div>
    );
  }, [editingCell, data, getCellError, handleCellEdit, handleCellBlur, handleCellDoubleClick]);

  const columns = useMemo<ColumnDef<RSSItem>[]>(
    () => [
      {
        id: 'status',
        header: '',
        cell: (info) => (
          <div className="row-status">
            {info.row.original.isEdited && (
              <span className="status-badge edited" title="This row has been edited">
                ✎
              </span>
            )}
          </div>
        ),
        size: 40,
        enableSorting: false,
      },
      {
        accessorKey: 'title',
        header: 'Title',
        cell: (info) => (
          <EditableCell
            rowId={info.row.original.id}
            field="title"
            value={info.getValue() as string}
          />
        ),
        size: 300,
      },
      {
        accessorKey: 'link',
        header: 'Link',
        cell: (info) => (
          <EditableCell
            rowId={info.row.original.id}
            field="link"
            value={info.getValue() as string}
          />
        ),
        size: 250,
      },
      {
        accessorKey: 'description',
        header: 'Description',
        cell: (info) => (
          <EditableCell
            rowId={info.row.original.id}
            field="description"
            value={info.getValue() as string}
          />
        ),
        size: 350,
      },
      {
        accessorKey: 'pubDate',
        header: 'Published Date',
        cell: (info) => (
          <EditableCell
            rowId={info.row.original.id}
            field="pubDate"
            value={info.getValue() as string}
          />
        ),
        size: 200,
      },
      {
        accessorKey: 'author',
        header: 'Author',
        cell: (info) => (
          <EditableCell
            rowId={info.row.original.id}
            field="author"
            value={(info.getValue() as string) || ''}
          />
        ),
        size: 150,
      },
      {
        id: 'category',
        accessorKey: 'category',
        header: 'Categories',
        cell: (info) => {
          const categories = info.getValue() as string[] | undefined;
          if (!categories || categories.length === 0) {
            return <span className="categories-empty">None</span>;
          }
          return (
            <div className="categories-list">
              {categories.map((cat, idx) => (
                <span key={idx} className="category-tag">
                  {cat}
                </span>
              ))}
            </div>
          );
        },
        size: 200,
        enableSorting: false,
      },
    ],
    [EditableCell]
  );

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnFilters,
      globalFilter: debouncedSearch,
      pagination,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: () => {}, // Controlled by debouncedSearch
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  // Export to XML
  const handleExport = useCallback(async (format: 'rss2.0' | 'atom' = 'rss2.0') => {
    try {
      setIsExporting(true);
      setExportSuccess(false);

      // Check for validation errors
      if (cellErrors.length > 0) {
        toast.error(`Cannot export: ${cellErrors.length} validation error${cellErrors.length > 1 ? 's' : ''} found. Please fix them first.`, {
          duration: 5000,
        });
        return;
      }

      // Create updated feed with empty strings converted to null for link fields
      const updatedFeed: RSSFeed = {
        ...feed,
        link: feed.link || null,
        items: data.map(item => ({
          ...item,
          link: item.link || null
        }))
      };

      // Call export API
      const blob = await apiClient.exportToXML(updatedFeed, format);

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${feed.title.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().split('T')[0]}.xml`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
      
      toast.success(`Successfully exported ${format.toUpperCase()} feed!`, {
        duration: 3000,
      });

      // Notify parent
      if (onFeedUpdate) {
        onFeedUpdate(updatedFeed);
      }
    } catch (error) {
      console.error('Export failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      toast.error(`Export failed: ${errorMessage}. Please try again.`, {
        duration: 5000,
      });
    } finally {
      setIsExporting(false);
    }
  }, [data, feed, cellErrors, onFeedUpdate]);

  // Reset edits
  const handleResetEdits = useCallback(() => {
    if (editedCount === 0) return;
    
    if (window.confirm(`Reset all ${editedCount} edited row(s)? This action cannot be undone.`)) {
      setData(feed.items.map(item => ({
        ...item,
        isEdited: false,
        originalData: {}
      })));
      setCellErrors([]);
      
      toast.success(`Successfully reset ${editedCount} edit${editedCount > 1 ? 's' : ''}`, {
        duration: 3000,
      });
    }
  }, [feed.items, editedCount]);

  return (
    <div className="editable-rss-table-container">
      {/* Header */}
      <div className="table-header">
        <div className="feed-info">
          <h2 className="feed-title">{feed.title}</h2>
          <p className="feed-description">{feed.description}</p>
          <div className="feed-meta">
            <span className="meta-item">
              <strong>{feed.items.length}</strong> items
            </span>
            {editedCount > 0 && (
              <span className="meta-item edited-count">
                <strong>{editedCount}</strong> edited
              </span>
            )}
            {feed.link && (
              <a
                href={feed.link}
                target="_blank"
                rel="noopener noreferrer"
                className="feed-link"
              >
                View Original Feed →
              </a>
            )}
          </div>
        </div>

        {/* Export Actions */}
        <div className="export-actions">
          <button
            onClick={handleResetEdits}
            disabled={editedCount === 0 || isExporting}
            className="btn btn-reset"
            title="Reset all edits"
          >
            ↻ Reset Edits
          </button>
          <button
            onClick={() => handleExport('rss2.0')}
            disabled={isExporting || cellErrors.length > 0}
            className="btn btn-export primary"
          >
            {isExporting ? (
              <>
                <span className="spinner"></span>
                Exporting...
              </>
            ) : (
              <>
                📥 Export as RSS 2.0
              </>
            )}
          </button>
          <button
            onClick={() => handleExport('atom')}
            disabled={isExporting || cellErrors.length > 0}
            className="btn btn-export secondary"
          >
            📥 Export as Atom
          </button>
        </div>
      </div>

      {/* Success Message */}
      {exportSuccess && (
        <div className="export-success">
          ✅ XML file downloaded successfully!
        </div>
      )}

      {/* Validation Errors */}
      {cellErrors.length > 0 && (
        <div className="validation-errors">
          <strong>⚠ Validation Errors ({cellErrors.length}):</strong>
          <ul>
            {cellErrors.slice(0, 5).map((err, idx) => (
              <li key={idx}>
                Row with ID "{err.rowId}" - {err.field}: {err.error}
              </li>
            ))}
            {cellErrors.length > 5 && (
              <li>... and {cellErrors.length - 5} more</li>
            )}
          </ul>
        </div>
      )}

      {/* Search and Controls */}
      <div className="table-controls">
        <div className="search-box">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="🔍 Search all columns..."
            className="search-input"
            aria-label="Search table"
          />
          {searchInput && searchInput !== debouncedSearch && (
            <span className="search-debounce-indicator" aria-live="polite">
              Searching...
            </span>
          )}
        </div>
        <div className="pagination-info">
          Showing {table.getRowModel().rows.length} of {data.length} items
        </div>
      </div>

      {/* Help Text */}
      <div className="edit-instructions">
        💡 <strong>Tip:</strong> Double-click any cell to edit. Press Enter to save, Escape to cancel.
      </div>

      {/* Table */}
      <div className="table-wrapper">
        <table className="rss-table editable">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    style={{ width: header.column.columnDef.size }}
                    className={header.column.getCanSort() ? 'sortable' : ''}
                  >
                    {header.isPlaceholder ? null : (
                      <div
                        className="header-content"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                        {header.column.getCanSort() && (
                          <span className="sort-indicator">
                            {{
                              asc: ' ↑',
                              desc: ' ↓',
                            }[header.column.getIsSorted() as string] ?? ' ⇕'}
                          </span>
                        )}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={row.original.isEdited ? 'row-edited' : ''}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="pagination-controls">
        <div className="pagination-buttons">
          <button
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
            className="pagination-btn"
          >
            ⟪
          </button>
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="pagination-btn"
          >
            ‹
          </button>
          <span className="pagination-text">
            Page{' '}
            <strong>
              {table.getState().pagination.pageIndex + 1} of{' '}
              {table.getPageCount()}
            </strong>
          </span>
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="pagination-btn"
          >
            ›
          </button>
          <button
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
            className="pagination-btn"
          >
            ⟫
          </button>
        </div>
        <div className="page-size-selector">
          <label>
            Show:
            <select
              value={table.getState().pagination.pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
              className="page-size-select"
            >
              {[10, 20, 30, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </div>
  );
};
