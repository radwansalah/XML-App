import React, { useState } from 'react';
import type { FormEvent } from 'react';
import { useRSS } from '../context/RSSContext';
import './RSSForm.css';

/**
 * RSS URL Input Form Component
 */
export const RSSForm: React.FC = () => {
  const [url, setUrl] = useState('');
  const [touched, setTouched] = useState(false);
  const { fetchRSSFeed, isLoading, reset } = useRSS();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched(true);

    if (!url.trim()) {
      return;
    }

    await fetchRSSFeed(url.trim());
  };

  const handleReset = () => {
    setUrl('');
    setTouched(false);
    reset();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUrl(e.target.value);
    if (touched && e.target.value.trim()) {
      setTouched(false);
    }
  };

  const showError = touched && !url.trim();

  return (
    <div className="rss-form-container">
      <h1 className="rss-form-title">RSS Feed Parser</h1>
      <p className="rss-form-subtitle">
        Enter an RSS feed URL to parse and display its content
      </p>

      <form onSubmit={handleSubmit} className="rss-form" noValidate>
        <div className="form-input-wrapper">
          <label htmlFor="rss-url-input" className="form-label">
            RSS Feed URL
          </label>
          <input
            id="rss-url-input"
            type="url"
            value={url}
            onChange={handleInputChange}
            onBlur={() => setTouched(true)}
            placeholder="https://example.com/feed.xml"
            className={`form-input ${showError ? 'error' : ''}`}
            disabled={isLoading}
            aria-label="RSS Feed URL"
            aria-invalid={showError}
            aria-describedby={showError ? 'url-error' : undefined}
          />
          {showError && (
            <p id="url-error" className="form-error" role="alert">
              ⚠️ Please enter a valid RSS feed URL
            </p>
          )}
        </div>

        <div className="form-actions">
          <button
            type="submit"
            disabled={isLoading || !url.trim()}
            className="btn btn-primary"
            aria-label="Parse RSS Feed"
          >
            {isLoading ? (
              <>
                <span className="btn-spinner" aria-hidden="true"></span>
                <span>Parsing...</span>
              </>
            ) : (
              <>
                <span>🔍</span>
                <span>Parse Feed</span>
              </>
            )}
          </button>

          {url && (
            <button
              type="button"
              onClick={handleReset}
              disabled={isLoading}
              className="btn btn-secondary"
              aria-label="Reset Form"
            >
              <span>↻</span>
              <span>Reset</span>
            </button>
          )}
        </div>
      </form>

      <div className="example-links">
        <p className="example-links-title">Try these examples:</p>
        <div className="example-links-list">
          <button
            type="button"
            className="example-link"
            onClick={() => setUrl('https://feeds.bbci.co.uk/news/rss.xml')}
            disabled={isLoading}
          >
            BBC News
          </button>
          <button
            type="button"
            className="example-link"
            onClick={() => setUrl('https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml')}
            disabled={isLoading}
          >
            NY Times
          </button>
          <button
            type="button"
            className="example-link"
            onClick={() => setUrl('https://www.reddit.com/r/programming/.rss')}
            disabled={isLoading}
          >
            Reddit Programming
          </button>
        </div>
      </div>
    </div>
  );
};
