import React from 'react';
import type { ApiResponse } from '../types/rss.types';
import './ErrorDisplay.css';

interface ErrorDisplayProps {
  error: ApiResponse<never>;
  onDismiss?: () => void;
}

/**
 * Error Display Component
 */
export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ error, onDismiss }) => {
  const getErrorIcon = (type?: string) => {
    switch (type) {
      case 'network':
        return '🌐';
      case 'parsing':
        return '📄';
      case 'validation':
        return '⚠️';
      default:
        return '❌';
    }
  };

  const getErrorColor = (type?: string) => {
    switch (type) {
      case 'network':
        return 'error-network';
      case 'parsing':
        return 'error-parsing';
      case 'validation':
        return 'error-validation';
      default:
        return 'error-unknown';
    }
  };

  const getSuggestions = (type?: string) => {
    switch (type) {
      case 'network':
        return [
          'Ensure the backend server is running',
          'Check if the backend URL is correct',
          'Verify the RSS feed URL is accessible',
          'Check your internet connection',
        ];
      case 'parsing':
        return [
          'The feed might contain invalid XML',
          'Try a different RSS feed URL',
          'Check if the URL points to an actual RSS feed',
          'Verify the feed format is RSS 2.0 or Atom',
        ];
      case 'validation':
        return [
          'Ensure the URL starts with http:// or https://',
          'Check for typos in the URL',
          'Make sure the URL points to an RSS feed',
        ];
      default:
        return [
          'Try refreshing the page',
          'Check the browser console for more details',
          'Contact support if the issue persists',
        ];
    }
  };

  return (
    <div className={`error-display ${getErrorColor(error.errorType)}`} role="alert">
      <div className="error-header">
        <span className="error-icon" aria-hidden="true">
          {getErrorIcon(error.errorType)}
        </span>
        <h3 className="error-title">
          {error.errorType === 'network' ? 'Network Error' :
           error.errorType === 'parsing' ? 'Parsing Error' :
           error.errorType === 'validation' ? 'Validation Error' :
           'Error'}
        </h3>
        {onDismiss && (
          <button
            className="error-dismiss"
            onClick={onDismiss}
            aria-label="Dismiss error"
          >
            ✕
          </button>
        )}
      </div>
      {error.errorMessage && (
        <div className="error-details">
          <p>{error.errorMessage}</p>
        </div>
      )}
      <div className="error-suggestions">
        <p><strong>Suggestions:</strong></p>
        <ul>
          {getSuggestions(error.errorType).map((suggestion, idx) => (
            <li key={idx}>{suggestion}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
