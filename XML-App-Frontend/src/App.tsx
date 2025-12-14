import React from 'react';
import { Toaster } from 'react-hot-toast';
import { RSSProvider, useRSS } from './context/RSSContext';
import { RSSForm } from './components/RSSForm';
import { EditableRSSTable } from './components/EditableRSSTable';
import { ErrorDisplay } from './components/ErrorDisplay';
import { TableSkeleton } from './components/TableSkeleton';
import { OnlineStatusIndicator } from './components/OnlineStatusIndicator';
import { ErrorBoundary } from './components/ErrorBoundary';
import './App.css';

/**
 * Main App Content Component
 */
const AppContent: React.FC = () => {
  const { isLoading, error, feed, reset } = useRSS();

  return (
    <div className="app-container">
      {/* Online/Offline Status Indicator */}
      <OnlineStatusIndicator />
      
      <main className="app-main">
        {/* RSS Input Form */}
        <RSSForm />

        {/* Loading State - Table Skeleton */}
        {isLoading && (
          <div className="content-section">
            <TableSkeleton 
              rows={5} 
              message="Fetching and parsing RSS feed from backend..." 
            />
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="content-section">
            <ErrorDisplay error={error} onDismiss={reset} />
          </div>
        )}

        {/* Success State - Display Editable Table */}
        {feed && !isLoading && !error && (
          <div className="content-section">
            <EditableRSSTable feed={feed} />
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && !feed && (
          <div className="empty-state">
            <div className="empty-state-icon">📰</div>
            <h2 className="empty-state-title">No RSS Feed Loaded</h2>
            <p className="empty-state-description">
              Enter an RSS feed URL above to get started, or try one of the example feeds.
              Once loaded, you can double-click any cell to edit it!
            </p>
            <p className="empty-state-note">
              <strong>Note:</strong> Make sure the backend API is running on port 5263
            </p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <p>
          Built with React + TypeScript + Vite | Backend: ASP.NET Core Web API
        </p>
      </footer>
    </div>
  );
};

/**
 * Main App Component with Provider and Error Boundary
 */
function App() {
  const handleError = (error: Error, errorInfo: React.ErrorInfo) => {
    // Log to error reporting service (e.g., Sentry, LogRocket)
    console.error('Application Error:', {
      error: error.toString(),
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
    });
  };

  return (
    <ErrorBoundary onError={handleError}>
      <RSSProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
              borderRadius: '8px',
              padding: '16px',
            },
            success: {
              duration: 3000,
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              duration: 5000,
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
        <AppContent />
      </RSSProvider>
    </ErrorBoundary>
  );
}

export default App;
