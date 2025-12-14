import React from 'react';
import './TableSkeleton.css';

interface TableSkeletonProps {
  /** Number of skeleton rows to display */
  rows?: number;
  /** Message to display above skeleton */
  message?: string;
}

/**
 * Table Skeleton Component
 * 
 * Displays an animated skeleton loader that mimics the structure of the RSS table.
 * Provides better user experience than a simple spinner by showing the expected layout.
 * 
 * Features:
 * - Animated shimmer effect
 * - Mimics actual table structure (Title, Description, Link, Pub Date)
 * - Configurable number of rows
 * - Optional loading message
 * - Responsive design
 * 
 * @example
 * <TableSkeleton rows={5} message="Loading feed data..." />
 */
export const TableSkeleton: React.FC<TableSkeletonProps> = ({ 
  rows = 5,
  message = 'Loading RSS feed...'
}) => {
  return (
    <div className="skeleton-container" role="status" aria-live="polite" aria-busy="true">
      {/* Loading Message */}
      {message && <p className="skeleton-message">{message}</p>}
      
      {/* Skeleton Table */}
      <div className="skeleton-table">
        {/* Table Header */}
        <div className="skeleton-header">
          <div className="skeleton-header-cell skeleton-cell-title">
            <div className="skeleton-shimmer skeleton-text-short"></div>
          </div>
          <div className="skeleton-header-cell skeleton-cell-description">
            <div className="skeleton-shimmer skeleton-text-short"></div>
          </div>
          <div className="skeleton-header-cell skeleton-cell-link">
            <div className="skeleton-shimmer skeleton-text-short"></div>
          </div>
          <div className="skeleton-header-cell skeleton-cell-date">
            <div className="skeleton-shimmer skeleton-text-short"></div>
          </div>
        </div>

        {/* Table Body - Skeleton Rows */}
        <div className="skeleton-body">
          {Array.from({ length: rows }).map((_, index) => (
            <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
              {/* Title Cell */}
              <div className="skeleton-cell skeleton-cell-title">
                <div className="skeleton-shimmer skeleton-text-long"></div>
              </div>
              
              {/* Description Cell */}
              <div className="skeleton-cell skeleton-cell-description">
                <div className="skeleton-shimmer skeleton-text-long"></div>
                <div className="skeleton-shimmer skeleton-text-medium"></div>
              </div>
              
              {/* Link Cell */}
              <div className="skeleton-cell skeleton-cell-link">
                <div className="skeleton-shimmer skeleton-text-medium"></div>
              </div>
              
              {/* Date Cell */}
              <div className="skeleton-cell skeleton-cell-date">
                <div className="skeleton-shimmer skeleton-text-short"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Table Footer Skeleton */}
        <div className="skeleton-footer">
          <div className="skeleton-footer-left">
            <div className="skeleton-shimmer skeleton-button"></div>
            <div className="skeleton-shimmer skeleton-button"></div>
          </div>
          <div className="skeleton-footer-right">
            <div className="skeleton-shimmer skeleton-text-short"></div>
          </div>
        </div>
      </div>

      {/* Screen Reader Text */}
      <span className="sr-only">Loading table data, please wait...</span>
    </div>
  );
};
